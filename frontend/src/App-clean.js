import React, { useState, useEffect } from 'react';
import './index.css';

function App() {
  const [queryResults, setQueryResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ queries: 0, schemas: 0, documents: 0 });
  const [query, setQuery] = useState('');
  const [connectionString, setConnectionString] = useState('sqlite:///demo.db');
  const [isConnected, setIsConnected] = useState(false);

  // Load system stats
  useEffect(() => {
    const loadStats = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/health');
        const health = await response.json();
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
    const interval = setInterval(loadStats, 10000);
    return () => clearInterval(interval);
  }, []);

  // Connect to database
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

  // Submit query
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
    <div className="app-container">
      {/* Header */}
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
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-content">
        <div className="container">
          {/* Hero Section */}
          <section className="hero-section">
            <h2 className="hero-title">
              Transform Natural Language into Powerful Queries
            </h2>
            <p className="hero-description">
              Connect your database, upload documents, and ask questions in plain English. 
              Our AI engine handles the rest with lightning-fast results.
            </p>
          </section>

          {/* Main Cards Grid */}
          <div className="cards-grid">
            {/* Database Connection Card */}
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

            {/* Query Interface Card */}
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
          </div>

          {/* Results Section */}
          <section className="results-section">
            <div className="results-card">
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
                      Connect your database above and ask any question about your data. 
                      Our AI will convert your natural language into optimized SQL queries and provide instant results.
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
          </section>
        </div>
      </main>

      {/* Loading Overlay */}
      {loading && (
        <div className="loading-overlay">
          <div className="loading-modal">
            <div className="loading-icon">💻</div>
            <div className="loading-content">
              <h3 className="loading-title">Processing Query</h3>
              <p className="loading-description">AI is analyzing your request...</p>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {queryResults?.success && (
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