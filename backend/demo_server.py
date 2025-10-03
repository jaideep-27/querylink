#!/usr/bin/env python3
"""
QueryLink Test Server - Simplified version using Flask for demonstration
This is a minimal version that showcases the API structure without all dependencies.
"""

import json
import os
import hashlib
from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='../frontend/build')
CORS(app)

# In-memory storage for demonstration
ingestion_status = {
    "database": {"connected": False, "schema": None, "last_update": None},
    "documents": {"processing": False, "processed_count": 0, "failed_count": 0, "total_chunks": 0}
}

query_history = []
processed_documents = {}

@app.route('/')
def serve_frontend():
    """Serve the React frontend."""
    try:
        return send_from_directory(app.static_folder, 'index.html')
    except:
        return jsonify({
            "name": "QueryLink API",
            "version": "1.0.0",
            "description": "NLP Query Engine for Employee Data",
            "status": "Demo Mode - Frontend not built",
            "docs": "/api/docs",
            "health": "/api/health"
        })

@app.route('/api/health')
def health_check():
    """Basic health check endpoint."""
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0-demo",
        "service": "QueryLink"
    })

@app.route('/api/status')
def system_status():
    """System status with mock data."""
    return jsonify({
        "api": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "1.0.0-demo",
        "cache": "disconnected",
        "gemini_ai": "configured" if os.getenv('GEMINI_API_KEY') else "not configured"
    })

@app.route('/api/ingest/database', methods=['POST'])
def connect_database():
    """Mock database connection endpoint."""
    data = request.get_json()
    connection_string = data.get('connection_string', '')
    test_only = data.get('test_only', False)
    
    if not connection_string:
        return jsonify({"success": False, "message": "Connection string required"}), 400
    
    # Mock schema for demonstration
    mock_schema = {
        "database_type": "postgresql" if "postgresql" in connection_string.lower() else "sqlite",
        "tables": {
            "employees": {
                "purpose": "employees",
                "row_count": 150,
                "columns": [
                    {"name": "id", "type": "INTEGER", "primary_key": True, "nullable": False},
                    {"name": "first_name", "type": "VARCHAR(50)", "primary_key": False, "nullable": False},
                    {"name": "last_name", "type": "VARCHAR(50)", "primary_key": False, "nullable": False},
                    {"name": "email", "type": "VARCHAR(100)", "primary_key": False, "nullable": False},
                    {"name": "department_id", "type": "INTEGER", "primary_key": False, "nullable": True, "foreign_key": "departments.id"},
                    {"name": "salary", "type": "DECIMAL(10,2)", "primary_key": False, "nullable": True},
                    {"name": "hire_date", "type": "DATE", "primary_key": False, "nullable": True}
                ]
            },
            "departments": {
                "purpose": "departments",
                "row_count": 8,
                "columns": [
                    {"name": "id", "type": "INTEGER", "primary_key": True, "nullable": False},
                    {"name": "name", "type": "VARCHAR(100)", "primary_key": False, "nullable": False},
                    {"name": "manager_id", "type": "INTEGER", "primary_key": False, "nullable": True},
                    {"name": "budget", "type": "DECIMAL(12,2)", "primary_key": False, "nullable": True}
                ]
            }
        },
        "relationships": [
            {
                "from_table": "employees",
                "from_column": "department_id", 
                "to_table": "departments",
                "to_column": "id",
                "type": "foreign_key"
            }
        ]
    }
    
    if not test_only:
        ingestion_status["database"] = {
            "connected": True,
            "schema": mock_schema,
            "last_update": datetime.now().isoformat(),
            "connection_string": connection_string
        }
    
    return jsonify({
        "success": True,
        "message": f"{'Connection test successful' if test_only else 'Connected successfully'}. Found {len(mock_schema['tables'])} tables.",
        "schema": mock_schema if not test_only else None,
        "table_count": len(mock_schema['tables']),
        "connection_tested": True
    })

@app.route('/api/ingest/documents', methods=['POST'])
def upload_documents():
    """Mock document upload endpoint."""
    files = request.files.getlist('files')
    
    if not files or files == []:
        return jsonify({"error": "No files provided"}), 400
    
    uploaded_files = []
    for file in files:
        if file.filename:
            # Mock processing
            doc_id = hashlib.md5(f"{file.filename}{datetime.now()}".encode()).hexdigest()
            processed_documents[doc_id] = {
                'file_name': file.filename,
                'file_type': os.path.splitext(file.filename)[1],
                'processed_at': datetime.now().isoformat(),
                'chunks': 5  # Mock chunk count
            }
            uploaded_files.append(file.filename)
    
    ingestion_status["documents"]["processed_count"] += len(uploaded_files)
    ingestion_status["documents"]["total_chunks"] += len(uploaded_files) * 5
    
    return jsonify({
        "message": f"Uploaded {len(uploaded_files)} files successfully. Processing started.",
        "files": uploaded_files,
        "processing": False
    })

