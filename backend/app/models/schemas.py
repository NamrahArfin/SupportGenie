from pydantic import BaseModel, Field
from datetime import datetime, timezone
from typing import List, Dict, Any, Optional

class UserPreferences(BaseModel):
    theme: str = Field(default="dark", description="App theme: light, dark, system")
    response_style: str = Field(default="balanced", description="AI detail level: simple, balanced, detailed")
    memory_enabled: bool = Field(default=True, description="Enable long-term agent memory")

class UserRegister(BaseModel):
    name: str
    email: str
    password: str
    preferences: Optional[UserPreferences] = None

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    user_id: str
    name: str
    email: str
    token: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    preferences: UserPreferences

class ConversationCreate(BaseModel):
    title: Optional[str] = "New Conversation"

class ConversationResponse(BaseModel):
    conversation_id: str
    user_id: str
    title: str
    summary: Optional[str] = ""
    pinned: bool = False
    created_at: datetime
    updated_at: datetime

class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    pinned: Optional[bool] = None
    summary: Optional[str] = None

class Attachment(BaseModel):
    document_id: str
    filename: str
    file_type: str

class ToolCallInfo(BaseModel):
    tool_name: str
    status: str = "success"  # pending, success, error
    query: Optional[str] = None
    result: Optional[str] = None

class MessageResponse(BaseModel):
    message_id: str
    conversation_id: str
    role: str  # user, assistant
    content: str
    attachments: List[Attachment] = []
    tool_calls: List[ToolCallInfo] = []
    created_at: datetime

class ChatRequest(BaseModel):
    conversation_id: str
    content: str
    attachments: List[Attachment] = []

class DocumentResponse(BaseModel):
    document_id: str
    user_id: str
    filename: str
    file_type: str
    size: int
    status: str  # processing, completed, failed
    summary: Optional[str] = ""
    created_at: datetime

class MemoryCreate(BaseModel):
    text: str
    category: str = "preferences" # personal, preferences, learning, career, goals

class MemoryResponse(BaseModel):
    memory_id: str
    user_id: str
    text: str
    category: str
    created_at: datetime
    updated_at: datetime
