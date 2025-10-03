"""
Pydantic models for API request/response schemas.
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, List, Dict, Any, Union
from datetime import datetime
from enum import Enum


class QueryType(str, Enum):
    """Enumeration of supported query types."""
    SQL = "sql"
    DOCUMENT = "document"
    HYBRID = "hybrid"


class ProcessingStatus(str, Enum):
    """Document processing status enumeration."""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


# Base models
class TimestampMixin(BaseModel):
    """Mixin for timestamp fields."""
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# Database connection models
class DatabaseConnectionCreate(BaseModel):
    """Model for creating a database connection."""
    connection_string: str = Field(..., min_length=10, max_length=1000)
    connection_name: Optional[str] = Field(None, max_length=255)
    test_only: bool = False
    
    @validator('connection_string')
    def validate_connection_string(cls, v):
        """Validate database connection string format."""
        if not any(db_type in v.lower() for db_type in ['postgresql', 'mysql', 'sqlite', 'oracle']):
            raise ValueError('Connection string must specify a supported database type')
        return v


class DatabaseConnectionResponse(BaseModel):
    """Response model for database connection."""
    success: bool
    message: str
    connection_id: Optional[int] = None
    schema_summary: Optional[Dict[str, Any]] = None
    table_count: int = 0


class TableInfo(BaseModel):
    """Information about a database table."""
    name: str
    purpose: Optional[str] = None
    row_count: int = 0
    column_count: int = 0
    columns: List[Dict[str, Any]] = []


class SchemaInfo(BaseModel):
    """Database schema information."""
    database_type: str
    table_count: int
    tables: Dict[str, TableInfo]
    relationships: List[Dict[str, str]] = []


# Document models
class DocumentUploadResponse(BaseModel):
    """Response model for document upload."""
    success: bool
    message: str
    uploaded_files: List[str]
    total_size: int
    processing_started: bool = False


class DocumentInfo(BaseModel):
    """Document information model."""
    document_id: str
    file_name: str
    file_type: str
    file_size: int
    chunk_count: int = 0
    processing_status: ProcessingStatus
    uploaded_at: datetime
    processed_at: Optional[datetime] = None
    error_message: Optional[str] = None


class DocumentChunk(BaseModel):
    """Document chunk information."""
    chunk_index: int
    chunk_text: str
    chunk_type: Optional[str] = None
    word_count: int
    similarity_score: Optional[float] = None


class DocumentSearchResult(BaseModel):
    """Document search result model."""
    document_id: str
    document_name: str
    document_type: str
    chunk: DocumentChunk
    similarity_score: float


# Query models
class QueryRequest(BaseModel):
    """Natural language query request."""
    query: str = Field(..., min_length=3, max_length=1000)
    include_documents: bool = True
    max_sql_results: Optional[int] = Field(None, ge=1, le=1000)
    max_document_results: Optional[int] = Field(None, ge=1, le=50)
    
    @validator('query')
    def validate_query(cls, v):
        """Basic query validation."""
        if not v.strip():
            raise ValueError('Query cannot be empty')
        return v.strip()


class SQLResult(BaseModel):
    """SQL query execution result."""
    sql_query: str
    columns: List[str] = []
    rows: List[List[Any]] = []
    row_count: int = 0
    execution_time: float = 0


class QueryResult(BaseModel):
    """Complete query result model."""
    success: bool
    query_type: QueryType
    original_query: str
    sql_result: Optional[SQLResult] = None
    document_results: List[DocumentSearchResult] = []
    schema_mapping: Dict[str, Any] = {}
    cache_hit: bool = False
    response_time: float
    timestamp: datetime
    error_message: Optional[str] = None


class QuerySuggestionRequest(BaseModel):
    """Query suggestion request."""
    partial_query: str = Field(..., max_length=500)
    max_suggestions: int = Field(5, ge=1, le=20)


class QuerySuggestionResponse(BaseModel):
    """Query suggestion response."""
    suggestions: List[str]
    partial_query: str


# Performance and metrics models
class PerformanceMetrics(BaseModel):
    """System performance metrics."""
    total_queries: int = 0
    average_response_time: float = 0
    cache_hit_rate: float = 0
    query_types: Dict[str, int] = {}
    documents_processed: int = 0
    database_connected: bool = False


class SystemStatus(BaseModel):
    """Overall system status."""
    api_status: str = "healthy"
    database_status: str = "disconnected"
    cache_status: str = "unknown"
    document_processor_status: str = "ready"
    gemini_ai_status: str = "unknown"
    timestamp: datetime


# Ingestion status models
class IngestionStatus(BaseModel):
    """Data ingestion status."""
    database: Dict[str, Any]
    documents: Dict[str, Any]
    system: Dict[str, Any]


# Error models
class ErrorResponse(BaseModel):
    """Standard error response."""
    error: bool = True
    message: str
    detail: Optional[str] = None
    timestamp: datetime
    error_code: Optional[str] = None


# Cache models
class CacheStats(BaseModel):
    """Cache statistics."""
    total_entries: int = 0
    hit_rate: float = 0
    miss_rate: float = 0
    memory_usage: Optional[str] = None
    connected: bool = False