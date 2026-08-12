import json
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any
import chromadb

from app.database.connection import db
from app.services.mistral import mistral_service

logger = logging.getLogger("supportgenie.memory")

# Initialize ChromaDB persistent client
chroma_client = chromadb.PersistentClient(path="chroma_data")
# Get or create the memories collection
memories_collection = chroma_client.get_or_create_collection(name="memories")

class MemoryService:
    """
    Manages long-term user context/memory. Extracts facts from chats,
    allows direct CRUD, and formats semantic memory context for prompt injections.
    """

    async def get_memories(self, user_id: str, category: str = None) -> List[Dict[str, Any]]:
        query = {"user_id": user_id}
        if category:
            query["category"] = category
            
        cursor = db.db.memories.find(query).sort("created_at", -1)
        return await cursor.to_list(length=100)

    async def add_memory(self, user_id: str, text: str, category: str = "preferences") -> Dict[str, Any]:
        memory_id = str(uuid.uuid4())
        
        # Generate embedding for vector search
        embedding = mistral_service.get_embedding(text)
        
        # Save to Chroma for semantic search
        memories_collection.add(
            ids=[memory_id],
            embeddings=[embedding],
            documents=[text],
            metadatas=[{"user_id": user_id, "category": category.lower()}]
        )

        # Save to MongoDB for list/viewing operations
        memory_doc = {
            "memory_id": memory_id,
            "user_id": user_id,
            "text": text.strip(),
            "category": category.lower(),
            "created_at": datetime.now(timezone.utc),
            "updated_at": datetime.now(timezone.utc)
        }
        await db.db.memories.insert_one(memory_doc)
        return memory_doc

    async def delete_memory(self, user_id: str, memory_id: str) -> bool:
        # Delete from MongoDB
        res = await db.db.memories.delete_one({"user_id": user_id, "memory_id": memory_id})
        # Delete from Chroma
        try:
            memories_collection.delete(
                ids=[memory_id],
                where={"user_id": user_id}
            )
        except Exception:
            pass
        return res.deleted_count > 0

    async def clear_all_memories(self, user_id: str) -> bool:
        res = await db.db.memories.delete_many({"user_id": user_id})
        try:
            memories_collection.delete(where={"user_id": user_id})
        except Exception:
            pass
        return res.deleted_count > 0

    async def extract_and_save_memories(self, user_id: str, user_message: str, assistant_response: str):
        """
        Asynchronously checks if there are any long-term memories to persist
        from the current conversation step and saves them.
        """
        try:
            prompt = (
                "You are a memory processor for a support AI Agent. "
                "Analyze the following conversation turn between a User and the Assistant. "
                "Extract any long-term personal facts, preferences, background details, career paths, "
                "study plans, or key ongoing projects of the user that should be remembered for future chats.\n"
                "Do NOT remember temporary chat details, general questions, or calculator/weather operations.\n"
                "Only extract details the user explicitly indicates or facts they reveal about themselves.\n\n"
                f"User Message: \"{user_message}\"\n"
                f"Assistant Response: \"{assistant_response}\"\n\n"
                "Respond in a strict JSON array format of objects, where each object has "
                "'text' (the fact to remember) and 'category' (one of: personal, preferences, learning, career, goals).\n"
                "If nothing of long-term importance is mentioned, return an empty array: [].\n"
                "Do not include any explanation or markdown formatting, just the raw JSON array."
            )
            
            response_text = mistral_service.generate_text(prompt).strip()
            # Clean markdown code blocks if the model wrapped it
            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            response_text = response_text.strip()
            
            if not response_text or response_text == "[]":
                return

            memories = json.loads(response_text)
            if isinstance(memories, list):
                for memory in memories:
                    text = memory.get("text", "")
                    category = memory.get("category", "preferences")
                    if text:
                        await self.add_memory(user_id, text, category)
                        logger.info(f"Extracted and saved memory for {user_id}: {text} ({category})")
        except Exception as e:
            logger.error(f"Failed to auto-extract memories: {str(e)}")

    async def get_memory_context_string(self, user_id: str, query: str = None) -> str:
        """
        Dynamically finds the most relevant memories for the user's current query
        to prevent infinite context growth.
        """
        if not query:
            # Fallback to getting a few recent memories if no query is provided
            memories = await self.get_memories(user_id)
            memories = memories[:5]
        else:
            try:
                # Generate embedding for the user's current query
                query_vector = mistral_service.get_embedding(query)
                
                # Search ChromaDB for the top 5 most relevant memories
                results = memories_collection.query(
                    query_embeddings=[query_vector],
                    n_results=5,
                    where={"user_id": user_id}
                )
                
                if not results["ids"] or not results["ids"][0]:
                    return ""
                
                memories = []
                for i in range(len(results["ids"][0])):
                    memories.append({
                        "text": results["documents"][0][i],
                        "category": results["metadatas"][0][i]["category"]
                    })
            except Exception as e:
                logger.error(f"Failed to perform semantic memory search: {str(e)}")
                return ""

        if not memories:
            return ""

        context_lines = []
        for m in memories:
            context_lines.append(f"- [{m['category'].upper()}]: {m['text']}")
            
        return "\n".join(context_lines)

memory_service = MemoryService()
