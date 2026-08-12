from fastapi import APIRouter, HTTPException, Body, Depends, status
from datetime import datetime, timezone
import uuid
import bcrypt

from app.database.connection import db
from app.models.schemas import UserResponse, UserPreferences, UserRegister, UserLogin
from app.services.auth import create_access_token, get_current_user

router = APIRouter(prefix="/users", tags=["Users"])

def verify_password(plain_password, hashed_password):
    try:
        return bcrypt.checkpw(plain_password.encode('utf-8'), hashed_password.encode('utf-8'))
    except Exception:
        return False

def get_password_hash(password):
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def register_user(payload: UserRegister = Body(...)):
    """
    Registers a new genuine user with name, email, and password.
    """
    # Check if email already exists
    existing_user = await db.db.users.find_one({"email": payload.email.lower()})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    # Basic length check on password
    if len(payload.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters long")

    now = datetime.now(timezone.utc)
    user_id = str(uuid.uuid4())
    
    hashed_password = get_password_hash(payload.password)

    new_user = {
        "user_id": user_id,
        "name": payload.name,
        "email": payload.email.lower(),
        "hashed_password": hashed_password,
        "created_at": now,
        "updated_at": now,
        "preferences": payload.preferences.dict() if payload.preferences else {
            "theme": "dark",
            "response_style": "balanced",
            "memory_enabled": True
        }
    }
    
    await db.db.users.insert_one(new_user)
    token = create_access_token(data={"user_id": user_id})

    return UserResponse(
        user_id=new_user["user_id"],
        name=new_user["name"],
        email=new_user["email"],
        token=token,
        created_at=new_user["created_at"],
        updated_at=new_user["updated_at"],
        preferences=UserPreferences(**new_user["preferences"])
    )

@router.post("/login", response_model=UserResponse)
async def login_user(payload: UserLogin = Body(...)):
    """
    Authenticates a user via email and password, returning a JWT token.
    """
    user = await db.db.users.find_one({"email": payload.email.lower()})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
        
    if not verify_password(payload.password, user.get("hashed_password", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(data={"user_id": user["user_id"]})

    return UserResponse(
        user_id=user["user_id"],
        name=user["name"],
        email=user["email"],
        token=token,
        created_at=user["created_at"],
        updated_at=user["updated_at"],
        preferences=UserPreferences(**user.get("preferences", {}))
    )

@router.get("/me", response_model=UserResponse)
async def get_me(current_user: str = Depends(get_current_user)):
    """
    Gets the profile of the currently logged-in user.
    """
    user = await db.db.users.find_one({"user_id": current_user})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    return UserResponse(
        user_id=user["user_id"],
        name=user["name"],
        email=user["email"],
        created_at=user["created_at"],
        updated_at=user["updated_at"],
        preferences=UserPreferences(**user.get("preferences", {}))
    )

@router.patch("/preferences", response_model=UserResponse)
async def update_preferences(
    preferences: UserPreferences = Body(...),
    current_user: str = Depends(get_current_user)
):
    """
    Updates the preferences of the current user.
    """
    user = await db.db.users.find_one({"user_id": current_user})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    now = datetime.now(timezone.utc)
    await db.db.users.update_one(
        {"user_id": current_user},
        {
            "$set": {
                "preferences": preferences.dict(),
                "updated_at": now
            }
        }
    )

    return UserResponse(
        user_id=current_user,
        name=user["name"],
        email=user["email"],
        created_at=user["created_at"],
        updated_at=now,
        preferences=preferences
    )
