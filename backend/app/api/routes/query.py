"""
Query processing endpoints for natural language queries.
"""

import logging
from typing import Optional, List
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from datetime import datetime

from app.core.config import settings
from app.services.query_engine import QueryEngine
from app.services.document_processor import DocumentProcessor
from app.api.routes.ingest import ingestion_status

logger = logging.getLogger(__name__)
router = APIRouter()

# Initialize services
query_engine = QueryEngine()
document_processor = DocumentProcessor()


class QueryRequest(BaseModel):
    """Natural language query request model."""
    query: str
    include_documents: bool = True
    max_results: Optional[int] = None


class QueryResponse(BaseModel):
    """Query response model."""
    success: bool
    query_type: str
    original_query: str
    results: dict
    cache_hit: bool
    response_time: float
    timestamp: str


class QuerySuggestionsRequest(BaseModel):
    """Query suggestions request model."""
    partial_query: str


@router.post("/", response_model=QueryResponse)
async def process_query(request: QueryRequest):
    """
    Process natural language query and return results.
    
    Args:
        request: Query request with natural language input
        
    Returns:
        Query results with metadata and performance info
    """
    try:
        # Check if database is connected
        if not ingestion_status["database"]["connected"]:
            raise HTTPException(
                status_code=400, 
                detail="No database connected. Please connect a database first."
            )
        
        schema = ingestion_status["database"]["schema"]
        if not schema:
            raise HTTPException(
                status_code=400,
                detail="Database schema not available. Please reconnect to database."
            )
        
        logger.info(f"Processing query: {request.query}")
        
        # Process the query using the query engine
        result = await query_engine.process_query(request.query, schema)
        
        # If it's a document or hybrid query, add document search results
        if request.include_documents and result.get('type') in ['document', 'hybrid']:
            max_results = request.max_results or 5
            doc_results = await document_processor.search_documents(request.query, max_results)
            
            if result.get('type') == 'document':
                result['results'] = doc_results
            elif result.get('type') == 'hybrid':
                result['document_results'] = doc_results
        
        # For SQL queries, we would execute the SQL here
        # For demo purposes, we'll return the generated SQL
        if result.get('type') == 'sql':
            # In a real implementation, you would execute the SQL query here
            # result['results'] = execute_sql_query(result['query'], connection)
            result['results'] = {
                'sql_query': result.get('query', ''),
                'note': 'SQL execution not implemented in demo. This is the generated query.',
                'would_execute': True
            }
        
        return QueryResponse(
            success=True,
            query_type=result.get('type', 'unknown'),
            original_query=request.query,
            results=result,
            cache_hit=result.get('cache_hit', False),
            response_time=result.get('response_time', 0),
            timestamp=result.get('timestamp', datetime.now().isoformat())
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Query processing failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
async def get_query_history():
    """
    Get query history for caching demonstration.
    
    Returns:
        List of previous queries with performance metrics
    """
    try:
        history = getattr(query_engine, 'query_history', [])
        
        # Add summary statistics
        total_queries = len(history)
        avg_response_time = 0
        if total_queries > 0:
            avg_response_time = sum(q.get('response_time', 0) for q in history) / total_queries
        
        return {
            'history': history[-20:],  # Last 20 queries
            'summary': {
                'total_queries': total_queries,
                'average_response_time': round(avg_response_time, 3),
                'query_types': {}
            }
        }
        
    except Exception as e:
        logger.error(f"Failed to get query history: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/suggestions")
async def get_query_suggestions(request: QuerySuggestionsRequest):
    """
    Get query suggestions based on partial input.
    
    Args:
        request: Partial query for suggestions
        
    Returns:
        List of suggested complete queries
    """
    try:
        schema = ingestion_status["database"].get("schema")
        
        if not schema:
            # Return basic suggestions without schema context
            suggestions = [
                "How many employees do we have?",
                "Show me all departments",
                "What is the average salary?",
                "List employees by department",
                "Find resumes with specific skills"
            ]
        else:
            suggestions = await query_engine.get_query_suggestions(
                request.partial_query, 
                schema
            )
        
        return {
            "suggestions": suggestions,
            "partial_query": request.partial_query
        }
        
    except Exception as e:
        logger.error(f"Failed to get suggestions: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/schema")
async def get_current_schema():
    """
    Get current database schema information.
    
    Returns:
        Current schema with table and column information
    """
    try:
        if not ingestion_status["database"]["connected"]:
            raise HTTPException(
                status_code=400,
                detail="No database connected"
            )
        
        schema = ingestion_status["database"]["schema"]
        
        # Create a simplified schema view for the frontend
        simplified_schema = {
            "connected": True,
            "table_count": len(schema.get('tables', {})),
            "tables": {}
        }
        
        for table_name, table_info in schema.get('tables', {}).items():
            simplified_schema["tables"][table_name] = {
                "name": table_name,
                "purpose": table_info.get('purpose', 'unknown'),
                "row_count": table_info.get('row_count', 0),
                "column_count": len(table_info.get('columns', [])),
                "columns": [
                    {
                        "name": col['name'],
                        "type": col['type'],
                        "primary_key": col.get('primary_key', False),
                        "nullable": col.get('nullable', True)
                    }
                    for col in table_info.get('columns', [])
                ]
            }
        
        return simplified_schema
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get schema: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/performance")
async def get_performance_metrics():
    """
    Get query performance metrics and system statistics.
    
    Returns:
        Performance metrics and cache statistics
    """
    try:
        from app.core.cache import cache_manager
        
        # Get query history metrics
        history = getattr(query_engine, 'query_history', [])
        
        metrics = {
            "query_metrics": {
                "total_queries": len(history),
                "average_response_time": 0,
                "cache_hit_rate": 0,
                "query_types": {}
            },
            "system_metrics": {
                "cache_connected": cache_manager.is_connected,
                "documents_processed": len(getattr(document_processor, 'processed_documents', {})),
                "database_connected": ingestion_status["database"]["connected"]
            }
        }
        
        if history:
            # Calculate metrics
            total_time = sum(q.get('response_time', 0) for q in history)
            metrics["query_metrics"]["average_response_time"] = total_time / len(history)
            
            # Count query types
            type_counts = {}
            for query in history:
                qtype = query.get('type', 'unknown')
                type_counts[qtype] = type_counts.get(qtype, 0) + 1
            
            metrics["query_metrics"]["query_types"] = type_counts
        
        return metrics
        
    except Exception as e:
        logger.error(f"Failed to get performance metrics: {e}")
        raise HTTPException(status_code=500, detail=str(e))