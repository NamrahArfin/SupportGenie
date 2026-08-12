from fastapi import APIRouter, Depends, Header, HTTPException, Body, Query
from app.services.auth import get_current_user
from datetime import datetime, timezone
import uuid
from typing import List, Dict, Any, Optional

from app.database.connection import db
from app.models.schemas import (
    ConversationResponse, 
    ConversationCreate, 
    ConversationUpdate, 
    MessageResponse
)

router = APIRouter(prefix="/conversations", tags=["Conversations"])

@router.get("", response_model=List[ConversationResponse])
async def list_conversations(
    x_user_id: str = Depends(get_current_user),
    search: Optional[str] = Query(None, description="Search query to filter titles")
):
    """
    Lists all conversations of the current user. Filters by search query if provided.
    """
    query = {"user_id": x_user_id}
    if search:
        query["title"] = {"$regex": search, "$options": "i"}

    # Sort pinned first, then by updated_at descending
    cursor = db.db.conversations.find(query).sort([("pinned", -1), ("updated_at", -1)])
    docs = await cursor.to_list(length=100)
    
    return [
        ConversationResponse(
            conversation_id=d["conversation_id"],
            user_id=d["user_id"],
            title=d["title"],
            summary=d.get("summary", ""),
            pinned=d.get("pinned", False),
            created_at=d["created_at"],
            updated_at=d["updated_at"]
        ) for d in docs
    ]

@router.post("", response_model=ConversationResponse)
async def create_conversation(
    x_user_id: str = Depends(get_current_user),
    payload: ConversationCreate = Body(None)
):
    """
    Creates a new conversation for the user.
    """
    now = datetime.now(timezone.utc)
    conv_id = str(uuid.uuid4())
    
    title = payload.title if payload and payload.title else "New Conversation"
    
    conv_doc = {
        "conversation_id": conv_id,
        "user_id": x_user_id,
        "title": title,
        "summary": "",
        "pinned": False,
        "created_at": now,
        "updated_at": now
    }
    
    await db.db.conversations.insert_one(conv_doc)
    
    return ConversationResponse(**conv_doc)

@router.get("/{conversation_id}")
async def get_conversation_details(
    conversation_id: str,
    x_user_id: str = Depends(get_current_user)
):
    """
    Gets conversation metadata along with its complete message history.
    """
    conv = await db.db.conversations.find_one({
        "user_id": x_user_id,
        "conversation_id": conversation_id
    })
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    # Retrieve messages in chronological order
    msg_cursor = db.db.messages.find({"conversation_id": conversation_id}).sort("created_at", 1)
    msg_docs = await msg_cursor.to_list(length=1000)

    messages = [
        MessageResponse(
            message_id=m["message_id"],
            conversation_id=m["conversation_id"],
            role=m["role"],
            content=m["content"],
            attachments=m.get("attachments", []),
            tool_calls=m.get("tool_calls", []),
            created_at=m["created_at"]
        ) for m in msg_docs
    ]

    return {
        "conversation": ConversationResponse(
            conversation_id=conv["conversation_id"],
            user_id=conv["user_id"],
            title=conv["title"],
            summary=conv.get("summary", ""),
            pinned=conv.get("pinned", False),
            created_at=conv["created_at"],
            updated_at=conv["updated_at"]
        ),
        "messages": messages
    }

@router.patch("/{conversation_id}", response_model=ConversationResponse)
async def update_conversation(
    conversation_id: str,
    payload: ConversationUpdate = Body(...),
    x_user_id: str = Depends(get_current_user)
):
    """
    Renames, pins/unpins, or updates the summary of a conversation.
    """
    conv = await db.db.conversations.find_one({
        "user_id": x_user_id,
        "conversation_id": conversation_id
    })
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    update_fields = {}
    if payload.title is not None:
        update_fields["title"] = payload.title
    if payload.pinned is not None:
        update_fields["pinned"] = payload.pinned
    if payload.summary is not None:
        update_fields["summary"] = payload.summary

    if not update_fields:
         return ConversationResponse(**conv)

    update_fields["updated_at"] = datetime.now(timezone.utc)
    
    await db.db.conversations.update_one(
        {"conversation_id": conversation_id},
        {"$set": update_fields}
    )

    # Reload conversation
    updated_conv = await db.db.conversations.find_one({"conversation_id": conversation_id})
    return ConversationResponse(**updated_conv)

@router.delete("/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    x_user_id: str = Depends(get_current_user)
):
    """
    Deletes a conversation and all its messages.
    """
    conv = await db.db.conversations.find_one({
        "user_id": x_user_id,
        "conversation_id": conversation_id
    })
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")

    # Delete conversation record
    await db.db.conversations.delete_one({"conversation_id": conversation_id})
    
    # Delete associated messages
    await db.db.messages.delete_many({"conversation_id": conversation_id})

    return {"status": "success", "message": "Conversation and messages deleted successfully."}
