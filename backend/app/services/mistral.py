from mistralai.client import Mistral
from app.config import settings
import logging
from typing import List, Generator, AsyncGenerator

logger = logging.getLogger("supportgenie.mistral")

class MistralService:
    """
    Service wrapper for official Mistral AI API operations.
    Handles text generation, streaming, and embeddings.
    """
    
    def __init__(self):
        self.client = None
        self.init_client()

    def init_client(self):
        api_key = settings.MISTRAL_API_KEY
        if not api_key:
            logger.warning("MISTRAL_API_KEY environment variable is not set!")
            self.client = None
            return

        try:
            self.client = Mistral(api_key=api_key)
            logger.info("Mistral AI client initialized successfully.")
        except Exception as e:
            logger.exception("Failed to initialize Mistral AI client:")
            self.client = None

    def get_client(self) -> Mistral:
        if not self.client:
            self.init_client()
        if not self.client:
            raise ValueError("Mistral API client is not initialized. Please configure MISTRAL_API_KEY.")
        return self.client

    def generate_text(self, prompt: str, system_instruction: str = None) -> str:
        """
        Generates text synchronously using Mistral.
        """
        client = self.get_client()
        try:
            messages = []
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            messages.append({"role": "user", "content": prompt})
                
            response = client.chat.complete(
                model=settings.MISTRAL_MODEL,
                messages=messages
            )
            if response.choices and len(response.choices) > 0:
                return response.choices[0].message.content or ""
            return ""
        except Exception as e:
            logger.error(f"Mistral generate_text failed: {str(e)}")
            raise

    async def generate_text_async(self, prompt: str, system_instruction: str = None) -> str:
        """
        Generates text asynchronously using Mistral.
        """
        client = self.get_client()
        try:
            messages = []
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            messages.append({"role": "user", "content": prompt})
                
            response = await client.chat.complete_async(
                model=settings.MISTRAL_MODEL,
                messages=messages
            )
            if response.choices and len(response.choices) > 0:
                return response.choices[0].message.content or ""
            return ""
        except Exception as e:
            logger.error(f"Mistral generate_text_async failed: {str(e)}")
            raise

    def generate_text_stream(self, prompt: str, system_instruction: str = None) -> Generator[str, None, None]:
        """
        Streams text completion chunks from Mistral.
        """
        client = self.get_client()
        try:
            messages = []
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            messages.append({"role": "user", "content": prompt})
                
            response_stream = client.chat.stream(
                model=settings.MISTRAL_MODEL,
                messages=messages
            )
            for chunk in response_stream:
                if chunk.data.choices and len(chunk.data.choices) > 0:
                    content = chunk.data.choices[0].delta.content
                    if content:
                        yield content
        except Exception as e:
            logger.error(f"Mistral generate_text_stream failed: {str(e)}")
            raise

    async def generate_text_stream_async(self, prompt: str, system_instruction: str = None) -> AsyncGenerator[str, None]:
        """
        Streams text completion chunks asynchronously from Mistral.
        """
        client = self.get_client()
        try:
            messages = []
            if system_instruction:
                messages.append({"role": "system", "content": system_instruction})
            messages.append({"role": "user", "content": prompt})
                
            response_stream = await client.chat.stream_async(
                model=settings.MISTRAL_MODEL,
                messages=messages
            )
            async for chunk in response_stream:
                if chunk.data.choices and len(chunk.data.choices) > 0:
                    content = chunk.data.choices[0].delta.content
                    if content:
                        yield content
        except Exception as e:
            logger.error(f"Mistral generate_text_stream_async failed: {str(e)}")
            raise

    def get_embeddings(self, texts: List[str]) -> List[List[float]]:
        """
        Generates 1024-dimension embeddings using mistral-embed for a batch of texts.
        """
        client = self.get_client()
        try:
            response = client.embeddings.create(
                model=settings.EMBEDDING_MODEL,
                inputs=texts
            )
            if response.data and len(response.data) > 0:
                return [d.embedding for d in response.data]
            raise ValueError("No embeddings returned from Mistral API.")
        except Exception as e:
            logger.error(f"Mistral get_embeddings failed: {str(e)}")
            raise

    def get_embedding(self, text: str) -> List[float]:
        """
        Generates 1024-dimension embeddings for a single text.
        """
        embeddings = self.get_embeddings([text])
        if embeddings:
            return embeddings[0]
        raise ValueError("No embeddings returned from Mistral API.")

mistral_service = MistralService()
