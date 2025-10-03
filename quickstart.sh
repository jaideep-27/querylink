#!/bin/bash

# QueryLink Quick Start Script
# This script sets up and runs the QueryLink application

echo "🧠 QueryLink - AI-Powered Query Engine"
echo "======================================"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "README.md" ] || [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo -e "${RED}❌ Error: Please run this script from the QueryLink root directory${NC}"
    exit 1
fi

echo -e "${BLUE}📋 Checking prerequisites...${NC}"

# Check Python
if ! command -v python3 &> /dev/null; then
    echo -e "${RED}❌ Python 3 is not installed${NC}"
    echo "Please install Python 3.11+ from https://python.org"
    exit 1
fi
echo -e "${GREEN}✅ Python 3 found${NC}"

# Check Node.js
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed${NC}"
    echo "Please install Node.js 18+ from https://nodejs.org"
    exit 1
fi
echo -e "${GREEN}✅ Node.js found${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm is not installed${NC}"
    echo "Please install npm (usually comes with Node.js)"
    exit 1
fi
echo -e "${GREEN}✅ npm found${NC}"

echo ""
echo -e "${BLUE}🔧 Setting up backend dependencies...${NC}"
cd backend

# Install Python dependencies
if [ ! -f "requirements.txt" ]; then
    echo -e "${YELLOW}⚠️  requirements.txt not found, creating basic requirements${NC}"
    cat > requirements.txt << EOF
fastapi==0.104.1
uvicorn[standard]==0.24.0
google-generativeai==0.3.1
python-multipart==0.0.6
sqlalchemy==2.0.23
pandas==2.1.3
python-docx==0.8.11
PyPDF2==3.0.1
chromadb==0.4.17
sentence-transformers==2.2.2
aiofiles==23.2.1
pydantic==2.5.0
EOF
fi

pip install -r requirements.txt
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to install Python dependencies${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Backend dependencies installed${NC}"

# Create necessary directories
mkdir -p uploads data logs
echo -e "${GREEN}✅ Created necessary directories${NC}"

echo ""
echo -e "${BLUE}🎨 Setting up frontend dependencies...${NC}"
cd ../frontend

# Install npm dependencies
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to install npm dependencies${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Frontend dependencies installed${NC}"

cd ..

echo ""
echo -e "${GREEN}🎉 Setup complete!${NC}"
echo ""
echo -e "${BLUE}🚀 To start the application:${NC}"
echo ""
echo -e "${YELLOW}1. Start the backend (Terminal 1):${NC}"
echo "   cd backend"
echo "   python3 main_complete.py"
echo ""
echo -e "${YELLOW}2. Start the frontend (Terminal 2):${NC}"
echo "   cd frontend"  
echo "   npm start"
echo ""
echo -e "${YELLOW}3. Open your browser:${NC}"
echo "   Frontend: http://localhost:3000"
echo "   Backend API: http://localhost:8000"
echo "   API Docs: http://localhost:8000/docs"
echo ""
echo -e "${GREEN}📚 For detailed documentation, see README.md${NC}"
echo -e "${GREEN}🎯 Happy querying with AI! 🧠${NC}"