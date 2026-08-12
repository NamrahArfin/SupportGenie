from fastapi import APIRouter, Depends, Header, HTTPException, UploadFile, File, Body, BackgroundTasks
from app.services.auth import get_current_user
import uuid
from datetime import datetime, timezone
from typing import List, Dict, Any

from app.database.connection import db
from app.models.schemas import DocumentResponse
from app.services.rag import rag_service
from app.services.mistral import mistral_service

router = APIRouter(prefix="/documents", tags=["Documents"])

# Permitted MIME types/extensions
ALLOWED_EXTENSIONS = {"pdf", "docx", "txt", "png", "jpg", "jpeg", "webp"}

def validate_file(filename: str) -> bool:
    ext = filename.split(".")[-1].lower() if "." in filename else ""
    return ext in ALLOWED_EXTENSIONS

@router.post("/upload", response_model=DocumentResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    x_user_id: str = Depends(get_current_user),
    file: UploadFile = File(...)
):
    """
    Uploads a file (PDF, DOCX, TXT, or Image), parses it, chunks it,
    indexes it with embeddings into ChromaDB, and stores it.
    """
    if not validate_file(file.filename):
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file format. Supported extensions: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # Read bytes and validate size
    file_bytes = await file.read()
    if len(file_bytes) > 10 * 1024 * 1024:  # 10 MB limit
        raise HTTPException(status_code=400, detail="File size exceeds maximum allowed limit of 10MB.")

    try:
        document_id = str(uuid.uuid4())
        
        # We don't need to save to MongoDB here because process_document does it at the very beginning.
        # But if it's in a background task, the user might fetch it before process_document starts.
        # So it's best to let process_document do it, but we have to return a mock entry for now, 
        # or we just save it here and remove the save from process_document. 
        # Let's save it here so it's instantly available!
        
        now = datetime.now(timezone.utc)
        doc_entry = {
            "document_id": document_id,
            "user_id": x_user_id,
            "filename": file.filename,
            "file_type": file.content_type,
            "size": len(file_bytes),
            "status": "processing",
            "summary": "",
            "created_at": now
        }
        await db.db.documents.insert_one(doc_entry)

        # Launch background processing
        background_tasks.add_task(
            rag_service.process_document,
            document_id=document_id,
            user_id=x_user_id,
            filename=file.filename,
            file_type=file.content_type,
            file_bytes=file_bytes
        )
        
        return DocumentResponse(**doc_entry)
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process document: {str(e)}")

@router.get("", response_model=List[DocumentResponse])
async def list_documents(
    x_user_id: str = Depends(get_current_user)
):
    """
    Lists all documents uploaded by the user.
    """
    cursor = db.db.documents.find({"user_id": x_user_id}).sort("created_at", -1)
    docs = await cursor.to_list(length=100)
    return [DocumentResponse(**d) for d in docs]

@router.get("/{document_id}", response_model=DocumentResponse)
async def get_document(
    document_id: str,
    x_user_id: str = Depends(get_current_user)
):
    """
    Gets metadata details of a specific document.
    """
    doc = await db.db.documents.find_one({"document_id": document_id, "user_id": x_user_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
    return DocumentResponse(**doc)

@router.delete("/{document_id}")
async def delete_document(
    document_id: str,
    x_user_id: str = Depends(get_current_user)
):
    """
    Deletes the document entry and all its associated database chunks.
    """
    doc = await db.db.documents.find_one({"document_id": document_id, "user_id": x_user_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    # Remove document metadata
    await db.db.documents.delete_one({"document_id": document_id})
    # Remove all indexed chunks
    await db.db.document_chunks.delete_many({"document_id": document_id})

    return {"status": "success", "message": f"Document '{doc['filename']}' deleted successfully."}

@router.post("/{document_id}/summarize")
async def summarize_document(
    document_id: str,
    x_user_id: str = Depends(get_current_user)
):
    """
    Generates a detailed summary of a specific document using all its index chunks.
    """
    doc = await db.db.documents.find_one({"document_id": document_id, "user_id": x_user_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    # Retrieve full text from ChromaDB
    full_text = rag_service.get_document_text(document_id)
    
    if not full_text:
        raise HTTPException(status_code=400, detail="No parsed content found for document summary.")
    
    # Send to Mistral for a structural detailed overview
    prompt = (
        f"Generate a detailed, structural summary of the document '{doc['filename']}'. "
        "Include the main objectives, key findings, bullet points of key takeaways, and conclusions. "
        "Format with markdown headers, lists, and bold text. Text follows:\n\n"
        f"{full_text[:12000]}"  # Cap to prevent excessive token use
    )

    try:
        summary = mistral_service.generate_text(prompt)
        return {"document_id": document_id, "filename": doc["filename"], "summary": summary}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate summary: {str(e)}")

@router.post("/{document_id}/ask")
async def ask_document(
    document_id: str,
    payload: Dict[str, str] = Body(...),
    x_user_id: str = Depends(get_current_user)
):
    """
    Performs vector Q&A restricted specifically to the scope of a single document.
    """
    query = payload.get("query")
    if not query:
        raise HTTPException(status_code=400, detail="Query text cannot be empty.")

    doc = await db.db.documents.find_one({"document_id": document_id, "user_id": x_user_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")

    # Perform user-scoped vector search, natively filtered by document ID
    doc_matches = await rag_service.search_relevant_chunks(
        user_id=x_user_id, 
        query=query, 
        limit=10, 
        document_id=document_id
    )

    if not doc_matches:
        return {
            "answer": "I couldn't find any direct information in this document to answer your query. "
                      "Please try phrasing it differently or asking a different question."
        }

    # Compile context
    context = "\n\n".join([f"Excerpt:\n{m['content']}" for m in doc_matches])
    
    prompt = (
        f"You are an intelligent document assistant. Answer the user's question based on the provided excerpts "
        f"from the document '{doc['filename']}'. "
        f"If the excerpts do not contain the exact answer, explain what the document DOES say regarding the topic instead of just saying you can't find it.\n\n"
        f"Excerpts:\n{context}\n\n"
        f"Question: {query}\n"
        "Answer:"
    )

    try:
        answer = mistral_service.generate_text(prompt)
        return {"answer": answer}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to execute document query: {str(e)}")
