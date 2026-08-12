import json
import logging
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Header, HTTPException, Body, Depends
from fastapi.responses import StreamingResponse
from typing import Dict, Any, List

from app.database.connection import db
from app.models.schemas import ChatRequest, MessageResponse
from app.services.agent import agent_orchestrator
from app.services.mistral import mistral_service
from app.services.auth import get_current_user

router = APIRouter(prefix="/chat", tags=["Chat"])
logger = logging.getLogger("supportgenie.chat")

async def get_conversation_history(conversation_id: str) -> List[Dict[str, Any]]:
    """
    Fetches the historical message list formatted for the Mistral prompt context.
    """
    cursor = db.db.messages.find({"conversation_id": conversation_id}).sort("created_at", -1)
    msgs = await cursor.to_list(length=40)  # Cap historical scope to newest 40 messages
    msgs.reverse() # Restore chronological order for the prompt
    return [{"role": m["role"], "content": m["content"]} for m in msgs]

async def check_and_update_title(conversation_id: str, first_message: str):
    """
    Background title generator. If the conversation has a default name,
    asks mistral to generate a creative 3-5 word title based on the first query.
    """
    try:
        conv = await db.db.conversations.find_one({"conversation_id": conversation_id})
        if conv and conv.get("title") in ["New Conversation", "New Chat", ""]:
            prompt = (
                "Write a concise, clever, 3-5 word title for a chat that begins with the following query. "
                "Do not include quotes or punctuation. Just reply with the title.\n\n"
                f"Query: \"{first_message}\""
            )
            title = mistral_service.generate_text(prompt).strip().strip('"').strip("'")
            if len(title) > 40:
                title = title[:37] + "..."
            
            await db.db.conversations.update_one(
                {"conversation_id": conversation_id},
                {"$set": {"title": title, "updated_at": datetime.now(timezone.utc)}}
            )
            logger.info(f"Dynamically renamed conversation {conversation_id} to '{title}'")
    except Exception as e:
        logger.error(f"Failed to auto-generate title: {str(e)}")

@router.post("", response_model=MessageResponse)
async def chat_non_stream(
    payload: ChatRequest = Body(...),
    current_user: str = Depends(get_current_user)
):
    """
    Non-streaming endpoint. Performs complete execution and returns the assistant message.
    """
    conv = await db.db.conversations.find_one({
        "user_id": current_user,
        "conversation_id": payload.conversation_id
    })
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    # We won't insert user_msg immediately. We'll do it in a transaction at the end.
    now = datetime.now(timezone.utc)
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "message_id": user_msg_id,
        "conversation_id": payload.conversation_id,
        "role": "user",
        "content": payload.content,
        "attachments": [a.dict() for a in payload.attachments],
        "tool_calls": [],
        "created_at": now
    }

    # Fetch history
    history = await get_conversation_history(payload.conversation_id)

    # 2. Run agent orchestrator
    full_text = ""
    tool_calls = []
    
    async for event in agent_orchestrator.run(
        user_id=current_user,
        conversation_id=payload.conversation_id,
        user_message=payload.content,
        history=history
    ):
        if event["type"] == "text":
            full_text += event["chunk"]
        elif event["type"] == "tool_calls":
            tool_calls = event["calls"]

    # 3. Store messages using a transaction
    assistant_msg_id = str(uuid.uuid4())
    assistant_msg = {
        "message_id": assistant_msg_id,
        "conversation_id": payload.conversation_id,
        "role": "assistant",
        "content": full_text,
        "attachments": [],
        "tool_calls": tool_calls,
        "created_at": datetime.now(timezone.utc)
    }

    await db.db.messages.insert_one(user_msg)
    await db.db.messages.insert_one(assistant_msg)
    await db.db.conversations.update_one(
        {"conversation_id": payload.conversation_id},
        {"$set": {"updated_at": datetime.now(timezone.utc)}}
    )

    # Trigger title update in background if needed
    import asyncio
    asyncio.create_task(check_and_update_title(payload.conversation_id, payload.content))

    return MessageResponse(**assistant_msg)


@router.post("/stream")
async def chat_stream(
    payload: ChatRequest = Body(...),
    current_user: str = Depends(get_current_user)
):
    """
    Streaming endpoint. Returns SSE chunk tokens for real-time user experiences.
    """
    conv = await db.db.conversations.find_one({
        "user_id": current_user,
        "conversation_id": payload.conversation_id
    })
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    # 1. Store user's message
    now = datetime.now(timezone.utc)
    user_msg_id = str(uuid.uuid4())
    user_msg = {
        "message_id": user_msg_id,
        "conversation_id": payload.conversation_id,
        "role": "user",
        "content": payload.content,
        "attachments": [a.dict() for a in payload.attachments],
        "tool_calls": [],
        "created_at": now
    }
    await db.db.messages.insert_one(user_msg)

    history = await get_conversation_history(payload.conversation_id)

    async def event_generator():
        full_text = ""
        tool_calls = []
        
        try:
            async for event in agent_orchestrator.run(
                user_id=current_user,
                conversation_id=payload.conversation_id,
                user_message=payload.content,
                history=history
            ):
                # Accumulate details to persist at the end
                if event["type"] == "text":
                    full_text += event["chunk"]
                elif event["type"] == "tool_calls":
                    tool_calls = event["calls"]
                
                # Yield to browser client
                yield f"data: {json.dumps(event)}\n\n"

            # 2. Persist assistant reply to DB using transaction
            assistant_msg_id = str(uuid.uuid4())
            assistant_msg = {
                "message_id": assistant_msg_id,
                "conversation_id": payload.conversation_id,
                "role": "assistant",
                "content": full_text,
                "attachments": [],
                "tool_calls": tool_calls,
                "created_at": datetime.now(timezone.utc)
            }

            await db.db.messages.insert_one(assistant_msg)
            await db.db.conversations.update_one(
                {"conversation_id": payload.conversation_id},
                {"$set": {"updated_at": datetime.now(timezone.utc)}}
            )

            # Check dynamic title renaming
            import asyncio
            asyncio.create_task(check_and_update_title(payload.conversation_id, payload.content))
            
            # Send completion signal with persisted message data
            yield f"data: {json.dumps({'type': 'done', 'message': assistant_msg}, default=str)}\n\n"

        except Exception as e:
            logger.exception("Error in SSE event generation:")
            yield f"data: {json.dumps({'type': 'error', 'error': str(e)})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
