#!/usr/bin/env python3
"""
QueryLink Production Server

Simple HTTP server for QueryLink when FastAPI is not available.
Provides basic API endpoints for testing and demonstration.
"""

import json
import asyncio
import logging
import sys
from pathlib import Path
from http.server import HTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

# Add app directory to path
sys.path.insert(0, str(Path(__file__).parent / 'app'))

# Import our services
from app.services.schema_discovery import schema_discovery
from app.services.query_engine import get_query_engine

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Global services
query_engine = None
current_schema = None

class QueryLinkHandler(BaseHTTPRequestHandler):
    """HTTP request handler for QueryLink API."""
    
    def _send_json_response(self, data, status=200):
        """Send JSON response."""
        self.send_response(status)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()
        self.wfile.write(json.dumps(data, indent=2).encode())
    
    def _send_html_response(self, html):
        """Send HTML response."""
        self.send_response(200)
        self.send_header('Content-type', 'text/html')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(html.encode())
    
    def do_OPTIONS(self):
        """Handle OPTIONS requests for CORS."""
        self._send_json_response({})
    
    def do_GET(self):
        """Handle GET requests."""
        path = urlparse(self.path).path
        
        try:
            if path == '/':
                self._handle_root()
            elif path == '/api/info':
                self._handle_api_info()
            elif path == '/api/health':
                self._handle_health()
            elif path == '/api/schema':
                self._handle_schema()
            elif path == '/demo':
                self._handle_demo_page()
            else:
                self._send_json_response({'error': 'Not found'}, 404)
        except Exception as e:
            logger.error(f"GET request error: {e}")
            self._send_json_response({'error': str(e)}, 500)
    
    def do_POST(self):
        """Handle POST requests."""
        path = urlparse(self.path).path
        
        try:
            if path == '/api/query':
                self._handle_query()
            elif path == '/api/analyze':
                self._handle_analyze()
            else:
                self._send_json_response({'error': 'Not found'}, 404)
        except Exception as e:
            logger.error(f"POST request error: {e}")
            self._send_json_response({'error': str(e)}, 500)
    
    def _handle_root(self):
        """Handle root endpoint."""
        self._send_json_response({
            "message": "QueryLink Production Server",
            "version": "1.0.0",
            "status": "running",
            "endpoints": {
                "api_info": "/api/info",
                "health": "/api/health",
                "schema": "/api/schema",
                "query": "/api/query (POST)",
                "analyze": "/api/analyze (POST)",
                "demo": "/demo"
            },
            "demo_queries": [
                "How many employees do we have?",
                "Show me all employees in engineering department",
                "What is the average salary of employees?",
                "List employees with their names and emails"
            ]
        })
    
    def _handle_api_info(self):
        """Handle API info endpoint."""
        self._send_json_response({
            "api": "QueryLink Production API",
            "version": "1.0.0",
            "capabilities": {
                "schema_discovery": True,
                "natural_language_queries": True,
                "ai_powered": query_engine.gemini_client is not None if query_engine else False,
                "multi_database": True,
                "query_optimization": True
            },
            "supported_databases": ["SQLite", "PostgreSQL", "MySQL", "SQL Server"],
            "sample_database": "/home/admindeb/Projects/querylink/backend/data/employees.db"
        })
    
    def _handle_health(self):
        """Handle health check."""
        global current_schema, query_engine
        
        self._send_json_response({
            "status": "healthy",
            "services": {
                "schema_discovery": schema_discovery is not None,
                "query_engine": query_engine is not None,
                "sample_database": Path("data/employees.db").exists()
            },
            "schema_loaded": current_schema is not None,
            "ai_available": query_engine.gemini_client is not None if query_engine else False
        })
    
    def _handle_schema(self):
        """Handle schema endpoint."""
        global current_schema
        
        if current_schema is None:
            self._send_json_response({
                "error": "Schema not loaded",
                "message": "POST to /api/analyze to load schema"
            }, 400)
        else:
            summary = asyncio.run(schema_discovery.get_schema_summary(current_schema))
            self._send_json_response({
                "schema_summary": summary,
                "full_schema_available": True
            })
    
    def _handle_query(self):
        """Handle query endpoint."""
        global current_schema, query_engine
        
        if current_schema is None:
            self._send_json_response({
                "error": "Schema not loaded",
                "message": "POST to /api/analyze first to load schema"
            }, 400)
            return
        
        # Read request body
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode()
        
        try:
            data = json.loads(post_data) if post_data else {}
        except json.JSONDecodeError:
            self._send_json_response({'error': 'Invalid JSON'}, 400)
            return
        
        query_text = data.get('query', '')
        if not query_text:
            self._send_json_response({'error': 'Query text required'}, 400)
            return
        
        # Process query
        result = asyncio.run(query_engine.process_query(query_text, current_schema))
        
        response = {
            "query": query_text,
            "sql": result.sql,
            "success": result.success,
            "confidence": result.confidence,
            "query_type": result.query_type,
            "tables_used": result.tables_used,
            "columns_used": result.columns_used,
            "execution_time": result.execution_time
        }
        
        if not result.success:
            response["error"] = result.error_message
        
        self._send_json_response(response)
    
    def _handle_analyze(self):
        """Handle analyze endpoint."""
        global current_schema
        
        # Read request body
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length).decode()
        
        try:
            data = json.loads(post_data) if post_data else {}
        except json.JSONDecodeError:
            data = {}
        
        connection_string = data.get('connection_string', 'sqlite:///data/employees.db')
        
        # Analyze schema
        current_schema = asyncio.run(
            schema_discovery.analyze_database(connection_string, force_refresh=True)
        )
        
        self._send_json_response({
            "message": "Schema analysis complete",
            "tables": list(current_schema.get('tables', {}).keys()),
            "database_type": current_schema.get('database_type'),
            "service_mode": current_schema.get('service_mode'),
            "total_rows": current_schema.get('database_metrics', {}).get('total_rows', 0)
        })
    
    def _handle_demo_page(self):
        """Handle demo page."""
        html = '''<!DOCTYPE html>
<html>
<head>
    <title>QueryLink Demo</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
        .container { max-width: 800px; margin: 0 auto; }
        .query-box { width: 100%; height: 100px; margin: 10px 0; padding: 10px; }
        .result-box { background: #f5f5f5; padding: 15px; margin: 10px 0; border-radius: 5px; }
        .sql-result { background: #e8f5e8; padding: 10px; margin: 5px 0; border-radius: 3px; font-family: monospace; }
        button { padding: 10px 20px; background: #007bff; color: white; border: none; border-radius: 5px; cursor: pointer; }
        button:hover { background: #0056b3; }
        .status { padding: 10px; margin: 10px 0; border-radius: 5px; }
        .success { background: #d4edda; border: 1px solid #c3e6cb; }
        .error { background: #f8d7da; border: 1px solid #f5c6cb; }
        .samples { background: #e2e3e5; padding: 15px; margin: 20px 0; border-radius: 5px; }
        .sample-query { cursor: pointer; padding: 5px; margin: 2px 0; background: white; border-radius: 3px; }
        .sample-query:hover { background: #f8f9fa; }
    </style>
</head>
<body>
    <div class="container">
        <h1>🚀 QueryLink Demo</h1>
        <p>Natural Language to SQL Query Engine</p>
        
        <div class="status" id="status">
            <strong>Status:</strong> <span id="status-text">Loading...</span>
        </div>
        
        <button onclick="initializeSchema()">Initialize Schema</button>
        
        <div class="samples">
            <h3>Sample Queries (click to try):</h3>
            <div class="sample-query" onclick="setQuery('How many employees do we have?')">How many employees do we have?</div>
            <div class="sample-query" onclick="setQuery('Show me all employees in engineering department')">Show me all employees in engineering department</div>
            <div class="sample-query" onclick="setQuery('What is the average salary of employees?')">What is the average salary of employees?</div>
            <div class="sample-query" onclick="setQuery('List employees with their names and emails')">List employees with their names and emails</div>
            <div class="sample-query" onclick="setQuery('Show me employees hired after 2020')">Show me employees hired after 2020</div>
        </div>
        
        <h3>Enter Your Query:</h3>
        <textarea id="queryInput" class="query-box" placeholder="Enter your natural language query here..."></textarea><br>
        <button onclick="processQuery()">Process Query</button>
        
        <div id="result" class="result-box" style="display:none;">
            <h4>Result:</h4>
            <div id="resultContent"></div>
        </div>
    </div>

    <script>
        async function checkHealth() {
            try {
                const response = await fetch('/api/health');
                const data = await response.json();
                document.getElementById('status-text').innerHTML = 
                    `${data.status} - Schema: ${data.schema_loaded ? 'Loaded' : 'Not loaded'}`;
                document.getElementById('status').className = 
                    'status ' + (data.status === 'healthy' ? 'success' : 'error');
            } catch (e) {
                document.getElementById('status-text').textContent = 'Error connecting to server';
                document.getElementById('status').className = 'status error';
            }
        }
        
        async function initializeSchema() {
            try {
                const response = await fetch('/api/analyze', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({})
                });
                const data = await response.json();
                alert(`Schema initialized: ${data.tables.length} tables found`);
                checkHealth();
            } catch (e) {
                alert('Error initializing schema: ' + e.message);
            }
        }
        
        function setQuery(query) {
            document.getElementById('queryInput').value = query;
        }
        
        async function processQuery() {
            const query = document.getElementById('queryInput').value;
            if (!query) return;
            
            try {
                const response = await fetch('/api/query', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({query: query})
                });
                const data = await response.json();
                
                const resultDiv = document.getElementById('result');
                const contentDiv = document.getElementById('resultContent');
                
                if (data.success) {
                    contentDiv.innerHTML = `
                        <strong>Query:</strong> ${data.query}<br>
                        <strong>Type:</strong> ${data.query_type}<br>
                        <strong>Confidence:</strong> ${(data.confidence * 100).toFixed(0)}%<br>
                        <strong>Processing Time:</strong> ${(data.execution_time * 1000).toFixed(1)}ms<br>
                        <div class="sql-result">
                            <strong>Generated SQL:</strong><br>
                            ${data.sql}
                        </div>
                    `;
                } else {
                    contentDiv.innerHTML = `<strong>Error:</strong> ${data.error}`;
                }
                
                resultDiv.style.display = 'block';
            } catch (e) {
                alert('Error processing query: ' + e.message);
            }
        }
        
        // Initialize
        checkHealth();
    </script>
</body>
</html>'''
        self._send_html_response(html)
    
    def log_message(self, format, *args):
        """Override log message to use our logger."""
        logger.info(f"{self.client_address[0]} - {format % args}")

async def initialize_services():
    """Initialize QueryLink services."""
    global query_engine, current_schema
    
    logger.info("Initializing QueryLink services...")
    
    # Initialize query engine
    query_engine = get_query_engine(schema_discovery)
    logger.info(f"Query engine initialized: {'AI-powered' if query_engine.gemini_client else 'Rule-based'}")
    
    # Pre-load schema
    logger.info("Pre-loading sample schema...")
    current_schema = await schema_discovery.analyze_database('sqlite:///data/employees.db')
    logger.info(f"Schema loaded: {len(current_schema.get('tables', {}))} tables")
    
    logger.info("Services initialized successfully")

def main():
    """Main server function."""
    # Initialize services
    asyncio.run(initialize_services())
    
    # Start server
    server_address = ('', 8000)
    httpd = HTTPServer(server_address, QueryLinkHandler)
    
    print("=" * 60)
    print("🚀 QueryLink Production Server Started")
    print("=" * 60)
    print(f"🌐 Server: http://localhost:8000")
    print(f"📊 Demo Page: http://localhost:8000/demo")
    print(f"🔍 API Info: http://localhost:8000/api/info")
    print(f"💚 Health: http://localhost:8000/api/health")
    print(f"📋 Schema: http://localhost:8000/api/schema")
    print("=" * 60)
    print("Press Ctrl+C to stop the server")
    print()
    
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n🛑 Shutting down server...")
        httpd.shutdown()
        print("✅ Server stopped")

if __name__ == "__main__":
    main()