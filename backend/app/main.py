import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database.connection import db
from app.routes import auth_users, conversations, chat, documents, memory, tools

# Setup logging configuration
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[logging.StreamHandler()]
)
logger = logging.getLogger("supportgenie")

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: connect to database
    try:
        db.connect()
        # Ping the DB to verify it's reachable
        await db.client.admin.command('ping')
        logger.info("Successfully pinged MongoDB. Connection healthy.")
    except Exception as e:
        logger.error(f"Failed to connect to MongoDB on startup: {str(e)}")
        logger.warning("SupportGenie will start up, but database-dependent features will fail.")
        
    yield
    
    # Shutdown: close connection
    db.close()

app = FastAPI(
    title="SupportGenie API",
    description="Intelligent AI Agent companion for learning, career, and productivity support.",
    version="1.0.0",
    lifespan=lifespan
)

# Configure CORS for local development and production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust as needed in production settings
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routes under /api prefix
app.include_router(auth_users.router, prefix="/api")
app.include_router(conversations.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(documents.router, prefix="/api")
app.include_router(memory.router, prefix="/api")
app.include_router(tools.router, prefix="/api")

@app.get("/")
async def root():
    return {"message": "Welcome to the SupportGenie Backend! Please visit port 5173 for the UI."}

@app.get("/api/health")
async def health_check():
    """
    Checks backend service availability and database connectivity.
    """
    db_status = "offline"
    db_details = ""
    try:
        if db.client:
            await db.client.admin.command('ping')
            db_status = "healthy"
        else:
            db_details = "Database connection client not initialized."
    except Exception as e:
         db_details = f"Connection ping failed: {str(e)}"
         
    return {
        "status": "healthy",
        "database": db_status,
        "database_details": db_details,
        "mistral_api": "configured" if settings.MISTRAL_API_KEY else "missing"
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=True
    )
