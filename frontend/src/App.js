import React, { useState, useEffect, useRef } from 'react';
import './index.css';
import DocumentUpload from './pages/DocumentUpload-simple';

// Import page components (fallback to simple versions)
const Dashboard = ({ stats, setCurrentPage }) => (
  <div className="page-container">
    <div className="feature-card dashboard-card">
      <div className="card-header">
        <div className="card-icon-container">
          <span className="card-icon">📊</span>
        </div>
        <div className="card-title-section">
          <h3 className="card-title">Welcome to QueryLink</h3>
          <p className="card-description">AI-powered natural language query engine for your data</p>
        </div>
      </div>
      <div className="card-content">
        <div className="dashboard-stats">
          <div className="stat-card large">
            <div className="stat-icon">⚡</div>
            <div className="stat-info">
              <div className="stat-value">{stats.queries}</div>
              <div className="stat-label">Queries Processed</div>
            </div>
          </div>
          <div className="stat-card large">
            <div className="stat-icon">🗄️</div>
            <div className="stat-info">
              <div className="stat-value">{stats.schemas}</div>
              <div className="stat-label">Schemas Discovered</div>
            </div>
          </div>
          <div className="stat-card large">
            <div className="stat-icon">📄</div>
            <div className="stat-info">
              <div className="stat-value">{stats.documents}</div>
              <div className="stat-label">Documents Processed</div>
            </div>
          </div>
        </div>
        <div className="quick-actions">
          <button onClick={() => setCurrentPage('database')} className="action-button primary-button">
            <span className="button-icon">🗄️</span>Connect Database
          </button>
          <button onClick={() => setCurrentPage('documents')} className="action-button secondary-button">
            <span className="button-icon">📄</span>Upload Documents
          </button>
          <button onClick={() => setCurrentPage('query')} className="action-button accent-button">
            <span className="button-icon">🧠</span>Start Querying
          </button>
        </div>
      </div>
    </div>
  </div>
);

