#!/bin/bash

# QueryLink Setup Script
echo "🚀 Setting up QueryLink - NLP Query Engine for Employee Data"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is required but not installed."
    exit 1
fi

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed."
    exit 1
fi

echo "✅ Prerequisites check passed"

# Setup backend
echo "📦 Setting up backend..."
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

echo "✅ Backend setup complete"

# Setup frontend
echo "📦 Setting up frontend..."
cd ../frontend

# Install npm dependencies
npm install

echo "✅ Frontend setup complete"

# Create necessary directories
cd ..
mkdir -p backend/uploads
mkdir -p backend/logs

echo "🔧 Creating configuration files..."

# Copy environment file if it doesn't exist
if [ ! -f "backend/.env" ]; then
    cp backend/.env.example backend/.env 2>/dev/null || echo "GEMINI_API_KEY=your_api_key_here" > backend/.env
fi

echo "📋 Setup Summary:"
echo "├── Backend: FastAPI with Gemini AI integration"
echo "├── Frontend: React with modern UI components"
echo "├── Database: SQLite (default) with PostgreSQL/MySQL support"
echo "├── Document Processing: PDF/DOCX/CSV support with embeddings"
echo "└── Features: Natural language to SQL, caching, performance monitoring"

echo ""
echo "🚀 To start the application:"
echo ""
echo "1. Start the backend:"
echo "   cd backend"
echo "   source venv/bin/activate"
echo "   python -m uvicorn app.main:app --reload"
echo ""
echo "2. Start the frontend (in another terminal):"
echo "   cd frontend"
echo "   npm start"
echo ""
echo "3. Open your browser to http://localhost:3000"

echo ""
echo "📖 Next steps:"
echo "1. Configure your Gemini API key in backend/.env"
echo "2. Connect to your employee database"
echo "3. Upload some documents for testing"
echo "4. Start querying with natural language!"

echo ""
echo "🎉 QueryLink setup complete!"