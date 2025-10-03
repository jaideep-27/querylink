#!/bin/bash

echo "🛑 Stopping QueryLink Production System..."

# Kill backend process
if [ -f backend.pid ]; then
    BACKEND_PID=$(cat backend.pid)
    kill $BACKEND_PID 2>/dev/null
    rm backend.pid
    echo "✅ Backend stopped (PID: $BACKEND_PID)"
fi

# Kill frontend process
if [ -f frontend.pid ]; then
    FRONTEND_PID=$(cat frontend.pid)
    kill $FRONTEND_PID 2>/dev/null
    rm frontend.pid
    echo "✅ Frontend stopped (PID: $FRONTEND_PID)"
fi

# Kill any remaining processes
pkill -f "main_complete.py"
pkill -f "react-scripts start"

echo "✅ QueryLink Production System stopped."