const DatabaseConnection = ({ loading, setLoading, isConnected, setIsConnected, setStats }) => {
  const [connectionString, setConnectionString] = useState('sqlite:///demo.db');
  
  const handleConnect = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/ingest/database', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connection_string: connectionString, test_only: false })
      });
      const result = await response.json();
      if (result.success) {
        setIsConnected(true);
        setStats(prev => ({ ...prev, schemas: prev.schemas + 1 }));
      }
    } catch (err) {
      console.error('Connection failed:', err);
    }
    setLoading(false);
  };

  return (
    <div className="page-container">
      <div className="feature-card database-card">
        <div className="card-header">
          <div className="card-icon-container">
            <span className="card-icon">🗄️</span>
            <div className={`connection-indicator ${isConnected ? 'connected' : 'disconnected'}`}></div>
          </div>
          <div className="card-title-section">
            <h3 className="card-title">Database Connection</h3>
            <p className="card-description">Connect to your data source securely</p>
          </div>
        </div>
        
        <div className="card-content">
          <div className="input-group">
            <label className="input-label">Database Connection String</label>
            <input
              type="text"
              value={connectionString}
              onChange={(e) => setConnectionString(e.target.value)}
              placeholder="Enter database connection string (e.g., sqlite:///demo.db)"
              className="input-field"
              disabled={loading}
            />
          </div>
          <button
            onClick={handleConnect}
            disabled={loading || !connectionString.trim()}
            className={`action-button primary-button ${loading ? 'loading' : ''}`}
          >
            <span className="button-icon">🗄️</span>
            <span className="button-text">
              {loading ? 'Connecting...' : 'Connect Database'}
            </span>
            {loading && <div className="spinner"></div>}
          </button>
          
          {isConnected && (
            <div className="status-badge success-badge">
              <span className="badge-icon">✅</span>
              <span className="badge-text">Connected Successfully</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const QueryInterface = ({ loading, setLoading, queryResults, setQueryResults, setStats, resultsRef }) => {
  const [query, setQuery] = useState('');

  const handleQuerySubmit = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), include_documents: true })
      });
      const result = await response.json();
      setQueryResults(result);
      setStats(prev => ({ ...prev, queries: prev.queries + 1 }));
    } catch (err) {
      console.error('Query failed:', err);
      setQueryResults({
        success: false,
        query: query.trim(),
        error: err.message,
        processing_time: '0ms'
      });
    }
    setLoading(false);
  };

  const sampleQueries = [
    "How many employees are there?",
    "Show Python developers earning over 70000", 
    "Find employees with JavaScript skills",
    "List employees hired this year",
    "Performance reviews for engineers"
  ];

  return (
    <div className="page-container">
      {/* Query Interface */}
      <div className="feature-card query-card">
        <div className="card-header">
          <div className="card-icon-container">
            <span className="card-icon ai-icon">🧠</span>
            <span className="ai-indicator">📈</span>
          </div>
          <div className="card-title-section">
            <h3 className="card-title">AI Query Interface</h3>
            <p className="card-description">Ask questions in natural language</p>
          </div>
        </div>

        <form onSubmit={handleQuerySubmit} className="card-content">
          <div className="input-group">
            <label className="input-label">Your Query</label>
            <textarea
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything about your data... 
For example: 'How many employees work in engineering?' or 'Show me top performers from last quarter'"
              className="textarea-field"
              disabled={loading}
              rows={4}
            />
          </div>
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className={`action-button primary-button ${loading ? 'loading' : ''}`}
          >
            <span className="button-icon">🔍</span>
            <span className="button-text">
              {loading ? 'Processing...' : 'Submit Query'}
            </span>
            {loading && <div className="spinner"></div>}
          </button>

          {/* Sample Queries */}
          <div className="sample-queries">
            <h4 className="samples-title">Sample Queries:</h4>
            <div className="samples-list">
              {sampleQueries.map((sample, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => setQuery(sample)}
                  className="sample-button"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>

      {/* Results Section */}
      <div ref={resultsRef} className="feature-card results-card">
        <div className="card-header">
          <span className="card-icon">📊</span>
          <div className="card-title-section">
            <h3 className="card-title">Query Results</h3>
            <p className="card-description">Real-time AI analysis results</p>
          </div>
        </div>

        <div className="card-content">
          {!queryResults ? (
            <div className="empty-state">
              <div className="empty-icon">🧠</div>
              <h3 className="empty-title">Ready for Your Query</h3>
              <p className="empty-description">
                Submit a query above and our AI will convert your natural language into optimized SQL queries and provide instant results.
              </p>
            </div>
          ) : (
            <div className="results-content">
              {/* Query Info */}
              <div className="query-info">
                <div className="query-header">
                  <span className={`status-badge ${queryResults.success ? 'success-badge' : 'error-badge'}`}>
                    <span className="badge-icon">{queryResults.success ? '✅' : '❌'}</span>
                    <span className="badge-text">{queryResults.success ? 'Success' : 'Error'}</span>
                  </span>
                  <div className="query-meta">
                    <span className="meta-item">{queryResults.processing_time}</span>
                    {queryResults.confidence && (
                      <span className="meta-item">Confidence: {queryResults.confidence}</span>
                    )}
                  </div>
                </div>
                <p className="query-text"><strong>Query:</strong> {queryResults.query}</p>
                {queryResults.sql && (
                  <p className="sql-text"><strong>Generated SQL:</strong> <code>{queryResults.sql}</code></p>
                )}
                {queryResults.error && (
                  <p className="error-text"><strong>Error:</strong> {queryResults.error}</p>
                )}
              </div>

              {/* Database Results */}
              {queryResults.success && queryResults.database_results && queryResults.database_results.length > 0 && (
                <div className="database-results">
                  <h4 className="results-title">
                    Database Results ({queryResults.database_results.length} records)
                  </h4>
                  <div className="table-container">
                    <table className="results-table">
                      <thead>
                        <tr>
                          {Object.keys(queryResults.database_results[0]).map((key) => (
                            <th key={key}>{key}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {queryResults.database_results.slice(0, 10).map((row, index) => (
                          <tr key={index}>
                            {Object.values(row).map((value, cellIndex) => (
                              <td key={cellIndex}>{String(value)}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {queryResults.database_results.length > 10 && (
                    <p className="results-note">
                      Showing first 10 results of {queryResults.database_results.length} total records.
                    </p>
                  )}
                </div>
              )}

              {/* Document Results */}
              {queryResults.success && queryResults.document_results && queryResults.document_results.length > 0 && (
                <div className="document-results">
                  <h4 className="results-title">
                    Related Documents ({queryResults.document_results.length} matches)
                  </h4>
                  <div className="documents-list">
                    {queryResults.document_results.map((doc, index) => (
                      <div key={index} className="document-item">
                        <div className="document-header">
                          <span className="document-filename">{doc.filename}</span>
                          <span className="match-score">{doc.score}% match</span>
                        </div>
                        <p className="document-preview">{doc.preview}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const Analytics = ({ stats }) => (
  <div className="page-container">
    <div className="feature-card analytics-card">
      <div className="card-header">
        <div className="card-icon-container">
          <span className="card-icon">📈</span>
        </div>
        <div className="card-title-section">
          <h3 className="card-title">Analytics Dashboard</h3>
          <p className="card-description">System performance and usage analytics</p>
        </div>
      </div>
      <div className="card-content">
        <div className="analytics-grid">
          <div className="analytic-card">
            <div className="analytic-header">
              <span className="analytic-icon">⚡</span>
              <h4 className="analytic-title">Query Performance</h4>
            </div>
            <div className="analytic-value">{stats.queries}</div>
            <div className="analytic-label">Total Queries Processed</div>
          </div>
          
          <div className="analytic-card">
            <div className="analytic-header">
              <span className="analytic-icon">🗄️</span>
              <h4 className="analytic-title">Data Sources</h4>
            </div>
            <div className="analytic-value">{stats.schemas}</div>
            <div className="analytic-label">Connected Schemas</div>
          </div>
          
          <div className="analytic-card">
            <div className="analytic-header">
              <span className="analytic-icon">📄</span>
              <h4 className="analytic-title">Document Processing</h4>
            </div>
            <div className="analytic-value">{stats.documents}</div>
            <div className="analytic-label">Documents Analyzed</div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

function App() {
  // Navigation items (defined early to avoid undefined errors)
  const navigationItems = [
    { id: 'dashboard', name: 'Dashboard', icon: '📊' },
    { id: 'database', name: 'Database', icon: '🗄️' },
    { id: 'documents', name: 'Documents', icon: '📄' },
    { id: 'query', name: 'AI Query', icon: '🧠' },
    { id: 'analytics', name: 'Analytics', icon: '📈' }
  ];

  const [currentPage, setCurrentPage] = useState('dashboard');
  const [queryResults, setQueryResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ queries: 0, schemas: 0, documents: 0 });
  const [isConnected, setIsConnected] = useState(false);
  const [showScrollIndicator, setShowScrollIndicator] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const resultsRef = useRef(null);

  // Load system stats
  useEffect(() => {
    const loadStats = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/health');
        if (response.ok) {
          const health = await response.json();
          setStats({
            queries: health.stats?.total_queries || 0,
            schemas: health.stats?.schemas_discovered || 0,
            documents: health.stats?.documents_processed || 0
          });
        }
      } catch (err) {
        console.log('Stats load failed:', err);
      }
    };

    // Load ingestion status
    const loadIngestionStatus = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/ingest/status');
        if (response.ok) {
          const status = await response.json();
          setIsConnected(status.database?.connected || false);
          if (status.documents?.processed_count) {
            setStats(prev => ({ 
              ...prev, 
              documents: status.documents.processed_count 
            }));
          }
        }
      } catch (err) {
        console.log('Ingestion status load failed:', err);
      }
    };

    loadStats();
    loadIngestionStatus();
    const interval = setInterval(() => {
      loadStats();
      loadIngestionStatus();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  // Show scroll indicator when results appear
  useEffect(() => {
    if (queryResults && !loading) {
      setShowScrollIndicator(true);
      const timer = setTimeout(() => {
        setShowScrollIndicator(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [queryResults, loading]);

  // Scroll to results function
  const scrollToResults = () => {
    resultsRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start'
    });
    setShowScrollIndicator(false);
  };



  // Render current page component
  const renderCurrentPage = () => {
    const commonProps = {
      loading,
      setLoading,
      stats,
      setStats,
      isConnected,
      setIsConnected,
      queryResults,
      setQueryResults,
      uploadedFiles,
      setUploadedFiles,
      resultsRef
    };

    switch (currentPage) {
      case 'dashboard':
        return <Dashboard {...commonProps} setCurrentPage={setCurrentPage} />;
      case 'database':
        return <DatabaseConnection {...commonProps} />;
      case 'documents':
        return <DocumentUpload {...commonProps} />;
      case 'query':
        return <QueryInterface {...commonProps} />;
      case 'analytics':
        return <Analytics {...commonProps} />;
      default:
        return <Dashboard {...commonProps} setCurrentPage={setCurrentPage} />;
    }
  };

  return (
    <div className="app-container">
      {/* Header with Navigation */}
      <header className="app-header">
        <div className="container">
          <div className="header-content">
            <div className="logo-section">
              <div className="logo-icon">QL</div>
              <div className="logo-text">
                <h1 className="app-title">QueryLink</h1>
                <p className="app-subtitle">AI-Powered Query Engine</p>
              </div>
            </div>

            {/* Navigation */}
            <nav className="main-navigation">
              {navigationItems?.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setCurrentPage(item.id)}
                  className={`nav-item ${currentPage === item.id ? 'active' : ''}`}
                >
                  <span className="nav-icon">{item.icon}</span>
                  <span className="nav-label">{item.name}</span>
                </button>
              )) || []}
            </nav>

            {/* Stats Dashboard */}
            <div className="stats-dashboard">
              <div className="stat-item">
                <span className="stat-icon">⚡</span>
                <span className="stat-value">{stats.queries}</span>
                <span className="stat-label">Queries</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">🗄️</span>
                <span className="stat-value">{stats.schemas}</span>
                <span className="stat-label">Schemas</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">📄</span>
                <span className="stat-value">{stats.documents}</span>
                <span className="stat-label">Docs</span>
              </div>
            </div>

            {/* Connection Status */}
            <div className="connection-status">
              <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
                <span className="status-dot"></span>
                <span className="status-text">
                  {isConnected ? 'Connected' : 'Disconnected'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {/* Page Title */}
          <div className="page-header">
            <h2 className="page-title">
              <span className="page-icon">
                {navigationItems?.find(item => item.id === currentPage)?.icon || '📊'}
              </span>
              {navigationItems?.find(item => item.id === currentPage)?.name || 'Dashboard'}
            </h2>
            {currentPage === 'query' && queryResults && (
              <div className="page-actions">
                <button 
                  onClick={scrollToResults}
                  className="action-button secondary-button"
                >
                  <span className="button-icon">👁️</span>
                  View Results
                </button>
              </div>
            )}
          </div>

          {/* Dynamic Page Content */}
          <div className="page-content">
            {renderCurrentPage()}
          </div>
        </div>
      </main>

      {/* Scroll Down Indicator */}
      {showScrollIndicator && queryResults && !loading && currentPage === 'query' && (
        <div className="scroll-indicator" onClick={scrollToResults}>
          <div className="scroll-indicator-content">
            <span className="scroll-text">View Results</span>
            <div className="scroll-arrow">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M7 10L12 15L17 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-modal">
            <div className="loading-icon">💻</div>
            <div className="loading-content">
              <h3 className="loading-title">Processing...</h3>
              <p className="loading-description">
                {currentPage === 'query' && 'AI is analyzing your request...'}
                {currentPage === 'documents' && 'Processing uploaded documents...'}
                {currentPage === 'database' && 'Connecting to database...'}
                {!['query', 'documents', 'database'].includes(currentPage) && 'Loading...'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {queryResults?.success && currentPage === 'query' && (
        <div className="toast success-toast">
          <div className="toast-content">
            <span className="toast-icon">✅</span>
            <div className="toast-text">
              <div className="toast-title">Query Successful!</div>
              <div className="toast-subtitle">{queryResults.processing_time}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;