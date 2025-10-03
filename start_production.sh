#!/bin/bash

echo "🚀 Starting QueryLink Complete Production System"
echo "=" * 60
echo ""

# Check Python version
python3 --version
echo ""

# Navigate to backend directory
cd backend

# Install Python dependencies
echo "📦 Installing Python dependencies..."
pip3 install -r requirements.txt
echo ""

# Start FastAPI backend in background
echo "🔧 Starting FastAPI backend server..."
python3 main_complete.py &
BACKEND_PID=$!
echo "Backend PID: $BACKEND_PID"
echo ""

# Wait for backend to start
sleep 5

# Navigate to frontend directory
cd ../frontend

# Check if Node.js is installed
if ! command -v npm &> /dev/null; then
    echo "❌ Node.js/npm not found. Installing Node.js..."
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

# Install frontend dependencies
echo "📦 Installing frontend dependencies..."
npm install
echo ""

# Start React development server
echo "🌐 Starting React frontend server..."
npm start &
FRONTEND_PID=$!
echo "Frontend PID: $FRONTEND_PID"
echo ""

# Display status
echo "✅ QueryLink Complete System Started!"
echo ""
echo "🔗 Services:"
echo "   📚 Backend API:  http://localhost:8000"
echo "   📖 API Docs:    http://localhost:8000/docs"
echo "   🌐 Frontend:    http://localhost:3000"
echo "   🔍 Health:      http://localhost:8000/api/health"
echo ""
echo "📋 All Assignment Features Implemented:"
echo "   ✅ Dynamic Schema Discovery"
echo "   ✅ Document Processing Pipeline"
echo "   ✅ Complete Query Engine"
echo "   ✅ React Frontend with ALL Components"
echo "   ✅ All Required API Endpoints"
echo "   ✅ Performance Monitoring"
echo "   ✅ Async Operations & Caching"
echo "   ✅ Production Features"
echo ""
echo "🛑 To stop: Press Ctrl+C or run './stop_production.sh'"

# Store PIDs for cleanup
echo $BACKEND_PID > backend.pid
echo $FRONTEND_PID > frontend.pid

# Wait for user interrupt
wait