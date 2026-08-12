import io
import uuid
import logging
from datetime import datetime, timezone
from typing import List, Dict, Any
import chromadb
from chromadb.config import Settings

from pypdf import PdfReader
from docx import Document as DocxDocument

from app.config import settings
from app.database.connection import db
from app.services.mistral import mistral_service

logger = logging.getLogger("supportgenie.rag")

# Initialize ChromaDB persistent client
chroma_client = chromadb.PersistentClient(path="chroma_data")
# Get or create the documents collection
docs_collection = chroma_client.get_or_create_collection(name="documents")

class RAGService:
    """
    Service for parsing files, chunking text, generating embeddings in batches,
    storing chunks in ChromaDB, and searching relevant chunks natively.
    """

    async def process_document(self, document_id: str, user_id: str, filename: str, file_type: str, file_bytes: bytes) -> dict:
        """
        Parses a document, chunks it, generates embeddings, and saves chunks.
        """
        try:
            # 1. Parse text based on file type
            extracted_text = ""
            if file_type == "text/plain" or filename.endswith(".txt"):
                extracted_text = file_bytes.decode("utf-8", errors="ignore")
            elif file_type == "application/pdf" or filename.endswith(".pdf"):
                extracted_text = self._parse_pdf(file_bytes)
            elif file_type in [
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                "application/msword"
            ] or filename.endswith(".docx"):
                extracted_text = self._parse_docx(file_bytes)
            elif file_type.startswith("image/") or filename.split(".")[-1].lower() in ["png", "jpg", "jpeg", "webp"]:
                extracted_text = await self._parse_image(file_bytes)
            else:
                raise ValueError(f"Unsupported file type: {file_type}")

            if not extracted_text.strip():
                raise ValueError("Could not extract any readable text from the file.")

            # 2. Chunk text
            chunks = self._chunk_text(extracted_text)
            logger.info(f"Chunked '{filename}' into {len(chunks)} fragments.")

            # 3. Batch generate embeddings and save to ChromaDB
            batch_size = 50
            for i in range(0, len(chunks), batch_size):
                batch_chunks = chunks[i:i + batch_size]
                try:
                    embeddings = mistral_service.get_embeddings(batch_chunks)
                    
                    ids = [str(uuid.uuid4()) for _ in batch_chunks]
                    metadatas = [{"document_id": document_id, "user_id": user_id, "chunk_index": i + j} for j in range(len(batch_chunks))]
                    
                    docs_collection.add(
                        ids=ids,
                        embeddings=embeddings,
                        documents=batch_chunks,
                        metadatas=metadatas
                    )
                except Exception as e:
                    logger.error(f"Failed to index batch {i}: {str(e)}")
                    raise

            # 4. Generate high-level summary of the document for the UI overview
            summary_prompt = (
                f"You are a document analyzer. Write a concise, 2-3 sentence executive summary "
                f"of the following text extracted from a file named '{filename}':\n\n"
                f"{extracted_text[:4000]}"
            )
            summary = mistral_service.generate_text(summary_prompt)

            # Update document to completed
            await db.db.documents.update_one(
                {"document_id": document_id},
                {"$set": {"status": "completed", "summary": summary}}
            )

            return {
                "document_id": document_id,
                "filename": filename,
                "status": "completed",
                "summary": summary
            }

        except Exception as e:
            logger.exception(f"Error processing document {filename}:")
            await db.db.documents.update_one(
                {"document_id": document_id},
                {"$set": {"status": "failed", "summary": f"Processing failed: {str(e)}"}}
            )
            raise e

    def _parse_pdf(self, file_bytes: bytes) -> str:
        pdf_file = io.BytesIO(file_bytes)
        reader = PdfReader(pdf_file)
        text_parts = []
        for page in reader.pages:
            text = page.extract_text()
            if text:
                text_parts.append(text)
        return "\n".join(text_parts)

    def _parse_docx(self, file_bytes: bytes) -> str:
        docx_file = io.BytesIO(file_bytes)
        doc = DocxDocument(docx_file)
        text_parts = [p.text for p in doc.paragraphs]
        return "\n".join(text_parts)

    async def _parse_image(self, file_bytes: bytes) -> str:
        """
        Uses Mistral's multimodal model to extract text from images.
        """
        import base64
        client = mistral_service.get_client()
        try:
            base64_image = base64.b64encode(file_bytes).decode("utf-8")
            image_data_url = f"data:image/jpeg;base64,{base64_image}"
            
            prompt = (
                "Analyze this image. Perform OCR to extract all readable text, numbers, "
                "or mathematical equations. If it is a diagram, chart, flow, or screenshot, "
                "describe the content, sections, and logic thoroughly in Markdown so it can "
                "be indexed and searched."
            )
            
            response = client.chat.complete(
                model=settings.MISTRAL_MODEL,
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt},
                            {"type": "image_url", "image_url": {"url": image_data_url}}
                        ]
                    }
                ]
            )
            if response.choices and len(response.choices) > 0:
                return response.choices[0].message.content or ""
            return ""
        except Exception as e:
            logger.error(f"Multimodal image parsing failed: {str(e)}")
            raise ValueError(f"Failed to extract information from image: {str(e)}")

    def _chunk_text(self, text: str, chunk_size: int = 800, chunk_overlap: int = 150) -> List[str]:
        # Normalize whitespace
        text = " ".join(text.split())
        chunks = []
        start = 0
        while start < len(text):
            end = min(start + chunk_size, len(text))
            chunks.append(text[start:end])
            if end == len(text):
                break
            start += (chunk_size - chunk_overlap)
        return chunks

    async def search_relevant_chunks(self, user_id: str, query: str, limit: int = 5, document_id: str = None) -> List[Dict[str, Any]]:
        """
        Generates query embedding and performs a fast user-scoped vector search via ChromaDB.
        """
        try:
            query_vector = mistral_service.get_embedding(query)
        except Exception as e:
            logger.error(f"Failed to generate query embedding: {str(e)}")
            return []

        where_clause = {"user_id": user_id}
        if document_id:
            where_clause = {"$and": [{"user_id": user_id}, {"document_id": document_id}]}

        # Perform fast native similarity search in ChromaDB
        results = docs_collection.query(
            query_embeddings=[query_vector],
            n_results=limit,
            where=where_clause
        )

        if not results["ids"] or not results["ids"][0]:
            return []

        top_matches = []
        for i in range(len(results["ids"][0])):
            chunk_id = results["ids"][0][i]
            content = results["documents"][0][i]
            metadata = results["metadatas"][0][i]
            
            doc_id = metadata["document_id"]
            doc = await db.db.documents.find_one({"document_id": doc_id})
            filename = doc["filename"] if doc else "Unknown File"

            top_matches.append({
                "chunk_id": chunk_id,
                "document_id": doc_id,
                "content": content,
                "filename": filename
            })

        return top_matches

    def get_document_text(self, document_id: str) -> str:
        """
        Retrieves and reconstructs the full text of a document from ChromaDB chunks.
        """
        results = docs_collection.get(where={"document_id": document_id})
        if not results or not results["documents"]:
            return ""
            
        chunks_with_index = list(zip(results["documents"], [meta.get("chunk_index", 0) for meta in results["metadatas"]]))
        chunks_with_index.sort(key=lambda x: x[1])
        return "\n".join([chunk[0] for chunk in chunks_with_index])

rag_service = RAGService()
