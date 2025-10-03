"""
QueryLink - Production FastAPI Application

Production-grade natural language query engine for employee data with AI capabilities.
Supports dynamic schema discovery, multi-database connections, and advanced query processing.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import logging
import os
from pathlib import Path

# Import core components
try:
    from app.core.config import settings
except ImportError:
    # Fallback configuration
    class Settings:
        LOG_LEVEL = "INFO"
        UPLOAD_DIR = "uploads"
        GEMINI_API_KEY = "AIzaSyAQ4QNUsE7cQR_eL_BKdQMKDjhQYexdx_8"
    settings = Settings()

# Import services with fallback handling
try:
    from app.services.schema_discovery import schema_discovery
    from app.services.query_engine import get_query_engine
except ImportError as e:
    logging.warning(f"Service import failed: {e}")
    schema_discovery = None

# Import API routes with fallback
try:
    from app.api.routes import query as query_routes
except ImportError:
    logging.warning("Query routes not available")
    query_routes = None

try:
    from app.api.routes import database as database_routes
except ImportError:
    logging.warning("Database routes not available") 
    database_routes = None

try:
    from app.api.routes import documents as document_routes
except ImportError:
    logging.warning("Document routes not available")
    document_routes = None

try:
    from app.api.routes import analytics as analytics_routes
except ImportError:
    logging.warning("Analytics routes not available")
    analytics_routes = None


# Configure production logging
logging.basicConfig(
    level=getattr(logging, getattr(settings, 'LOG_LEVEL', 'INFO')),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(),
        logging.FileHandler('querylink.log', mode='a') if Path('logs').exists() else logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Production application lifecycle management."""
    # Startup
    logger.info("Starting QueryLink production application...")
    
    try:
        # Initialize services
        if schema_discovery:
            app.state.schema_discovery = schema_discovery
            
            # Initialize query engine
            query_engine = get_query_engine(schema_discovery)
            if query_engine:
                app.state.query_engine = query_engine
                logger.info(f"Query engine initialized: {'AI-powered' if query_engine.gemini_client else 'Rule-based'}")
            
            logger.info(f"Schema discovery initialized: {'Advanced' if hasattr(schema_discovery, 'advanced_service') else 'Basic'} mode")
        
        # Create necessary directories
        for directory in ['uploads', 'data', 'logs']:
            Path(directory).mkdir(exist_ok=True)
            
        # Initialize cache if available
        try:
            from app.core.cache import cache_manager
            await cache_manager.initialize()
            app.state.cache_manager = cache_manager
            logger.info("Cache manager initialized")
        except ImportError:
            logger.info("Cache manager not available - using in-memory caching")
        
        logger.info("QueryLink application startup complete")
        
    except Exception as e:
        logger.error(f"Startup error: {e}")
        # Continue startup in degraded mode
    
    yield
    
    # Shutdown
    logger.info("Shutting down QueryLink application...")
    
    try:
        # Clean up services
        if hasattr(app.state, 'query_engine') and app.state.query_engine:
            if hasattr(app.state.query_engine, 'query_cache'):
                app.state.query_engine.query_cache.clear()
        
        if hasattr(app.state, 'cache_manager'):
            await app.state.cache_manager.close()
            
        logger.info("Application shutdown complete")
        
    except Exception as e:
        logger.error(f"Shutdown error: {e}")


# Create production FastAPI application
app = FastAPI(
    title="QueryLink Production API",
    description="Advanced NLP Query Engine for Employee Data with AI Integration",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc", 
    openapi_url="/api/openapi.json",
    lifespan=lifespan
)

# Configure CORS for production
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",    # React dev
        "http://localhost:5173",    # Vite dev
        "http://localhost:8000",    # FastAPI dev
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173", 
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

# Include API routes with error handling
try:
    if query_routes:
        app.include_router(query_routes.router, prefix="/api/v1/query", tags=["Query Processing"])
        logger.info("Query routes registered")
except Exception as e:
    logger.error(f"Failed to register query routes: {e}")

try:
    if database_routes:
        app.include_router(database_routes.router, prefix="/api/v1/database", tags=["Database"])
        logger.info("Database routes registered")
except Exception as e:
    logger.error(f"Failed to register database routes: {e}")

try:
    if document_routes:
        app.include_router(document_routes.router, prefix="/api/v1/documents", tags=["Documents"])
        logger.info("Document routes registered")
