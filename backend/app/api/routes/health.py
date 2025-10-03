"""
Health check and system status endpoints.
"""

from fastapi import APIRouter, Depends
from datetime import datetime
import logging

from app.core.config import settings
from app.core.cache import cache_manager

logger = logging.getLogger(__name__)
router = APIRouter()


@router.get("/health")
async def health_check():
    """Basic health check endpoint."""
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": settings.VERSION,
        "service": settings.PROJECT_NAME
    }


@router.get("/status")
async def system_status():
    """Detailed system status including dependencies."""
    status = {
        "api": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": settings.VERSION,
        "cache": "unknown",
        "gemini_ai": "unknown"
    }
    
    # Check cache status
    try:
        if cache_manager.is_connected:
            await cache_manager.redis_client.ping()
            status["cache"] = "healthy"
        else:
            status["cache"] = "disconnected"
    except Exception as e:
        status["cache"] = f"error: {str(e)}"
    
    # Check Gemini AI (basic check)
    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        status["gemini_ai"] = "configured"
    except Exception as e:
        status["gemini_ai"] = f"error: {str(e)}"
    
    return status


@router.get("/info")
async def api_info():
    """API information and configuration."""
    return {
        "name": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "description": "NLP Query Engine for Employee Data",
        "endpoints": {
            "health": "/api/health",
            "status": "/api/status",
            "ingest": {
                "database": "/api/ingest/database",
                "documents": "/api/ingest/documents",
                "status": "/api/ingest/status"
            },
            "query": {
                "process": "/api/query",
                "history": "/api/query/history",
                "suggestions": "/api/query/suggestions"
            }
        },
        "configuration": {
            "max_file_size": settings.MAX_FILE_SIZE,
            "supported_formats": settings.ALLOWED_EXTENSIONS,
            "cache_ttl": settings.CACHE_TTL,
            "max_results_per_page": settings.MAX_RESULTS_PER_PAGE
        }
    }