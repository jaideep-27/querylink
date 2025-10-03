import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { 
  Upload, 
  FileText, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  Loader,
  Eye,
  Download
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '../services/api';

const DocumentUpload = () => {
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const queryClient = useQueryClient();

  // Get documents list and processing status
  const { data: documents, refetch: refetchDocuments } = useQuery(
    'documents',
    apiService.listDocuments,
    {
      refetchInterval: 5000,
    }
  );

  const { data: ingestionStatus } = useQuery(
    'ingestionStatus',
    apiService.getIngestionStatus,
    {
      refetchInterval: 3000,
    }
  );

  // Upload mutation
  const uploadMutation = useMutation(
    (files) => apiService.uploadDocuments(files),
    {
      onSuccess: (data) => {
        toast.success(`Uploaded ${data.uploaded_files.length} files successfully!`);
        setUploadedFiles([]);
        refetchDocuments();
        queryClient.invalidateQueries('ingestionStatus');
      },
      onError: (error) => {
        toast.error(`Upload failed: ${error.message}`);
      },
    }
  );

  // Clear documents mutation
  const clearMutation = useMutation(
    () => apiService.clearDocuments(),
    {
      onSuccess: () => {
        toast.success('All documents cleared successfully');
        refetchDocuments();
        queryClient.invalidateQueries('ingestionStatus');
      },
      onError: (error) => {
        toast.error(`Failed to clear documents: ${error.message}`);
      },
    }
  );

  // Dropzone configuration
  const onDrop = useCallback((acceptedFiles, rejectedFiles) => {
    if (rejectedFiles.length > 0) {
      const errors = rejectedFiles.map(file => 
        `${file.file.name}: ${file.errors.map(e => e.message).join(', ')}`
      );
      toast.error(`Some files were rejected:\n${errors.join('\n')}`);
    }

    if (acceptedFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...acceptedFiles]);
      toast.success(`Added ${acceptedFiles.length} files for upload`);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt'],
      'text/csv': ['.csv'],
    },
    maxSize: 10 * 1024 * 1024, // 10MB
    multiple: true,
  });

  const handleUpload = () => {
    if (uploadedFiles.length === 0) {
      toast.error('Please select files to upload');
      return;
    }
    uploadMutation.mutate(uploadedFiles);
  };

  const removeFile = (index) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
    toast.success('File removed from upload queue');
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getFileTypeIcon = (fileType) => {
    switch (fileType.toLowerCase()) {
      case '.pdf':
        return <FileText className="h-8 w-8 text-red-500" />;
      case '.docx':
        return <FileText className="h-8 w-8 text-blue-500" />;
      case '.txt':
        return <FileText className="h-8 w-8 text-gray-500" />;
      case '.csv':
        return <FileText className="h-8 w-8 text-green-500" />;
      default:
        return <FileText className="h-8 w-8 text-gray-400" />;
    }
  };

  const isProcessing = ingestionStatus?.documents?.processing;
  const processedCount = ingestionStatus?.documents?.processed_count || 0;
  const totalDocuments = documents?.total_count || 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Document Upload</h1>
        <p className="mt-1 text-sm text-gray-600">
          Upload employee documents for natural language search and analysis
        </p>
      </div>

      {/* Processing Status */}
      {isProcessing && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center">
            <Loader className="animate-spin h-5 w-5 text-blue-500 mr-3" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-blue-800">
                Processing Documents...
              </h3>
              <p className="text-sm text-blue-700 mt-1">
                Your documents are being analyzed and indexed for search.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Upload Section */}
        <div className="space-y-6">
          {/* File Dropzone */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900 flex items-center">
                <Upload className="h-5 w-5 mr-2 text-indigo-600" />
                Upload Documents
              </h2>
            </div>
            
            <div className="p-6">
              <div
                {...getRootProps()}
                className={`upload-area p-8 text-center cursor-pointer ${
                  isDragActive ? 'dragover' : ''
                }`}
              >
                <input {...getInputProps()} />
                <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                {isDragActive ? (
                  <p className="text-lg text-blue-600 font-medium">
                    Drop the files here...
                  </p>
                ) : (
                  <div>
                    <p className="text-lg text-gray-600 font-medium mb-2">
                      Drag & drop files here, or click to browse
                    </p>
                    <p className="text-sm text-gray-500">
                      Supported formats: PDF, DOCX, TXT, CSV (max 10MB each)
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Upload Queue */}
          {uploadedFiles.length > 0 && (
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-gray-900">
                    Upload Queue ({uploadedFiles.length} files)
                  </h3>
                  <button
                    onClick={() => setUploadedFiles([])}
                    className="text-sm text-red-600 hover:text-red-500"
                  >
                    Clear All
                  </button>
                </div>
              </div>
              
              <div className="max-h-64 overflow-y-auto">
                {uploadedFiles.map((file, index) => (
                  <div key={index} className="px-6 py-3 border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {getFileTypeIcon(file.name.substring(file.name.lastIndexOf('.')))}
                        <div>
                          <p className="text-sm font-medium text-gray-900">{file.name}</p>
                          <p className="text-xs text-gray-500">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => removeFile(index)}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="px-6 py-4 bg-gray-50">
                <button
                  onClick={handleUpload}
                  disabled={uploadMutation.isLoading || uploadedFiles.length === 0}
                  className="w-full flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploadMutation.isLoading ? (
                    <>
                      <Loader className="animate-spin h-4 w-4 mr-2" />
                      Uploading...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Upload {uploadedFiles.length} Files
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Processed Documents */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900 flex items-center">
                <FileText className="h-5 w-5 mr-2 text-indigo-600" />
                Processed Documents ({totalDocuments})
              </h2>
              {totalDocuments > 0 && (
                <button
                  onClick={() => clearMutation.mutate()}
                  disabled={clearMutation.isLoading}
                  className="text-sm text-red-600 hover:text-red-500 disabled:opacity-50"
                >
                  {clearMutation.isLoading ? (
                    <Loader className="animate-spin h-4 w-4" />
                  ) : (
                    'Clear All'
                  )}
                </button>
              )}
            </div>
          </div>
          
          <div className="max-h-96 overflow-y-auto">
            {documents?.documents?.length > 0 ? (
              <div className="divide-y divide-gray-200">
                {documents.documents.map((doc) => (
                  <div key={doc.document_id} className="px-6 py-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {getFileTypeIcon(doc.file_type)}
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {doc.file_name}
                          </p>
                          <div className="flex items-center space-x-4 mt-1">
                            <span className="text-xs text-gray-500">
                              {formatFileSize(doc.file_size)}
                            </span>
                            <span className="text-xs text-gray-500">
                              {doc.chunk_count} chunks
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(doc.processed_at || doc.uploaded_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {doc.has_embeddings ? (
                          <CheckCircle className="h-5 w-5 text-green-500" title="Ready for search" />
                        ) : (
                          <XCircle className="h-5 w-5 text-red-500" title="Processing failed or incomplete" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-6 py-8 text-center">
                <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No documents uploaded yet</p>
                <p className="text-sm text-gray-400 mt-1">
                  Upload some documents to get started
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Processing Statistics */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            Processing Statistics
          </h2>
        </div>
        
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-indigo-600">{totalDocuments}</div>
              <div className="text-sm text-gray-500">Total Documents</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{processedCount}</div>
              <div className="text-sm text-gray-500">Successfully Processed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {ingestionStatus?.documents?.total_chunks || 0}
              </div>
              <div className="text-sm text-gray-500">Total Chunks</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {ingestionStatus?.documents?.documents_with_embeddings || 0}
              </div>
              <div className="text-sm text-gray-500">Searchable Documents</div>
            </div>
          </div>
        </div>
      </div>

      {/* Supported Formats */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            Supported File Formats
          </h2>
        </div>
        
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium text-gray-900 mb-3">Document Types</h3>
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <FileText className="h-5 w-5 text-red-500" />
                  <div>
                    <span className="font-medium">PDF</span>
                    <p className="text-sm text-gray-500">Portable Document Format files</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <FileText className="h-5 w-5 text-blue-500" />
                  <div>
                    <span className="font-medium">DOCX</span>
                    <p className="text-sm text-gray-500">Microsoft Word documents</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <FileText className="h-5 w-5 text-gray-500" />
                  <div>
                    <span className="font-medium">TXT</span>
                    <p className="text-sm text-gray-500">Plain text files</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <FileText className="h-5 w-5 text-green-500" />
                  <div>
                    <span className="font-medium">CSV</span>
                    <p className="text-sm text-gray-500">Comma-separated values</p>
                  </div>
                </div>
              </div>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-3">Processing Features</h3>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Intelligent content chunking</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Semantic embedding generation</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Content type detection</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Batch processing support</span>
                </li>
                <li className="flex items-center space-x-2">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span>Real-time progress tracking</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentUpload;