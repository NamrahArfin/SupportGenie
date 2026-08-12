import os
from pydantic_settings import BaseSettings
from dotenv import load_dotenv

# Load .env file if it exists
if os.path.exists(".env"):
    load_dotenv()
elif os.path.exists("../.env"):
    load_dotenv("../.env")

class Settings(BaseSettings):
    MISTRAL_API_KEY: str = os.getenv("MISTRAL_API_KEY", "")
    MONGODB_URI: str = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    DATABASE_NAME: str = os.getenv("DATABASE_NAME", "supportgenie")
    WEB_SEARCH_API_KEY: str | None = os.getenv("WEB_SEARCH_API_KEY", None)
    WEATHER_API_KEY: str | None = os.getenv("WEATHER_API_KEY", None)
    PORT: int = int(os.getenv("PORT", "8000"))
    HOST: str = os.getenv("HOST", "0.0.0.0")
    MISTRAL_MODEL: str = os.getenv("MISTRAL_MODEL", "pixtral-12b-2409")
    EMBEDDING_MODEL: str = os.getenv("EMBEDDING_MODEL", "mistral-embed")
    JWT_SECRET_KEY: str = os.getenv("JWT_SECRET_KEY", "your-secret-key-for-local-dev-only")
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
