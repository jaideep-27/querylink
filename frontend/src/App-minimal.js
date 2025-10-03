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
    const interval = setInterval(loadStats, 30000); // Every 30 seconds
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
    "Show Python developers with salary > 70000",
    "Find employees with JavaScript skills",
    "List employees hired in the last year",
    "Show performance reviews for senior engineers"
  ];

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="container">
          <div className="header-content">
            <a href="/" className="logo">
              <div className="logo-icon">🧠</div>
              QueryLink
            </a>
            
            <div className="status-bar">
              <div className="status-indicator">
                <div className={`status-dot ${isConnected ? 'connected' : ''}`}></div>
                Database {isConnected ? 'Connected' : 'Disconnected'}
              </div>
              
              <div className="stat-item">
                Queries: <span className="stat-value">{stats.queries}</span>
              </div>
              
              <div className="stat-item">
                Schemas: <span className="stat-value">{stats.schemas}</span>
              </div>
              
              <div className="stat-item">
                Documents: <span className="stat-value">{stats.documents}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="main">
        <div className="container">
          {/* Hero Section */}
          <section className="hero">
            <h1 className="hero-title">
              Natural Language Database Queries
            </h1>
            <p className="hero-description">
              Transform your questions into SQL queries using artificial intelligence. 
              Connect your database and start asking questions in plain English.
            </p>
            <div className="hero-note">
              <strong>Getting Started:</strong> Connect your database first, then use natural language 
              to query your data. The AI will automatically generate and execute the appropriate SQL.
            </div>
          </section>

          {/* Quick Start Instructions */}
          <section className="instructions">
            <h3 className="instructions-title">
              <span>📋</span>
              Quick Start Guide
            </h3>
            <ol className="instructions-list">
              <li className="instructions-step">
                Connect your database using the connection string (SQLite demo is pre-loaded)
              </li>
              <li className="instructions-step">
                Type your question in natural language, like "How many users are active?"
              </li>
              <li className="instructions-step">
                Review the generated SQL and results, or try one of the sample queries below
              </li>
              <li className="instructions-step">
                Upload documents to enable hybrid search across both database and document content
              </li>
            </ol>
          </section>

          {/* Main Grid */}
          <div className="grid">
            {/* Database Connection */}
            <div className="card">
              <header className="card-header">
                <h2 className="card-title">
                  <div className="card-icon">🗄</div>
                  Database Connection
                </h2>
                <p className="card-description">
                  Connect to your data source to enable AI-powered queries
                </p>
              </header>
              
              <div className="card-content">
                <div className="card-note">
                  <span className="card-note-icon">💡</span>
                  <strong>Demo Ready:</strong> SQLite database with employee data is pre-configured. 
                  You can also connect to PostgreSQL, MySQL, or other databases.
                </div>
                
                <form onSubmit={(e) => { e.preventDefault(); handleConnect(); }}>
                  <div className="form-group">
                    <label htmlFor="connection" className="form-label">
                      Connection String
                    </label>
                    <input
                      id="connection"
                      type="text"
                      value={connectionString}
                      onChange={(e) => setConnectionString(e.target.value)}
                      placeholder="sqlite:///demo.db"
                      className="form-input"
                      disabled={loading}
                    />
                    <div className="form-help">
                      Format: sqlite:///path/to/db.sqlite or postgresql://user:pass@host:port/db
                    </div>
                  </div>
                  
                  <button
                    type="submit"
                    disabled={loading || !connectionString.trim()}
                    className={`btn btn-primary btn-full ${loading ? 'btn-loading' : ''}`}
                  >
                    {!loading && '🔌'} Connect Database
                  </button>
                </form>
                
                {isConnected && (
                  <div className="badge badge-success" style={{ marginTop: '1rem' }}>
                    ✓ Connected Successfully
                  </div>
                )}
              </div>
            </div>

            {/* Query Interface */}
            <div className="card">
              <header className="card-header">
                <h2 className="card-title">
                  <div className="card-icon">🤖</div>
                  AI Query Interface
                </h2>
                <p className="card-description">
                  Ask questions in natural language and get instant SQL results
                </p>
              </header>

              <div className="card-content">
                <div className="card-note">
                  <span className="card-note-icon">🎯</span>
                  <strong>Best Results:</strong> Be specific with your questions. 
                  Use table/column names when known for more accurate queries.
                </div>

                <form onSubmit={handleQuerySubmit}>
                  <div className="form-group">
                    <label htmlFor="query" className="form-label">
                      Natural Language Query
                    </label>
                    <textarea
                      id="query"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Ask anything about your data..."
                      className="form-input form-textarea"
                      disabled={loading}
                      rows={3}
                    />
                    <div className="form-help">
                      Example: "Show me all employees hired in 2023 with salaries over $80,000"
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !query.trim()}
                    className={`btn btn-primary btn-full ${loading ? 'btn-loading' : ''}`}
                  >
                    {!loading && '🔍'} Submit Query
                  </button>
                </form>

                {/* Sample Queries */}
                <div className="samples">
                  <h4 className="samples-title">Try these sample queries:</h4>
                  {sampleQueries.map((sample, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setQuery(sample)}
                      className="sample-btn"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Results Section */}
          <section className="results">
            <header className="results-header">
              <h2 className="results-title">Query Results</h2>
              <p className="results-subtitle">
                AI-generated SQL queries and database results appear here
              </p>
            </header>

            <div className="results-content">
              {!queryResults ? (
                <div className="empty-state">
                  <div className="empty-icon">📊</div>
                  <h3 className="empty-title">Ready for Your First Query</h3>
                  <p className="empty-description">
                    Connect your database and submit a natural language query to see 
                    AI-generated SQL and results displayed here with full transparency.
                  </p>
                </div>
              ) : (
                <div>
                  {/* Query Information */}
                  <div className="query-info">
                    <div className="query-header">
                      <div className={`badge ${queryResults.success ? 'badge-success' : 'badge-error'}`}>
                        {queryResults.success ? '✓ Success' : '✗ Error'}
                      </div>
                      <div className="query-meta">
                        <span>Processed in {queryResults.processing_time}</span>
                        {queryResults.confidence && (
                          <span>Confidence: {queryResults.confidence}</span>
                        )}
                      </div>
                    </div>
                    
                    <div className="query-text">
                      <strong>Question:</strong> {queryResults.query}
                    </div>
                    
                    {queryResults.sql && (
                      <div className="query-sql">
                        <strong>Generated SQL:</strong><br />
                        {queryResults.sql}
                      </div>
                    )}
                    
                    {queryResults.error && (
                      <div className="query-error">
                        <strong>Error:</strong> {queryResults.error}
                      </div>
                    )}
                  </div>

                  {/* Database Results */}
                  {queryResults.success && queryResults.database_results && queryResults.database_results.length > 0 && (
                    <div>
                      <h4 className="results-title" style={{ fontSize: '14px', marginBottom: '1rem' }}>
                        Database Results ({queryResults.database_results.length} rows)
                      </h4>
                      <div className="table-container">
                        <table className="table">
                          <thead>
                            <tr>
                              {Object.keys(queryResults.database_results[0]).map((key) => (
                                <th key={key}>{key}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {queryResults.database_results.slice(0, 50).map((row, index) => (
                              <tr key={index}>
                                {Object.values(row).map((value, cellIndex) => (
                                  <td key={cellIndex}>
                                    {value !== null && value !== undefined ? String(value) : '—'}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      {queryResults.database_results.length > 50 && (
                        <div className="form-help" style={{ marginTop: '0.75rem' }}>
                          Showing first 50 of {queryResults.database_results.length} results
                        </div>
                      )}
                    </div>
                  )}

                  {/* Document Results */}
                  {queryResults.success && queryResults.document_results && queryResults.document_results.length > 0 && (
                    <div className="documents">
                      <h4 className="results-title" style={{ fontSize: '14px', marginBottom: '1rem' }}>
                        Related Documents ({queryResults.document_results.length})
                      </h4>
                      {queryResults.document_results.map((doc, index) => (
                        <div key={index} className="document-item">
                          <div className="document-header">
                            <span className="document-name">{doc.filename}</span>
                            <span className="document-score">{doc.score}% relevance</span>
                          </div>
                          <p className="document-preview">{doc.preview}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

export default App;