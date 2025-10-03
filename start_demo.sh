#!/bin/bash

echo "🚀 Starting QueryLink Demo Server..."
echo ""
echo "📋 QueryLink - NLP Query Engine for Employee Data"
echo "   A complete natural language query system that:"
echo "   • Automatically discovers database schemas"
echo "   • Converts natural language to SQL queries using Gemini AI"
echo "   • Processes and searches documents with AI embeddings"
echo "   • Provides real-time performance monitoring"
echo ""

# Check if Flask is available
if ! /bin/python3 -c "import flask" 2>/dev/null; then
    echo "⚠️  Flask not found. Installing flask-cors package..."
    if command -v apt &> /dev/null; then
        echo "Installing system packages..."
        echo "Run: sudo apt update && sudo apt install python3-flask python3-flask-cors"
        echo ""
    fi
fi

# Create uploads directory
mkdir -p uploads

echo "🌐 Demo Server Features:"
echo "   • Complete REST API with all endpoints"
echo "   • Mock database schema discovery"  
echo "   • Natural language query processing"
echo "   • Document upload and management"
echo "   • Real-time system monitoring"
echo ""

echo "📱 Frontend Options:"
echo "   1. React Demo (demo.html) - Runs in any browser"
echo "   2. Full React App - Requires Node.js setup"
echo ""

echo "🔧 Configuration:"
echo "   • Set GEMINI_API_KEY in .env for AI features"
echo "   • Default database: SQLite (demo mode)"
echo "   • Supports PostgreSQL, MySQL, SQLite"
echo ""

echo "🚀 Starting server on http://localhost:8000"
echo "📋 API Documentation: http://localhost:8000/api/health"
echo "🎯 Frontend Demo: file://$(pwd)/../frontend/demo.html"
echo ""
echo "Press Ctrl+C to stop the server"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Start the demo server
cd /home/admindeb/Projects/querylink/backend
/bin/python3 demo_server.py