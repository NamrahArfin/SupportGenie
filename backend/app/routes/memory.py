from fastapi import APIRouter, Depends, Header, HTTPException, Body
from app.services.auth import get_current_user
from typing import List, Dict, Any

from app.database.connection import db
from app.models.schemas import MemoryResponse, MemoryCreate
from app.services.memory import memory_service

router = APIRouter(prefix="/memory", tags=["Memory"])

@router.get("", response_model=List[MemoryResponse])
async def list_memories(
    x_user_id: str = Depends(get_current_user)
):
    """
    Retrieves all memories associated with the current user.
    """
    memories = await memory_service.get_memories(x_user_id)
    return [MemoryResponse(**m) for m in memories]

@router.post("", response_model=MemoryResponse)
async def create_memory(
    x_user_id: str = Depends(get_current_user),
    payload: MemoryCreate = Body(...)
):
    """
    Manually creates a new user context memory.
    """
    if not payload.text.strip():
        raise HTTPException(status_code=400, detail="Memory text cannot be empty.")
        
    memory_doc = await memory_service.add_memory(
        user_id=x_user_id,
        text=payload.text,
        category=payload.category
    )
    return MemoryResponse(**memory_doc)

@router.delete("/{memory_id}")
async def delete_memory(
    memory_id: str,
    x_user_id: str = Depends(get_current_user)
):
    """
    Deletes a specific user memory.
    """
    deleted = await memory_service.delete_memory(user_id=x_user_id, memory_id=memory_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Memory not found.")
    return {"status": "success", "message": "Memory deleted successfully."}

@router.delete("")
async def clear_all_memories(
    x_user_id: str = Depends(get_current_user)
):
    """
    Deletes all user memories.
    """
    await memory_service.clear_all_memories(x_user_id)
    return {"status": "success", "message": "All memories cleared successfully."}
