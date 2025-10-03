# 🧠 QueryLink - AI-Powered Natural Language Query Engine

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![React](https://img.shields.io/badge/React-18.x-blue.svg)](https://reactjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104+-green.svg)](https://fastapi.tiangolo.com/)
[![Status](https://img.shields.io/badge/Status-Production%20Ready-brightgreen.svg)]()

**QueryLink** is a complete full-stack application that enables users to query databases and documents using natural language. Built with AI integration (Google Gemini), it features dynamic schema discovery, document processing, and a professional React frontend.

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- npm or yarn

### Installation & Setup

1. **Clone and Navigate**
   ```bash
   git clone <repository-url>
   cd querylink
   ```

2. **Backend Setup**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

3. **Frontend Setup**
   ```bash
   cd ../frontend
   npm install
   ```

4. **Start the Application**
   
   **Backend (Terminal 1):**
   ```bash
   cd backend
   python3 main_complete.py
   # Server runs on http://localhost:8000
   ```
   
   **Frontend (Terminal 2):**
   ```bash
   cd frontend
   npm start
   # App runs on http://localhost:3000
   ```

5. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - API Documentation: http://localhost:8000/docs

## 🎯 Features

### ✅ Core Features
- **🧠 AI-Powered Queries** - Natural language to SQL conversion using Google Gemini
- **🗄️ Dynamic Database Connection** - Connect to SQLite, PostgreSQL, MySQL
- **📄 Document Processing** - Upload and process PDF, DOCX, CSV, TXT files
- **🔍 Intelligent Search** - Search across databases and documents simultaneously  
- **📊 Real-time Analytics** - Performance monitoring and usage statistics
- **🎨 Modern UI** - Minimalistic, professional React interface

### 🚀 Advanced Features
- **Dynamic Schema Discovery** - Automatic database structure detection
- **Document Embeddings** - AI-powered document similarity search
- **Query Caching** - Optimized performance with intelligent caching
- **Multi-format Support** - Handle various file types and database systems
- **Responsive Design** - Works seamlessly on desktop and mobile
- **Error Handling** - Comprehensive error management and user feedback

## 🏗️ Architecture

### Backend (FastAPI)
```
backend/
├── main_complete.py          # Production FastAPI server
├── app/
│   ├── main.py              # Core application
│   ├── api/routes/          # API endpoints
│   │   ├── query.py         # Query processing
│   │   ├── ingest.py        # Data ingestion
│   │   └── health.py        # Health monitoring
│   ├── services/            # Business logic
│   │   ├── query_engine.py  # AI query processing
│   │   ├── document_processor.py  # Document handling
│   │   └── schema_discovery.py    # Database discovery
│   ├── core/                # Core utilities
│   │   ├── config.py        # Configuration
│   │   ├── database.py      # Database connections
│   │   └── cache.py         # Caching system
│   └── models/              # Data models
├── data/                    # Database files
└── uploads/                 # Uploaded documents
```

### Frontend (React)
```
frontend/
├── src/
│   ├── App.js              # Main application component
│   ├── index.css           # Professional styling
│   ├── pages/              # Page components
│   │   ├── Dashboard.js    # Overview dashboard
│   │   ├── DatabaseConnection.js  # DB connection
│   │   ├── DocumentUpload.js      # File upload
│   │   ├── QueryInterface.js      # AI query interface
│   │   └── Analytics.js    # Analytics dashboard
│   └── services/
│       └── api.js          # API service layer
├── public/                 # Static assets
└── package.json           # Dependencies
```

## 🔧 API Endpoints

### Query Processing
- `POST /api/query` - Process natural language queries
- `GET /api/query/history` - Get query history

### Data Ingestion  
- `POST /api/ingest/database` - Connect database
- `POST /api/ingest/documents` - Upload documents
- `GET /api/ingest/status` - Get ingestion status
- `GET /api/ingest/documents` - List processed documents

### System Health
- `GET /api/health` - System health and statistics

## 🎨 User Interface

### Navigation
The application features a clean, professional interface with 5 main sections:

1. **📊 Dashboard** - Overview with quick actions and statistics
2. **🗄️ Database** - Database connection management
3. **📄 Documents** - File upload and document processing
4. **🧠 AI Query** - Natural language query interface
5. **📈 Analytics** - Performance monitoring and insights

### Key UI Features
- **Minimalistic Design** - Clean, professional appearance
- **Real-time Updates** - Live statistics and status indicators
- **Drag & Drop Upload** - Intuitive file upload experience
- **Responsive Layout** - Adapts to different screen sizes
- **Loading States** - Clear feedback for all operations
- **Error Handling** - User-friendly error messages

## 🔍 Usage Examples

### 1. Database Connection
```javascript
// Connect to SQLite database
POST /api/ingest/database
{
  "connection_string": "sqlite:///demo.db",
  "test_only": false
}
```

### 2. Natural Language Queries
```javascript
// Ask questions in plain English
POST /api/query
{
  "query": "How many employees work in engineering?",
  "include_documents": true
}

// Example queries:
- "Show me Python developers earning over 70000"
- "Find employees with JavaScript skills"
- "List performance reviews from this quarter"
```

### 3. Document Upload
```javascript
// Upload multiple files
POST /api/ingest/documents
FormData with files: ['resume.pdf', 'employees.csv']
```

## 🛠️ Configuration

### Environment Variables
Create a `.env` file in the backend directory:
```env
GEMINI_API_KEY=your_gemini_api_key_here
LOG_LEVEL=INFO
UPLOAD_DIR=uploads
MAX_FILE_SIZE=10485760  # 10MB
```

### Database Configuration
The application supports multiple database types:
- **SQLite**: `sqlite:///path/to/database.db`
- **PostgreSQL**: `postgresql://user:password@localhost/dbname`
- **MySQL**: `mysql://user:password@localhost/dbname`

## 🧪 Testing

### Backend Tests
```bash
cd backend
python test_complete_system.py
python test_system_verification.py
```

### Frontend Tests
```bash
cd frontend
npm test
```

### System Verification
```bash
# Run complete system verification
python backend/test_system_verification.py
```

## 📊 Performance Features

### Caching System
- **Query Caching** - Stores frequently used queries
- **Schema Caching** - Caches database structure
- **Document Caching** - Optimizes document retrieval

### Monitoring
- **Real-time Statistics** - Query count, processing time
- **Performance Metrics** - Response times, success rates
- **Usage Analytics** - User interaction patterns

## 🔒 Security Features

### Data Protection
- **Input Validation** - Comprehensive input sanitization
- **SQL Injection Prevention** - Parameterized queries
- **File Upload Security** - Type and size restrictions
- **Error Sanitization** - Safe error message handling

### API Security
- **CORS Configuration** - Proper cross-origin handling
- **Request Validation** - Schema-based validation
- **Rate Limiting** - Protection against abuse

## 🚀 Deployment

### Production Deployment
1. **Backend**:
   ```bash
   uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 4
   ```

2. **Frontend**:
   ```bash
   npm run build
   # Serve build folder with nginx/apache
   ```

### Docker Deployment
```dockerfile
# Dockerfile example for backend
FROM python:3.11-slim
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## 🔧 Development

### Project Structure Guidelines
- **Modular Architecture** - Separate concerns clearly
- **Type Safety** - Use proper typing throughout
- **Error Handling** - Comprehensive error management
- **Documentation** - Document all functions and classes

### Code Style
- **Backend**: Follow PEP 8 Python style guide
- **Frontend**: Use ESLint with React best practices
- **Commit Messages**: Use conventional commit format

## 📋 Troubleshooting

### Common Issues

1. **Port Already in Use**
   ```bash
   # Kill existing processes
   pkill -f "react-scripts start"
   pkill -f "uvicorn"
   ```

2. **Database Connection Issues**
   - Verify connection string format
   - Check database permissions
   - Ensure database server is running

3. **File Upload Problems**
   - Check file size limits (10MB default)
   - Verify file type is supported
   - Ensure uploads directory exists

4. **API Key Issues**
   - Verify Gemini API key is set
   - Check API key permissions
   - Ensure internet connectivity

### Debug Mode
```bash
# Backend debug mode
python main_complete.py --debug

# Frontend debug mode
REACT_APP_DEBUG=true npm start
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Google Gemini AI** - For natural language processing
- **FastAPI** - For the robust backend framework
- **React** - For the dynamic frontend framework
- **SQLite/PostgreSQL/MySQL** - For database support

## 📞 Support

For support, please open an issue on the repository or contact the development team.

---

**QueryLink** - Transform your data queries with the power of AI! 🚀

Made with ❤️ for modern data analysis and AI-powered querying.