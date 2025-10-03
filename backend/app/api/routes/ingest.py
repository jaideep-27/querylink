"""
Data ingestion endpoints for database connections and document uploads.
"""

import os
import logging
from typing import List, Optional
from fastapi import APIRouter, UploadFile, File, HTTPException, Form, BackgroundTasks
from pydantic import BaseModel
import aiofiles
from pathlib import Path

from app.core.config import settings
from app.services.schema_discovery import SchemaDiscovery
from app.services.document_processor import DocumentProcessor

logger = logging.getLogger(__name__)
router = APIRouter()

# Initialize services
schema_discovery = SchemaDiscovery()
document_processor = DocumentProcessor()

# Global state for ingestion status
ingestion_status = {
    "database": {"connected": False, "schema": None, "last_update": None},
    "documents": {"processing": False, "processed_count": 0, "failed_count": 0}
}


class DatabaseConnectionRequest(BaseModel):
    """Database connection request model."""
    connection_string: str
    test_only: bool = False


class DatabaseConnectionResponse(BaseModel):
    """Database connection response model."""
    success: bool
    message: str
    schema: Optional[dict] = None
    table_count: int = 0
    connection_tested: bool = False


@router.post("/database", response_model=DatabaseConnectionResponse)
async def connect_database(request: DatabaseConnectionRequest):
    """
    Connect to database and discover schema.
    
    Args:
        request: Database connection details
        
    Returns:
        Connection status and discovered schema
    """
    try:
        logger.info(f"Processing database connection request (test_only: {request.test_only})")
        
        if request.test_only:
            # Just test the connection
            from app.core.database import test_connection
            is_valid = await test_connection(request.connection_string)
            
            return DatabaseConnectionResponse(
                success=is_valid,
                message="Connection successful" if is_valid else "Connection failed",
                connection_tested=True
            )
        
        # Full schema discovery
        schema = await schema_discovery.analyze_database(request.connection_string)
        
        # Update global status
        ingestion_status["database"] = {
            "connected": True,
            "schema": schema,
            "last_update": str(datetime.now()),
            "connection_string": request.connection_string
        }
        
        table_count = len(schema.get('tables', {}))
        
        logger.info(f"Schema discovery completed. Found {table_count} tables")
        
        return DatabaseConnectionResponse(
            success=True,
            message=f"Connected successfully. Discovered {table_count} tables.",
            schema=schema,
            table_count=table_count,
            connection_tested=True
        )
        
    except Exception as e:
        logger.error(f"Database connection failed: {e}")
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/documents")
async def upload_documents(
    background_tasks: BackgroundTasks,
    files: List[UploadFile] = File(...)
):
    """
    Upload and process multiple documents.
    
    Args:
        files: List of uploaded files
        background_tasks: FastAPI background tasks
        
    Returns:
        Upload status and processing information
    """
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    
    # Validate files
    validated_files = []
    for file in files:
        # Check file size
        if file.size and file.size > settings.MAX_FILE_SIZE:
            raise HTTPException(
                status_code=413, 
                detail=f"File {file.filename} is too large. Max size: {settings.MAX_FILE_SIZE} bytes"
            )
        
        # Check file extension
        file_ext = Path(file.filename).suffix.lower()
        if file_ext not in settings.ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=400,
                detail=f"File type {file_ext} not supported. Allowed: {settings.ALLOWED_EXTENSIONS}"
            )
        
        validated_files.append(file)
    
    # Save uploaded files
    saved_file_paths = []
    upload_dir = Path(settings.UPLOAD_DIR)
    upload_dir.mkdir(exist_ok=True)
    
    try:
        for file in validated_files:
            # Generate unique filename
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            safe_filename = f"{timestamp}_{file.filename}"
            file_path = upload_dir / safe_filename
            
            # Save file
            async with aiofiles.open(file_path, 'wb') as f:
                content = await file.read()
                await f.write(content)
            
            saved_file_paths.append(str(file_path))
            logger.info(f"Saved file: {safe_filename}")
        
        # Start background processing
        background_tasks.add_task(
            process_documents_background,
            saved_file_paths
        )
        
        # Update status
        ingestion_status["documents"]["processing"] = True
        
        return {
            "message": f"Uploaded {len(saved_file_paths)} files successfully. Processing started.",
            "files": [Path(fp).name for fp in saved_file_paths],
            "processing": True
        }
        
    except Exception as e:
        # Cleanup uploaded files on error
        for file_path in saved_file_paths:
            try:
                os.remove(file_path)
            except:
                pass
        
        logger.error(f"File upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


async def process_documents_background(file_paths: List[str]):
    """Background task to process uploaded documents."""
    try:
        logger.info(f"Starting background processing of {len(file_paths)} files")
        
        result = await document_processor.process_documents(file_paths)
        
        # Update status
        ingestion_status["documents"].update({
            "processing": False,
            "processed_count": len(result["processed_files"]),
            "failed_count": len(result["failed_files"]),
            "last_update": str(datetime.now()),
            "processing_time": result["processing_time"],
            "total_chunks": result["total_chunks"]
        })
        
        logger.info(f"Background processing completed: {result['total_chunks']} chunks created")
        
    except Exception as e:
        logger.error(f"Background document processing failed: {e}")
        ingestion_status["documents"].update({
            "processing": False,
            "error": str(e),
            "last_update": str(datetime.now())
        })


@router.get("/status")
async def get_ingestion_status():
    """
    Get current ingestion status for database and documents.
    
    Returns:
        Current status of database connection and document processing
    """
    # Add document processor status
    doc_processor_status = await document_processor.get_processing_status()
    
    status = {
        "database": ingestion_status["database"],
        "documents": {
            **ingestion_status["documents"],
            **doc_processor_status
        },
        "system": {
            "upload_dir": settings.UPLOAD_DIR,
            "max_file_size": settings.MAX_FILE_SIZE,
            "supported_formats": settings.ALLOWED_EXTENSIONS
        }
    }
    
    return status


@router.delete("/documents")
async def clear_documents():
    """Clear all processed documents and reset document status."""
    try:
        # Clear document processor cache
        document_processor.processed_documents.clear()
        document_processor.document_embeddings.clear()
        
        # Reset status
        ingestion_status["documents"] = {
            "processing": False,
            "processed_count": 0,
            "failed_count": 0
        }
        
        logger.info("Cleared all processed documents")
        
        return {"message": "All documents cleared successfully"}
        
    except Exception as e:
        logger.error(f"Failed to clear documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/documents")
async def list_documents():
    """List all processed documents with metadata."""
    try:
        documents = []
        
        for doc_id, doc_data in document_processor.processed_documents.items():
            metadata = doc_data['metadata']
            documents.append({
                'document_id': doc_id,
                'file_name': metadata['file_name'],
                'file_type': metadata['file_type'],
                'file_size': metadata['file_size'],
                'processed_at': metadata['processed_at'],
                'chunk_count': len(doc_data['chunks']),
                'has_embeddings': len(doc_data.get('embeddings', [])) > 0
            })
        
        return {
            "documents": documents,
            "total_count": len(documents)
        }
        
    except Exception as e:
        logger.error(f"Failed to list documents: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# Import datetime for timestamps
from datetime import datetime