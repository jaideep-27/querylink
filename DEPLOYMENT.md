# 🚀 QueryLink Deployment Guide

This guide covers different deployment options for the QueryLink application.

## 📋 Prerequisites

- Python 3.11+
- Node.js 18+
- Database (SQLite included, PostgreSQL/MySQL optional)
- Web server (nginx/apache for production)

## 🏠 Local Development

### Quick Start
```bash
# Run the setup script
./quickstart.sh

# Or manually:
# Terminal 1: Backend
cd backend && python3 main_complete.py

# Terminal 2: Frontend  
cd frontend && npm start
```

### Access Points
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/docs

## 🐳 Docker Deployment

### Backend Dockerfile
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .

RUN mkdir -p uploads data logs

EXPOSE 8000

CMD ["uvicorn", "main_complete:app", "--host", "0.0.0.0", "--port", "8000"]
```

### Frontend Dockerfile
```dockerfile
FROM node:18-alpine as build

WORKDIR /app

COPY frontend/package*.json ./
RUN npm ci --only=production

COPY frontend/ .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### Docker Compose
```yaml
version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    ports:
      - "8000:8000"
    environment:
      - GEMINI_API_KEY=${GEMINI_API_KEY}
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
    restart: unless-stopped

  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    ports:
      - "3000:80"
    depends_on:
      - backend
    restart: unless-stopped

  postgres:
    image: postgres:15-alpine
    environment:
      - POSTGRES_DB=querylink
      - POSTGRES_USER=querylink
      - POSTGRES_PASSWORD=your_secure_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

volumes:
  postgres_data:
```

## ☁️ Cloud Deployment

### AWS Deployment

#### Using AWS ECS
```bash
# Build and push images to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account>.dkr.ecr.us-east-1.amazonaws.com

# Backend
docker build -f Dockerfile.backend -t querylink-backend .
docker tag querylink-backend:latest <account>.dkr.ecr.us-east-1.amazonaws.com/querylink-backend:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/querylink-backend:latest

# Frontend
docker build -f Dockerfile.frontend -t querylink-frontend .
docker tag querylink-frontend:latest <account>.dkr.ecr.us-east-1.amazonaws.com/querylink-frontend:latest
docker push <account>.dkr.ecr.us-east-1.amazonaws.com/querylink-frontend:latest
```

#### Using AWS Lambda (Backend)
```python
# lambda_handler.py
from mangum import Mangum
from main_complete import app

handler = Mangum(app)
```

### Google Cloud Platform

#### Using Cloud Run
```yaml
# backend/cloudbuild.yaml
steps:
  - name: 'gcr.io/cloud-builders/docker'
    args: ['build', '-t', 'gcr.io/$PROJECT_ID/querylink-backend', '.']
  - name: 'gcr.io/cloud-builders/docker'
    args: ['push', 'gcr.io/$PROJECT_ID/querylink-backend']
```

### Heroku Deployment

#### Backend (Procfile)
```
web: uvicorn main_complete:app --host=0.0.0.0 --port=${PORT:-8000}
```

#### Frontend (Build Pack)
```bash
# Set Node.js buildpack
heroku buildpacks:set heroku/nodejs

# Deploy
git push heroku main
```

## 🔧 Production Configuration

### Environment Variables
```bash
# Backend (.env)
GEMINI_API_KEY=your_gemini_api_key
DATABASE_URL=postgresql://user:pass@localhost/dbname
REDIS_URL=redis://localhost:6379
LOG_LEVEL=INFO
MAX_FILE_SIZE=10485760
UPLOAD_DIR=/app/uploads

# Frontend (.env.production)
REACT_APP_API_URL=https://api.yourapp.com
REACT_APP_ENVIRONMENT=production
```

### Nginx Configuration
```nginx
# /etc/nginx/sites-available/querylink
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /var/www/querylink/build;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api/ {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # File uploads
    client_max_body_size 10M;
}
```

### SSL with Let's Encrypt
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
0 12 * * * /usr/bin/certbot renew --quiet
```

## 📊 Monitoring & Logging

### Application Monitoring
```python
# Add to main_complete.py
import logging
from prometheus_client import Counter, Histogram, generate_latest

# Metrics
REQUEST_COUNT = Counter('querylink_requests_total', 'Total requests')
REQUEST_DURATION = Histogram('querylink_request_duration_seconds', 'Request duration')

@app.middleware("http")
async def add_monitoring(request, call_next):
    start_time = time.time()
    REQUEST_COUNT.inc()
    
    response = await call_next(request)
    
    REQUEST_DURATION.observe(time.time() - start_time)
    return response

@app.get("/metrics")
async def metrics():
    return Response(generate_latest(), media_type="text/plain")
```

### Log Aggregation
```bash
# Using ELK Stack
docker run -d --name elasticsearch -p 9200:9200 -e "discovery.type=single-node" elasticsearch:7.14.0
docker run -d --name kibana -p 5601:5601 --link elasticsearch:elasticsearch kibana:7.14.0
docker run -d --name logstash -p 5044:5044 --link elasticsearch:elasticsearch logstash:7.14.0
```

## 🔒 Security Considerations

### Production Security
```python
# Add security headers
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.middleware.httpsredirect import HTTPSRedirectMiddleware

app.add_middleware(TrustedHostMiddleware, allowed_hosts=["your-domain.com"])
app.add_middleware(HTTPSRedirectMiddleware)
```

### Database Security
```bash
# PostgreSQL security
ALTER USER querylink WITH PASSWORD 'very_secure_password';
GRANT CONNECT ON DATABASE querylink TO querylink;
GRANT USAGE ON SCHEMA public TO querylink;
GRANT CREATE ON SCHEMA public TO querylink;
```

## 📈 Scaling

### Horizontal Scaling
```yaml
# Kubernetes deployment
apiVersion: apps/v1
kind: Deployment
metadata:
  name: querylink-backend
spec:
  replicas: 3
  selector:
    matchLabels:
      app: querylink-backend
  template:
    metadata:
      labels:
        app: querylink-backend
    spec:
      containers:
      - name: backend
        image: querylink-backend:latest
        ports:
        - containerPort: 8000
        env:
        - name: GEMINI_API_KEY
          valueFrom:
            secretKeyRef:
              name: querylink-secrets
              key: gemini-api-key
```

### Load Balancing
```bash
# HAProxy configuration
backend querylink_backend
    balance roundrobin
    server backend1 10.0.1.10:8000 check
    server backend2 10.0.1.11:8000 check
    server backend3 10.0.1.12:8000 check
```

## 🔄 CI/CD Pipeline

### GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy QueryLink

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v2
    
    - name: Setup Python
      uses: actions/setup-python@v2
      with:
        python-version: '3.11'
    
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
    
    - name: Run tests
      run: |
        cd backend && python -m pytest
        cd ../frontend && npm test -- --coverage --passWithNoTests
    
    - name: Build and deploy
      run: |
        # Your deployment commands
```

## 🆘 Troubleshooting

### Common Issues

1. **Memory Issues**
   ```bash
   # Increase Node.js memory
   export NODE_OPTIONS="--max-old-space-size=4096"
   ```

2. **Database Connection**
   ```bash
   # Check database connectivity
   psql -h localhost -U querylink -d querylink -c "SELECT 1;"
   ```

3. **File Upload Issues**
   ```bash
   # Check disk space
   df -h
   # Check permissions
   ls -la uploads/
   ```

---

For more detailed information, refer to the main [README.md](README.md) file.