import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:8000/api';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    console.log(`API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('API Response Error:', error.response?.data || error.message);
    
    // Handle different error types
    if (error.code === 'ECONNABORTED') {
      throw new Error('Request timeout. Please try again.');
    }
    
    if (error.response?.status === 404) {
      throw new Error('API endpoint not found.');
    }
    
    if (error.response?.status >= 500) {
      throw new Error('Server error. Please try again later.');
    }
    
    throw error;
  }
);

export const apiService = {
  // Health and Status
  getHealth: () => apiClient.get('/health').then(res => res.data),
  getSystemStatus: () => apiClient.get('/status').then(res => res.data),
  
  // Database Connection
  connectDatabase: (connectionData) => 
    apiClient.post('/ingest/database', connectionData).then(res => res.data),
  
  testDatabaseConnection: (connectionString) =>
    apiClient.post('/ingest/database', { 
      connection_string: connectionString, 
      test_only: true 
    }).then(res => res.data),
  
  // Document Management
  uploadDocuments: (files) => {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });
    
    return apiClient.post('/ingest/documents', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 60000, // 1 minute for file uploads
    }).then(res => res.data);
  },
  
  getIngestionStatus: () => 
    apiClient.get('/ingest/status').then(res => res.data),
  
  listDocuments: () =>
    apiClient.get('/ingest/documents').then(res => res.data),
  
  clearDocuments: () =>
    apiClient.delete('/ingest/documents').then(res => res.data),
  
  // Query Processing
  processQuery: (queryData) =>
    apiClient.post('/query', queryData).then(res => res.data),
  
  getQueryHistory: () =>
    apiClient.get('/query/history').then(res => res.data),
  
  getQuerySuggestions: (partialQuery) =>
    apiClient.post('/query/suggestions', { 
      partial_query: partialQuery 
    }).then(res => res.data),
  
  getCurrentSchema: () =>
    apiClient.get('/query/schema').then(res => res.data),
  
  getPerformanceMetrics: () =>
    apiClient.get('/query/performance').then(res => res.data),
};

// Utility functions for error handling
export const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      message: error.response.data?.detail || error.response.data?.message || 'Server error',
      status: error.response.status,
      data: error.response.data
    };
  } else if (error.request) {
    // Request made but no response received
    return {
      message: 'No response from server. Please check your connection.',
      status: 0,
      data: null
    };
  } else {
    // Something else happened
    return {
      message: error.message || 'An unexpected error occurred',
      status: 0,
      data: null
    };
  }
};

export const isNetworkError = (error) => {
  return !error.response && error.request;
};

export const isServerError = (error) => {
  return error.response && error.response.status >= 500;
};

export const isClientError = (error) => {
  return error.response && error.response.status >= 400 && error.response.status < 500;
};

export default apiService;