except Exception as e:
    logger.error(f"Failed to register document routes: {e}")

try:
    if analytics_routes:
        app.include_router(analytics_routes.router, prefix="/api/v1/analytics", tags=["Analytics"])
        logger.info("Analytics routes registered")
except Exception as e:
    logger.error(f"Failed to register analytics routes: {e}")

# Mount static files for frontend
frontend_paths = [
    "../frontend/build",
    "../frontend/dist", 
    "static",
    "frontend/build",
    "frontend/dist"
]

for path in frontend_paths:
    if Path(path).exists():
        try:
            app.mount("/", StaticFiles(directory=path, html=True), name="frontend")
            logger.info(f"Frontend served from: {path}")
            break
        except Exception as e:
            logger.warning(f"Failed to mount {path}: {e}")
else:
    logger.warning("Frontend build not found - API only mode")


@app.get("/")
async def root():
    """Root endpoint with comprehensive API information."""
    return {
        "name": "QueryLink Production API",
        "version": "1.0.0",
        "description": "Advanced NLP Query Engine for Employee Data",
        "status": "running",
        "features": {
            "natural_language_processing": True,
            "ai_powered_sql_generation": True,
            "dynamic_schema_discovery": True,
            "multi_database_support": True,
            "document_processing": True,
            "performance_analytics": True,
            "real_time_caching": True
        },
        "endpoints": {
            "documentation": "/docs",
            "redoc": "/redoc",
            "openapi_spec": "/api/openapi.json",
            "health_check": "/health",
            "query_api": "/api/v1/query",
            "database_api": "/api/v1/database",
            "documents_api": "/api/v1/documents", 
            "analytics_api": "/api/v1/analytics"
        },
        "ai_capabilities": {
            "gemini_integration": True,
            "natural_language_understanding": True,
            "intelligent_schema_mapping": True,
            "query_optimization": True
        }
    }


@app.get("/health")
async def health_check():
    """Production health check endpoint."""
    try:
        health_status = {
            "status": "healthy",
            "timestamp": "2024-01-15T10:30:00Z",
            "version": "1.0.0",
            "services": {},
            "capabilities": {}
        }
        
        # Check service availability
        if hasattr(app.state, 'schema_discovery'):
            health_status["services"]["schema_discovery"] = "available"
            if hasattr(app.state.schema_discovery, 'advanced_service'):
                health_status["capabilities"]["advanced_schema"] = app.state.schema_discovery.advanced_service is not None
        
        if hasattr(app.state, 'query_engine'):
            health_status["services"]["query_engine"] = "available"
            if hasattr(app.state.query_engine, 'gemini_client'):
                health_status["capabilities"]["ai_queries"] = app.state.query_engine.gemini_client is not None
        
        if hasattr(app.state, 'cache_manager'):
            health_status["services"]["cache"] = "available"
        
        return health_status
        
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return {
            "status": "degraded",
            "error": str(e),
            "timestamp": "2024-01-15T10:30:00Z"
        }


@app.get("/api/info")
async def api_info():
    """Detailed API information and capabilities."""
    return {
        "api": {
            "name": "QueryLink",
            "version": "1.0.0",
            "description": "Production NLP Query Engine",
            "architecture": "FastAPI + AI + Multi-Database"
        },
        "supported_databases": [
            "SQLite",
            "PostgreSQL", 
            "MySQL",
            "SQL Server"
        ],
        "ai_models": [
            "Google Gemini 1.5 Flash",
            "Rule-based fallback"
        ],
        "query_types": [
            "Simple SELECT",
            "Aggregations (COUNT, SUM, AVG, MAX, MIN)",
            "Filtered queries with WHERE clauses",
            "Multi-table JOINs", 
            "Grouped results with GROUP BY",
            "Sorted results with ORDER BY"
        ],
        "performance_features": [
            "Query result caching",
            "Schema analysis caching",
            "SQL optimization",
            "Connection pooling"
        ]
    }


if __name__ == "__main__":
    import uvicorn
    
    # Production server configuration
    uvicorn.run(
        "app.main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,  # Disable in production
        log_level=getattr(settings, 'LOG_LEVEL', 'INFO').lower(),
        access_log=True,
        server_header=False,  # Security
        date_header=False     # Security
    )