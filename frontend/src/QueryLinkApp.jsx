import React, { useState, useEffect, useCallback, useRef } from 'react';

// Simple icon components (replacing lucide-react to avoid dependency issues)
const SimpleIcon = ({ type, size = 24, color = "currentColor", className = "" }) => {
  const icons = {
    brain: "🧠",
    database: "🗄️", 
    upload: "📤",
    search: "🔍",
    check: "✅",
    error: "❌",
    warning: "⚠️",
    loading: "⏳",
    spark: "✨",
    zap: "⚡",
    chart: "📊",
    file: "📄",
    cpu: "💻",
    activity: "📈"
  };
  
  return <span className={className} style={{fontSize: size, color}}>{icons[type] || "?"}</span>;
};

// API Configuration
const API_BASE = 'http://localhost:8000';

// Custom hooks for API calls
const useAPI = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const apiCall = useCallback(async (url, options = {}) => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE}${url}`, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });
      
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      
      const data = await response.json();
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { apiCall, loading, error };
};

// Database Connector Component - STUNNING MODERN DESIGN
const DatabaseConnector = ({ onSchemaUpdate, darkMode = false }) => {
  const [connectionString, setConnectionString] = useState('sqlite:///demo.db');
  const [isConnected, setIsConnected] = useState(false);
  const [connectionId, setConnectionId] = useState(null);
  const [schemaInfo, setSchemaInfo] = useState(null);
  const { apiCall, loading, error } = useAPI();

  const handleConnect = async () => {
    if (!connectionString.trim()) return;

    try {
      const result = await apiCall('/api/ingest/database', {
        method: 'POST',
        body: JSON.stringify({
          connection_string: connectionString,
          test_only: false
        }),
      });

      setIsConnected(true);
      setConnectionId(result.connection_id);
      setSchemaInfo(result);
      onSchemaUpdate(result.schema);
      
    } catch (err) {
      console.error('Connection failed:', err);
    }
  };

  return (
    <div className={`${darkMode ? 'glass-dark text-white' : 'glass'} rounded-2xl shadow-xl p-8 border-0 hover-lift transition-all duration-300`}>
      <div className="flex items-center mb-6">
        <div className="relative mr-4">
          <Database className="h-8 w-8 text-blue-500 animate-float" />
          <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
        </div>
        <div>
          <h3 className="text-xl font-bold">Database Connection</h3>
          <p className="text-sm opacity-75">Connect to your data source</p>
        </div>
      </div>
      
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Connection String
          </label>
          <input
            type="text"
            value={connectionString}
            onChange={(e) => setConnectionString(e.target.value)}
            placeholder="sqlite:///employees.db"
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
        </div>
        
        <button
          onClick={handleConnect}
          disabled={loading || !connectionString.trim()}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {loading ? (
            <Clock className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Database className="h-4 w-4 mr-2" />
          )}
          {loading ? 'Connecting...' : 'Connect Database'}
        </button>
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}
        
        {isConnected && schemaInfo && (
          <div className="bg-green-50 border border-green-200 rounded-md p-3">
            <div className="flex items-center mb-2">
              <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
              <span className="text-green-800 font-medium">Connected Successfully</span>
            </div>
            <div className="text-sm text-green-700 space-y-1">
              <div>Tables: {schemaInfo.tables_discovered}</div>
              <div>Columns: {schemaInfo.columns_discovered}</div>
              <div>Relationships: {schemaInfo.relationships_found}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Document Uploader Component - STUNNING DRAG & DROP
const DocumentUploader = ({ onDocumentsUpdate, darkMode = false }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadJobs, setUploadJobs] = useState([]);
  const { apiCall, loading } = useAPI();
  const fileInputRef = useRef(null);

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;

    const formData = new FormData();
    Array.from(files).forEach(file => {
      formData.append('files', file);
    });

    try {
      const result = await apiCall('/api/ingest/documents', {
        method: 'POST',
        body: formData,
        headers: {}, // Remove Content-Type to let browser set it with boundary
      });

      // Start polling for status
      const jobId = result.job_id;
      setUploadJobs(prev => [...prev, { 
        id: jobId, 
        status: 'processing', 
        files: Array.from(files).map(f => f.name) 
      }]);
      
      pollJobStatus(jobId);
      
    } catch (err) {
      console.error('Upload failed:', err);
    }
  };

  const pollJobStatus = async (jobId) => {
    const poll = async () => {
      try {
        const status = await apiCall(`/api/ingest/status/${jobId}`);
        
        setUploadJobs(prev => prev.map(job => 
          job.id === jobId ? { ...job, ...status } : job
        ));

        if (status.status === 'completed' || status.status === 'failed') {
          if (status.status === 'completed') {
            onDocumentsUpdate();
          }
          return;
        }

        setTimeout(poll, 1000);
      } catch (err) {
        console.error('Status poll failed:', err);
      }
    };

    poll();
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDrag = (e) => {
    e.preventDefault();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  };

  return (
    <div className={`${darkMode ? 'glass-dark text-white' : 'glass'} rounded-2xl shadow-xl p-8 border-0 hover-lift transition-all duration-300`}>
      <div className="flex items-center mb-6">
        <div className="relative mr-4">
          <Upload className="h-8 w-8 text-green-500 animate-float" style={{animationDelay: '0.5s'}} />
          <Sparkles className="absolute -top-1 -right-1 h-4 w-4 text-yellow-400 animate-pulse" />
        </div>
        <div>
          <h3 className="text-xl font-bold">Document Upload</h3>
          <p className="text-sm opacity-75">Upload your files for AI processing</p>
        </div>
      </div>
      
      <div
        className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
          dragActive 
            ? 'border-blue-400 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
        }`}
        onDrop={handleDrop}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
        <p className="text-lg font-medium text-gray-900 mb-2">
          Drop files here or click to upload
        </p>
        <p className="text-sm text-gray-500">
          Support: PDF, DOCX, TXT, CSV files
        </p>
        
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.csv"
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
      </div>

      {uploadJobs.length > 0 && (
        <div className="mt-4 space-y-2">
          <h4 className="font-medium text-gray-700">Upload Progress</h4>
          {uploadJobs.map((job) => (
            <div key={job.id} className="bg-gray-50 rounded p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">
                  {job.files?.join(', ') || job.id}
                </span>
                <span className={`text-xs px-2 py-1 rounded ${
                  job.status === 'completed' ? 'bg-green-100 text-green-800' :
                  job.status === 'failed' ? 'bg-red-100 text-red-800' :
                  'bg-blue-100 text-blue-800'
                }`}>
                  {job.status}
                </span>
              </div>
              {job.progress_percentage !== undefined && (
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{ width: `${job.progress_percentage}%` }}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// Query Panel Component - AI-POWERED INTERFACE
const QueryPanel = ({ onQuerySubmit, darkMode = false }) => {
  const [query, setQuery] = useState('');
  const [includeDocuments, setIncludeDocuments] = useState(true);
  const { loading } = useAPI();

  const sampleQueries = [
    "How many employees are there?",
    "What's the average salary by department?",
    "Show me employees with Python skills",
    "Who are the top 5 highest paid employees?",
    "List employees hired this year"
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim()) {
      onQuerySubmit({
        query: query.trim(),
        include_documents: includeDocuments
      });
    }
  };

  return (
    <div className={`${darkMode ? 'glass-dark text-white' : 'glass'} rounded-2xl shadow-xl p-8 border-0 hover-lift transition-all duration-300`}>
      <div className="flex items-center mb-6">
        <div className="relative mr-4">
          <Brain className="h-8 w-8 text-purple-500 animate-glow" />
          <Activity className="absolute -bottom-1 -right-1 h-4 w-4 text-pink-400 animate-pulse" />
        </div>
        <div>
          <h3 className="text-xl font-bold">AI Query Interface</h3>
          <p className="text-sm opacity-75">Ask questions in natural language</p>
        </div>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Natural Language Query
          </label>
          <textarea
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask anything about your data..."
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
            disabled={loading}
          />
        </div>
        
        <div className="flex items-center">
          <input
            type="checkbox"
            id="includeDocuments"
            checked={includeDocuments}
            onChange={(e) => setIncludeDocuments(e.target.checked)}
            className="h-4 w-4 text-purple-600 focus:ring-purple-500 border-gray-300 rounded"
          />
          <label htmlFor="includeDocuments" className="ml-2 text-sm text-gray-700">
            Include document search
          </label>
        </div>
        
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="w-full bg-purple-600 text-white py-2 px-4 rounded-md hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
        >
          {loading ? (
            <Clock className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Search className="h-4 w-4 mr-2" />
          )}
          {loading ? 'Processing...' : 'Submit Query'}
        </button>
      </form>
      
      <div className="mt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Sample Queries:</h4>
        <div className="space-y-1">
          {sampleQueries.map((sample, index) => (
            <button
              key={index}
              onClick={() => setQuery(sample)}
              className="block w-full text-left text-sm text-blue-600 hover:text-blue-800 py-1"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// Results View Component - STUNNING RESULTS DISPLAY
const ResultsView = ({ results, darkMode = false }) => {
  const [activeTab, setActiveTab] = useState('database');

  if (!results) {
    return (
      <div className={`${darkMode ? 'glass-dark text-white' : 'glass'} rounded-2xl shadow-xl p-12 border-0 text-center`}>
        <div className="animate-float">
          <Brain className="mx-auto h-16 w-16 text-purple-400 mb-6 opacity-50" />
          <h3 className="text-xl font-semibold mb-2">Ready for Your Query</h3>
          <p className="opacity-75">Ask anything about your data and watch the AI magic happen!</p>
        </div>
      </div>
    );
  }

  const { success, query, sql, database_results, document_results, processing_time, confidence, cache_status, error } = results;

  return (
    <div className={`${darkMode ? 'glass-dark text-white' : 'glass'} rounded-2xl shadow-xl border-0 overflow-hidden`}>
      <div className="p-8 border-b border-white/20">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Query Results</h3>
          <div className="flex items-center space-x-4">
            <span className={`px-2 py-1 text-xs rounded ${
              success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
            }`}>
              {success ? 'Success' : 'Error'}
            </span>
            <span className="text-sm text-gray-500">{processing_time}</span>
            <span className="text-sm text-gray-500">Confidence: {confidence}</span>
            {cache_status === 'hit' && (
              <span className="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                Cached
              </span>
            )}
          </div>
        </div>
        
        <div className="bg-gray-50 rounded p-3 mb-4">
          <p className="text-sm text-gray-700"><strong>Query:</strong> {query}</p>
          {sql && <p className="text-sm text-gray-700 mt-1"><strong>SQL:</strong> {sql}</p>}
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
            <div className="flex items-center">
              <XCircle className="h-5 w-5 text-red-500 mr-2" />
              <span className="text-red-800">{error}</span>
            </div>
          </div>
        )}
      </div>

      {success && (
        <div className="p-6">
          <div className="border-b border-gray-200 mb-4">
            <nav className="-mb-px flex space-x-8">
              <button
                onClick={() => setActiveTab('database')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'database'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Database Results ({database_results?.length || 0})
              </button>
              <button
                onClick={() => setActiveTab('documents')}
                className={`py-2 px-1 border-b-2 font-medium text-sm ${
                  activeTab === 'documents'
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                Document Results ({document_results?.length || 0})
              </button>
            </nav>
          </div>

          {activeTab === 'database' && database_results && (
            <div className="overflow-x-auto">
              {database_results.length > 0 ? (
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      {Object.keys(database_results[0]).map((key) => (
                        <th key={key} className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          {key}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {database_results.slice(0, 50).map((row, index) => (
                      <tr key={index}>
                        {Object.values(row).map((value, cellIndex) => (
                          <td key={cellIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {String(value)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No database results found
                </div>
              )}
            </div>
          )}

          {activeTab === 'documents' && document_results && (
            <div className="space-y-4">
              {document_results.length > 0 ? (
                document_results.map((doc, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium text-gray-900">{doc.filename}</h4>
                      <div className="flex items-center space-x-2">
                        <span className="text-sm text-gray-500">{doc.file_type}</span>
                        <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">
                          {doc.score}% match
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700">{doc.preview}</p>
                  </div>
                ))
              ) : (
                <div className="text-center text-gray-500 py-8">
                  No document results found
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// Metrics Dashboard Component - REAL-TIME ANALYTICS
const MetricsDashboard = ({ darkMode = false }) => {
  const [metrics, setMetrics] = useState(null);
  const [history, setHistory] = useState([]);
  const { apiCall, loading } = useAPI();

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const [historyData, healthData] = await Promise.all([
          apiCall('/api/query/history'),
          apiCall('/api/health')
        ]);
        
        setHistory(historyData.queries || []);
        setMetrics(healthData);
      } catch (err) {
        console.error('Failed to fetch metrics:', err);
      }
    };

    fetchMetrics();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchMetrics, 30000);
    return () => clearInterval(interval);
  }, [apiCall]);

  if (loading && !metrics) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`${darkMode ? 'glass-dark text-white' : 'glass'} rounded-2xl shadow-xl p-8 border-0`}>
      <div className="flex items-center mb-8">
        <div className="relative mr-4">
          <TrendingUp className="h-8 w-8 text-orange-500 animate-glow" style={{animationDelay: '1s'}} />
          <Zap className="absolute -top-1 -right-1 h-4 w-4 text-yellow-400 animate-pulse" />
        </div>
        <div>
          <h3 className="text-2xl font-bold">Performance Dashboard</h3>
          <p className="text-sm opacity-75">Real-time system analytics</p>
        </div>
      </div>

      {metrics && (
        <div className="space-y-6">
          {/* System Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white hover-scale">
              <div className="flex items-center justify-between mb-2">
                <Zap className="h-8 w-8 opacity-75" />
                <div className="text-3xl font-bold animate-pulse">
                  {metrics.stats?.total_queries || 0}
                </div>
              </div>
              <div className="text-sm opacity-90">Total Queries</div>
            </div>
            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white hover-scale">
              <div className="flex items-center justify-between mb-2">
                <Database className="h-8 w-8 opacity-75" />
                <div className="text-3xl font-bold animate-pulse">
                  {metrics.stats?.schemas_discovered || 0}
                </div>
              </div>
              <div className="text-sm opacity-90">Schemas</div>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white hover-scale">
              <div className="flex items-center justify-between mb-2">
                <FileText className="h-8 w-8 opacity-75" />
                <div className="text-3xl font-bold animate-pulse">
                  {metrics.stats?.documents_processed || 0}
                </div>
              </div>
              <div className="text-sm opacity-90">Documents</div>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white hover-scale">
              <div className="flex items-center justify-between mb-2">
                <Activity className="h-8 w-8 opacity-75" />
                <div className="text-3xl font-bold animate-pulse">
                  {metrics.stats?.queries_cached || 0}
                </div>
              </div>
              <div className="text-sm opacity-90">Cached Queries</div>
            </div>
          </div>

          {/* Query History */}
          <div>
            <h4 className="font-medium text-gray-700 mb-3 flex items-center">
              <History className="h-4 w-4 mr-2" />
              Recent Queries
            </h4>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {history.slice(0, 10).map((query, index) => (
                <div key={index} className="bg-gray-50 rounded p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium truncate flex-1 mr-2">
                      {query.query}
                    </span>
                    <div className="flex items-center space-x-2 text-xs text-gray-500">
                      <span>{query.processing_time}</span>
                      {query.success ? (
                        <CheckCircle className="h-3 w-3 text-green-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-red-500" />
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(query.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <div className="text-center text-gray-500 py-4">
                  No query history available
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Main QueryLink App - STUNNING DYNAMIC IMPLEMENTATION
const QueryLinkApp = () => {
  const [currentSchema, setCurrentSchema] = useState(null);
  const [queryResults, setQueryResults] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [darkMode, setDarkMode] = useState(false);
  const [stats, setStats] = useState({ queries: 0, schemas: 0, documents: 0 });
  const { apiCall, loading, error } = useAPI();

  // Load stats on mount
  useEffect(() => {
    const loadStats = async () => {
      try {
        const health = await apiCall('/api/health');
        setStats({
          queries: health.stats?.total_queries || 0,
          schemas: health.stats?.schemas_discovered || 0,
          documents: health.stats?.documents_processed || 0
        });
      } catch (err) {
        console.log('Stats load failed:', err);
      }
    };
    loadStats();
  }, [apiCall]);

  const handleQuerySubmit = async (queryRequest) => {
    try {
      const result = await apiCall('/api/query', {
        method: 'POST',
        body: JSON.stringify(queryRequest),
      });
      
      setQueryResults(result);
      setRefreshTrigger(prev => prev + 1);
      setStats(prev => ({ ...prev, queries: prev.queries + 1 }));
    } catch (err) {
      console.error('Query failed:', err);
      setQueryResults({
        success: false,
        query: queryRequest.query,
        error: err.message,
        processing_time: '0ms',
        confidence: '0%',
        query_type: 'error',
        cache_status: 'miss'
      });
    }
  };

  const handleDocumentsUpdate = () => {
    setRefreshTrigger(prev => prev + 1);
    setStats(prev => ({ ...prev, documents: prev.documents + 1 }));
  };

  return (
    <div className="min-h-screen" style={{background: darkMode ? '#1a1a1a' : 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)'}}>
      {/* Animated Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute animate-float" style={{top: '40px', left: '40px', width: '300px', height: '300px', background: '#a855f7', borderRadius: '50%', mixBlendMode: 'multiply', filter: 'blur(40px)', opacity: 0.2}}></div>
        <div className="absolute animate-float" style={{top: '120px', right: '40px', width: '300px', height: '300px', background: '#3b82f6', borderRadius: '50%', mixBlendMode: 'multiply', filter: 'blur(40px)', opacity: 0.2, animationDelay: '1s'}}></div>
        <div className="absolute animate-float" style={{bottom: '-32px', left: '80px', width: '300px', height: '300px', background: '#ec4899', borderRadius: '50%', mixBlendMode: 'multiply', filter: 'blur(40px)', opacity: 0.2, animationDelay: '2s'}}></div>
      </div>

      {/* Stunning Header */}
      <header className="relative z-10 glass" style={{borderBottom: '1px solid rgba(255,255,255,0.2)'}}>
        <div className="container">
          <div className="flex justify-between items-center py-6">
            <div className="animate-slideIn">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Brain className="h-12 w-12 text-purple-600 animate-glow" />
                  <Sparkles className="absolute -top-1 -right-1 h-6 w-6 text-yellow-500 animate-pulse" />
                </div>
                <div>
                  <h1 className="text-4xl font-bold gradient-text">QueryLink</h1>
                  <p className="text-purple-600 font-medium">AI-Powered Query Engine</p>
                </div>
              </div>
            </div>

            {/* Stats Bar */}
            <div className="flex items-center space-x-4 animate-fadeIn" style={{display: window.innerWidth > 768 ? 'flex' : 'none'}}>
              <div className="flex items-center space-x-2 rounded-full px-4 py-2" style={{background: 'rgba(255,255,255,0.2)'}}>
                <Zap size={16} color="#fbbf24" />
                <span className="font-semibold">{stats.queries}</span>
                <span className="text-sm opacity-75">Queries</span>
              </div>
              <div className="flex items-center space-x-2 rounded-full px-4 py-2" style={{background: 'rgba(255,255,255,0.2)'}}>
                <Database size={16} color="#3b82f6" />
                <span className="font-semibold">{stats.schemas}</span>
                <span className="text-sm opacity-75">Schemas</span>
              </div>
              <div className="flex items-center space-x-2 rounded-full px-4 py-2" style={{background: 'rgba(255,255,255,0.2)'}}>
                <FileText size={16} color="#10b981" />
                <span className="font-semibold">{stats.documents}</span>
                <span className="text-sm opacity-75">Docs</span>
              </div>
            </div>

            {/* Theme Toggle & Status */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => setDarkMode(!darkMode)}
                className="p-2 rounded-full bg-white/20 hover:bg-white/30 transition-all duration-200 hover-scale"
              >
                {darkMode ? '🌞' : '🌙'}
              </button>
              {currentSchema ? (
                <div className="flex items-center space-x-2 text-green-600 bg-green-100/50 rounded-full px-4 py-2">
                  <CheckCircle className="h-4 w-4" />
                  <span className="font-medium">Connected</span>
                </div>
              ) : (
                <div className="flex items-center space-x-2 text-amber-600 bg-amber-100/50 rounded-full px-4 py-2">
                  <AlertCircle className="h-4 w-4" />
                  <span className="font-medium">Disconnected</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Section */}
        <div className="text-center mb-12 animate-fadeIn">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            Transform Natural Language into Powerful Queries
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Connect your database, upload documents, and ask questions in plain English. 
            Our AI engine will handle the rest with lightning-fast results.
          </p>
        </div>

        {/* Connection & Upload Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
          <div className="animate-slideIn hover-lift">
            <DatabaseConnector onSchemaUpdate={setCurrentSchema} darkMode={darkMode} />
          </div>
          <div className="animate-slideIn hover-lift" style={{animationDelay: '0.2s'}}>
            <DocumentUploader onDocumentsUpdate={handleDocumentsUpdate} darkMode={darkMode} />
          </div>
        </div>

        {/* Query Interface & Results */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 mb-12">
          <div className="xl:col-span-1 animate-fadeIn hover-lift">
            <QueryPanel onQuerySubmit={handleQuerySubmit} darkMode={darkMode} />
          </div>
          <div className="xl:col-span-2 animate-fadeIn hover-lift" style={{animationDelay: '0.1s'}}>
            <ResultsView results={queryResults} darkMode={darkMode} />
          </div>
        </div>

        {/* Metrics Dashboard */}
        <div className="animate-fadeIn hover-lift" style={{animationDelay: '0.3s'}}>
          <MetricsDashboard key={refreshTrigger} darkMode={darkMode} />
        </div>
      </main>

      {/* Stunning Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="glass rounded-2xl p-8 flex items-center space-x-4 animate-fadeIn">
            <div className="relative">
              <Cpu className="h-8 w-8 text-purple-600 animate-spin" />
              <div className="absolute inset-0 h-8 w-8 border-2 border-purple-600 border-t-transparent rounded-full animate-spin" style={{animationDirection: 'reverse'}}></div>
            </div>
            <div>
              <div className="text-lg font-semibold text-gray-800">Processing Query</div>
              <div className="text-sm text-gray-600">AI is analyzing your request...</div>
            </div>
          </div>
        </div>
      )}

      {/* Beautiful Error Toast */}
      {error && (
        <div className="fixed bottom-6 right-6 bg-red-500 text-white rounded-xl p-4 shadow-2xl z-50 animate-slideIn">
          <div className="flex items-center space-x-3">
            <XCircle className="h-6 w-6" />
            <div>
              <div className="font-semibold">Error Occurred</div>
              <div className="text-sm opacity-90">{error}</div>
            </div>
          </div>
        </div>
      )}

      {/* Success Animation for Results */}
      {queryResults?.success && (
        <div className="fixed top-6 right-6 bg-green-500 text-white rounded-xl p-4 shadow-2xl z-50 animate-slideIn">
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-6 w-6" />
            <div>
              <div className="font-semibold">Query Successful!</div>
              <div className="text-sm opacity-90">{queryResults.processing_time}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QueryLinkApp;