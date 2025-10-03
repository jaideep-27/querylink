"""
Configuration settings for QueryLink application.
"""

try:
    from pydantic_settings import BaseSettings
except ImportError:
    from pydantic import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    """Application settings with environment variable support."""
    
    # API Configuration
    PROJECT_NAME: str = "QueryLink"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api"
    
    # Gemini AI Configuration
    GEMINI_API_KEY: str = "AIzaSyAQ4QNUsE7cQR_eL_BKdQMKDjhQYexdx_8"
    GEMINI_MODEL: str = "gemini-1.5-flash"
    
    # Database Configuration
    DATABASE_URL: str = "sqlite:///./querylink.db"
    
    # Cache Configuration  
    REDIS_URL: str = "redis://localhost:6379/0"
    CACHE_TTL: int = 3600
    
    # File Upload Configuration
    UPLOAD_DIR: str = "./uploads"
    MAX_FILE_SIZE: int = 10 * 1024 * 1024  # 10MB
    ALLOWED_EXTENSIONS: list = [".pdf", ".docx", ".txt", ".csv"]
    
    # Document Processing
    CHUNK_SIZE: int = 512
    CHUNK_OVERLAP: int = 50
    EMBEDDING_MODEL: str = "sentence-transformers/all-MiniLM-L6-v2"
    
    # Performance Settings
    MAX_CONCURRENT_QUERIES: int = 10
    QUERY_TIMEOUT: int = 30
    MAX_RESULTS_PER_PAGE: int = 100
    
    # Logging
    LOG_LEVEL: str = "INFO"
    
    # Security
    SECRET_KEY: str = "your-secret-key-change-in-production"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    class Config:
        env_file = ".env"
        case_sensitive = True


# Global settings instance
settings = Settings()