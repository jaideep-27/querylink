"""
Database models for QueryLink application.
"""

from sqlalchemy import Column, Integer, String, Text, DateTime, Boolean, Float, JSON
from sqlalchemy.sql import func
from app.core.database import Base


class QueryHistory(Base):
    """Model for storing query history and performance metrics."""
    
    __tablename__ = "query_history"
    
    id = Column(Integer, primary_key=True, index=True)
    query_text = Column(Text, nullable=False)
    query_type = Column(String(50), nullable=False)  # sql, document, hybrid
    response_time = Column(Float, nullable=False)
    cache_hit = Column(Boolean, default=False)
    result_count = Column(Integer, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    user_session = Column(String(255), nullable=True)


class DocumentMetadata(Base):
    """Model for storing document metadata."""
    
    __tablename__ = "document_metadata"
    
    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String(255), unique=True, nullable=False, index=True)
    file_name = Column(String(500), nullable=False)
    file_type = Column(String(10), nullable=False)
    file_size = Column(Integer, nullable=False)
    chunk_count = Column(Integer, default=0)
    processing_status = Column(String(50), default="pending")  # pending, processing, completed, failed
    error_message = Column(Text, nullable=True)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())
    processed_at = Column(DateTime(timezone=True), nullable=True)


class DocumentChunk(Base):
    """Model for storing document chunks with embeddings."""
    
    __tablename__ = "document_chunks"
    
    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(String(255), nullable=False, index=True)
    chunk_index = Column(Integer, nullable=False)
    chunk_text = Column(Text, nullable=False)
    chunk_type = Column(String(50), nullable=True)  # skills, experience, education, etc.
    word_count = Column(Integer, default=0)
    embedding_vector = Column(JSON, nullable=True)  # Store as JSON array
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class DatabaseConnection(Base):
    """Model for storing database connection information."""
    
    __tablename__ = "database_connections"
    
    id = Column(Integer, primary_key=True, index=True)
    connection_name = Column(String(255), nullable=False)
    connection_string_hash = Column(String(255), nullable=False, index=True)
    database_type = Column(String(50), nullable=False)
    schema_info = Column(JSON, nullable=True)
    table_count = Column(Integer, default=0)
    last_connected = Column(DateTime(timezone=True), server_default=func.now())
    is_active = Column(Boolean, default=True)


class CacheEntry(Base):
    """Model for persistent cache entries."""
    
    __tablename__ = "cache_entries"
    
    id = Column(Integer, primary_key=True, index=True)
    cache_key = Column(String(255), unique=True, nullable=False, index=True)
    cache_value = Column(JSON, nullable=False)
    cache_type = Column(String(50), nullable=False)  # query, schema, document
    expires_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    hit_count = Column(Integer, default=0)


class SystemMetrics(Base):
    """Model for storing system performance metrics."""
    
    __tablename__ = "system_metrics"
    
    id = Column(Integer, primary_key=True, index=True)
    metric_name = Column(String(100), nullable=False)
    metric_value = Column(Float, nullable=False)
    metric_unit = Column(String(20), nullable=True)
    recorded_at = Column(DateTime(timezone=True), server_default=func.now())
    metadata = Column(JSON, nullable=True)