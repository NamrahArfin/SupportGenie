from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings
import logging

logger = logging.getLogger("supportgenie.database")

class Database:
    client: AsyncIOMotorClient = None
    db = None

    def connect(self):
        logger.info(f"Connecting to MongoDB at {settings.MONGODB_URI}...")
        self.client = AsyncIOMotorClient(settings.MONGODB_URI)
        self.db = self.client[settings.DATABASE_NAME]
        logger.info(f"Connected to MongoDB database: {settings.DATABASE_NAME}")

    def close(self):
        if self.client:
            self.client.close()
            logger.info("MongoDB connection closed.")

db = Database()