@app.route('/api/ingest/status')
def get_ingestion_status():
    """Get ingestion status."""
    return jsonify({
        "database": ingestion_status["database"],
        "documents": {
            **ingestion_status["documents"],
            "total_documents": len(processed_documents),
            "documents_with_embeddings": len(processed_documents)
        },
        "system": {
            "upload_dir": "./uploads",
            "max_file_size": 10485760,
            "supported_formats": [".pdf", ".docx", ".txt", ".csv"]
        }
    })

@app.route('/api/query', methods=['POST'])
def process_query():
    """Mock query processing endpoint."""
    data = request.get_json()
    query = data.get('query', '')
    
    if not query:
        return jsonify({"error": "Query is required"}), 400
    
    # Mock query processing
    query_type = 'sql'
    if any(word in query.lower() for word in ['resume', 'document', 'skills']):
        query_type = 'document'
    
    # Generate mock SQL
    mock_sql = f"SELECT * FROM employees WHERE name LIKE '%{query.split()[-1] if query.split() else 'search'}%' LIMIT 10;"
    
    result = {
        "success": True,
        "query_type": query_type,
        "original_query": query,
        "results": {
            "type": query_type,
            "results": {
                "sql_query": mock_sql,
                "note": "This is a mock response. In the full version, this would execute real SQL queries and document searches.",
                "would_execute": True
            } if query_type == 'sql' else [
                {
                    "document_name": "sample_resume.pdf",
                    "document_type": ".pdf",
                    "chunk_text": f"This document contains information related to: {query}",
                    "similarity_score": 0.85,
                    "chunk": {"chunk_type": "skills", "text": f"Mock search result for: {query}"}
                }
            ]
        },
        "cache_hit": False,
        "response_time": 0.15,
        "timestamp": datetime.now().isoformat()
    }
    
    # Add to history
    query_history.append({
        "query": query,
        "type": query_type,
        "timestamp": datetime.now().isoformat(),
        "response_time": 0.15
    })
    
    return jsonify(result)

@app.route('/api/query/history')
def get_query_history():
    """Get query history."""
    return jsonify({
        "history": query_history[-20:],
        "summary": {
            "total_queries": len(query_history),
            "average_response_time": 0.15,
            "query_types": {"sql": len([q for q in query_history if q.get('type') == 'sql'])}
        }
    })

@app.route('/api/query/suggestions', methods=['POST'])
def get_query_suggestions():
    """Get query suggestions."""
    data = request.get_json()
    partial_query = data.get('partial_query', '').lower()
    
    suggestions = [
        "How many employees do we have?",
        "Show me all employees in the IT department",
        "What is the average salary?",
        "Top 5 highest paid employees",
        "List all departments",
        "Show me employees hired in 2023"
    ]
    
    # Filter based on partial query
    if partial_query:
        suggestions = [s for s in suggestions if partial_query in s.lower()]
    
    return jsonify({"suggestions": suggestions[:5]})

@app.route('/api/query/schema')
def get_current_schema():
    """Get current database schema."""
    if not ingestion_status["database"]["connected"]:
        return jsonify({"connected": False}), 400
    
    schema = ingestion_status["database"]["schema"]
    return jsonify({
        "connected": True,
        "table_count": len(schema.get('tables', {})),
        "tables": schema.get('tables', {})
    })

@app.route('/api/query/performance')
def get_performance_metrics():
    """Get performance metrics."""
    return jsonify({
        "query_metrics": {
            "total_queries": len(query_history),
            "average_response_time": 0.15,
            "cache_hit_rate": 0.0,
            "query_types": {"sql": len(query_history)}
        },
        "system_metrics": {
            "cache_connected": False,
            "documents_processed": len(processed_documents),
            "database_connected": ingestion_status["database"]["connected"]
        }
    })

if __name__ == '__main__':
    print("🚀 Starting QueryLink Demo Server...")
    print("📋 This is a simplified demo version using Flask")
    print("🔧 For full functionality, install all dependencies from requirements.txt")
    print("🌐 Access the API at: http://localhost:8000")
    
    # Create uploads directory
    os.makedirs('uploads', exist_ok=True)
    
    app.run(host='0.0.0.0', port=8000, debug=True)