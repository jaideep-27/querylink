import React, { useState, useEffect } from 'react';

const DocumentUpload = ({ loading, setLoading, stats, setStats, uploadedFiles, setUploadedFiles }) => {
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [processedDocs, setProcessedDocs] = useState([]);

  // Load processed documents
  useEffect(() => {
    const loadDocuments = async () => {
      try {
        const response = await fetch('http://localhost:8000/api/ingest/documents');
        if (response.ok) {
          const docs = await response.json();
          setProcessedDocs(docs.documents || []);
        }
      } catch (err) {
        console.log('Failed to load documents:', err);
      }
    };
    
    loadDocuments();
  }, []);

  // Handle file upload
  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;

    setLoading(true);
    setUploadProgress(0);
    
    try {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append('files', file);
      });

      const response = await fetch('http://localhost:8000/api/ingest/documents', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (result.success) {
        const uploadedFiles = result.uploaded_files || [];
        setUploadedFiles(prev => [...(prev || []), ...uploadedFiles]);
        setStats(prev => ({ ...prev, documents: prev.documents + uploadedFiles.length }));
        setUploadProgress(100);
        
        // Refresh processed documents
        setTimeout(async () => {
          try {
            const docsResponse = await fetch('http://localhost:8000/api/ingest/documents');
            if (docsResponse.ok) {
              const docs = await docsResponse.json();
              setProcessedDocs(docs.documents || []);
            }
          } catch (err) {
            console.log('Failed to refresh documents');
          }
        }, 2000);
      }
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setLoading(false);
      setTimeout(() => setUploadProgress(null), 3000);
    }
  };

  // Handle drag events
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      handleFileUpload(e.target.files);
    }
  };

  return (
    <div className="page-container">
      {/* Upload Section */}
      <div className="feature-card upload-card">
        <div className="card-header">
          <div className="card-icon-container">
            <span className="card-icon">📄</span>
          </div>
          <div className="card-title-section">
            <h3 className="card-title">Document Upload</h3>
            <p className="card-description">Upload documents for AI-powered analysis and querying</p>
          </div>
        </div>

        <div className="card-content">
          {/* Drop Zone */}
          <div 
            className={`upload-dropzone ${dragActive ? 'drag-active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <div className="dropzone-content">
              <div className="dropzone-icon">📁</div>
              <h4 className="dropzone-title">
                {dragActive ? 'Drop files here' : 'Drag & drop files here'}
              </h4>
              <p className="dropzone-description">
                Supports PDF, DOCX, TXT, CSV files up to 10MB each
              </p>
              <div className="dropzone-divider">
                <span>or</span>
              </div>
              <label className="file-input-label">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt,.csv"
                  onChange={handleFileInput}
                  className="file-input"
                  disabled={loading}
                />
                <span className="file-input-button">
                  <span className="button-icon">🔍</span>
                  Browse Files
                </span>
              </label>
            </div>
          </div>

          {/* Upload Progress */}
          {uploadProgress !== null && (
            <div className="upload-progress">
              <div className="progress-header">
                <span className="progress-label">Uploading documents...</span>
                <span className="progress-percentage">{uploadProgress}%</span>
              </div>
              <div className="progress-bar">
                <div 
                  className="progress-fill" 
                  style={{ width: `${uploadProgress}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Recently Uploaded Files */}
          {uploadedFiles && uploadedFiles.length > 0 && (
            <div className="uploaded-files">
              <h4 className="uploaded-title">Recently Uploaded</h4>
              <div className="files-list">
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="file-item">
                    <span className="file-icon">📄</span>
                    <span className="file-name">{file}</span>
                    <span className="file-status success">✅</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Processed Documents */}
      <div className="feature-card documents-list-card">
        <div className="card-header">
          <div className="card-icon-container">
            <span className="card-icon">📚</span>
          </div>
          <div className="card-title-section">
            <h3 className="card-title">Processed Documents</h3>
            <p className="card-description">
              Documents ready for AI querying ({processedDocs?.length || 0} total)
            </p>
          </div>
        </div>

        <div className="card-content">
          {!processedDocs || processedDocs.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <h3 className="empty-title">No Documents Yet</h3>
              <p className="empty-description">
                Upload some documents above to get started with AI-powered document analysis.
              </p>
            </div>
          ) : (
            <div className="documents-grid">
              {processedDocs?.map((doc, index) => (
                <div key={index} className="document-card">
                  <div className="document-header">
                    <span className="document-icon">
                      {doc.type === 'pdf' ? '📕' : 
                       doc.type === 'docx' ? '📘' : 
                       doc.type === 'csv' ? '📊' : '📄'}
                    </span>
                    <div className="document-info">
                      <h5 className="document-name">{doc.filename}</h5>
                      <p className="document-meta">
                        {doc.chunks} chunks • {doc.size} • {doc.processed_date}
                      </p>
                    </div>
                  </div>
                  
                  <div className="document-actions">
                    <button className="document-action">
                      <span className="action-icon">👁️</span>
                      Preview
                    </button>
                    <button className="document-action">
                      <span className="action-icon">🔍</span>
                      Search
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Upload Statistics */}
      <div className="feature-card stats-card">
        <div className="card-header">
          <div className="card-icon-container">
            <span className="card-icon">📈</span>
          </div>
          <div className="card-title-section">
            <h3 className="card-title">Upload Statistics</h3>
            <p className="card-description">Document processing insights</p>
          </div>
        </div>

        <div className="card-content">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon">📄</div>
              <div className="stat-info">
                <div className="stat-value">{processedDocs?.length || 0}</div>
                <div className="stat-label">Total Documents</div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">🔍</div>
              <div className="stat-info">
                <div className="stat-value">
                  {processedDocs?.reduce((sum, doc) => sum + (doc.chunks || 0), 0) || 0}
                </div>
                <div className="stat-label">Text Chunks</div>
              </div>
            </div>
            
            <div className="stat-card">
              <div className="stat-icon">⚡</div>
              <div className="stat-info">
                <div className="stat-value">{uploadedFiles?.length || 0}</div>
                <div className="stat-label">Recent Uploads</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentUpload;