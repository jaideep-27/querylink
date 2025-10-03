import React, { useState, useEffect } from 'react';
import { useMutation, useQuery } from 'react-query';
import { 
  Search, 
  Send, 
  Loader, 
  Clock, 
  Database, 
  FileText, 
  Lightbulb,
  Copy,
  ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '../services/api';

const QueryInterface = () => {
  const [query, setQuery] = useState('');
  const [queryResults, setQueryResults] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Get query suggestions
  const { data: suggestions, refetch: refetchSuggestions } = useQuery(
    ['suggestions', query],
    () => apiService.getQuerySuggestions(query),
    {
      enabled: query.length >= 2 && showSuggestions,
      staleTime: 30000,
    }
  );

  // Get query history
  const { data: history } = useQuery(
    'queryHistory',
    apiService.getQueryHistory,
    {
      refetchInterval: 30000,
    }
  );

  // Get current schema
  const { data: schema } = useQuery(
    'currentSchema',
    apiService.getCurrentSchema
  );

  // Process query mutation
  const processQueryMutation = useMutation(
    (queryData) => apiService.processQuery(queryData),
    {
      onSuccess: (data) => {
        setQueryResults(data);
        if (data.success) {
          toast.success(`Query processed in ${data.response_time.toFixed(2)}s`);
        } else {
          toast.error('Query processing failed');
        }
      },
      onError: (error) => {
        toast.error(`Query failed: ${error.message}`);
      },
    }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) {
      toast.error('Please enter a query');
      return;
    }

    processQueryMutation.mutate({
      query: query.trim(),
      include_documents: true,
      max_sql_results: 100,
      max_document_results: 10,
    });
    setShowSuggestions(false);
  };

  const handleSuggestionClick = (suggestion) => {
    setQuery(suggestion);
    setShowSuggestions(false);
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  useEffect(() => {
    if (query.length >= 2) {
      const timer = setTimeout(() => {
        setShowSuggestions(true);
        refetchSuggestions();
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setShowSuggestions(false);
    }
  }, [query, refetchSuggestions]);

  const exampleQueries = [
    "How many employees do we have?",
    "Show me the top 5 highest paid employees",
    "List all employees in the IT department",
    "What is the average salary by department?",
    "Find employees hired in 2023",
    "Show me resumes mentioning Python skills",
    "Which departments have the most employees?"
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Natural Language Query</h1>
        <p className="mt-1 text-sm text-gray-600">
          Ask questions about your employee data in plain English
        </p>
      </div>

      {/* Connection Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className={`p-4 rounded-lg border ${
          schema?.connected ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
        }`}>
          <div className="flex items-center">
            <Database className={`h-5 w-5 mr-2 ${
              schema?.connected ? 'text-green-600' : 'text-red-600'
            }`} />
            <span className="font-medium">Database:</span>
            <span className={`ml-2 ${
              schema?.connected ? 'text-green-700' : 'text-red-700'
            }`}>
              {schema?.connected ? `Connected (${schema.table_count} tables)` : 'Not Connected'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-lg border bg-blue-50 border-blue-200">
          <div className="flex items-center">
            <FileText className="h-5 w-5 mr-2 text-blue-600" />
            <span className="font-medium">Documents:</span>
            <span className="ml-2 text-blue-700">
              Ready for search
            </span>
          </div>
        </div>
      </div>

      {/* Query Input */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <Search className="h-5 w-5 mr-2 text-indigo-600" />
            Ask a Question
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="relative">
            <div className="flex">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                placeholder="e.g., How many employees work in the engineering department?"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                type="submit"
                disabled={processQueryMutation.isLoading || !query.trim()}
                className="px-6 py-3 bg-indigo-600 text-white rounded-r-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processQueryMutation.isLoading ? (
                  <Loader className="animate-spin h-5 w-5" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </button>
            </div>

            {/* Query Suggestions */}
            {showSuggestions && suggestions?.suggestions?.length > 0 && (
              <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-white border border-gray-200 rounded-md shadow-lg">
                {suggestions.suggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full px-4 py-2 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 suggestion-item"
                  >
                    <div className="flex items-center">
                      <Lightbulb className="h-4 w-4 mr-2 text-yellow-500" />
                      {suggestion}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>

      {/* Example Queries */}
      {!queryResults && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">
              Example Queries
            </h2>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {exampleQueries.map((example, index) => (
                <button
                  key={index}
                  onClick={() => setQuery(example)}
                  className="text-left p-3 border border-gray-200 rounded-md hover:bg-gray-50 hover:border-indigo-300 transition-colors"
                >
                  <div className="flex items-center">
                    <Search className="h-4 w-4 mr-2 text-gray-400" />
                    <span className="text-sm text-gray-700">{example}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Query Results */}
      {queryResults && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-medium text-gray-900">Query Results</h2>
              <div className="flex items-center space-x-4 text-sm text-gray-500">
                <div className="flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  {queryResults.response_time?.toFixed(2)}s
                </div>
                {queryResults.cache_hit && (
                  <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs">
                    Cached
                  </span>
                )}
                <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">
                  {queryResults.query_type}
                </span>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Original Query */}
            <div>
              <h3 className="font-medium text-gray-900 mb-2">Your Question:</h3>
              <p className="text-gray-700 bg-gray-50 p-3 rounded">{queryResults.original_query}</p>
            </div>

            {/* SQL Results */}
            {queryResults.results?.type === 'sql' && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2 flex items-center">
                  <Database className="h-4 w-4 mr-2" />
                  Generated SQL Query:
                </h3>
                <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-400">SQL</span>
                    <button
                      onClick={() => copyToClipboard(queryResults.results.results?.sql_query || '')}
                      className="text-gray-400 hover:text-white"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap">
                    {queryResults.results.results?.sql_query || 'No SQL query generated'}
                  </pre>
                </div>
                
                {queryResults.results.results?.note && (
                  <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                    <p className="text-sm text-yellow-800">
                      <strong>Note:</strong> {queryResults.results.results.note}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Document Results */}
            {(queryResults.results?.type === 'document' || queryResults.results?.document_results) && (
              <div>
                <h3 className="font-medium text-gray-900 mb-3 flex items-center">
                  <FileText className="h-4 w-4 mr-2" />
                  Document Search Results:
                </h3>
                
                {queryResults.results?.results?.length > 0 || queryResults.results?.document_results?.length > 0 ? (
                  <div className="space-y-4">
                    {(queryResults.results?.results || queryResults.results?.document_results || []).map((result, index) => (
                      <div key={index} className="document-result p-4 rounded-lg">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="font-medium text-gray-900">{result.document_name}</h4>
                            <div className="flex items-center space-x-2 text-xs text-gray-500 mt-1">
                              <span>{result.document_type}</span>
                              <span>•</span>
                              <span>Similarity: {(result.similarity_score * 100).toFixed(1)}%</span>
                              <span>•</span>
                              <span>{result.chunk?.chunk_type || 'general'}</span>
                            </div>
                          </div>
                        </div>
                        <p className="text-gray-700 text-sm leading-relaxed">
                          {result.chunk_text || result.chunk?.text || 'No preview available'}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    No matching documents found
                  </div>
                )}
              </div>
            )}

            {/* Schema Mapping Info */}
            {queryResults.results?.schema_mapping && (
              <div>
                <h3 className="font-medium text-gray-900 mb-2">Schema Analysis:</h3>
                <div className="bg-gray-50 p-4 rounded text-sm">
                  {Object.keys(queryResults.results.schema_mapping.tables || {}).length > 0 && (
                    <div className="mb-2">
                      <strong>Tables identified:</strong>{' '}
                      {Object.values(queryResults.results.schema_mapping.tables).join(', ')}
                    </div>
                  )}
                  {Object.keys(queryResults.results.schema_mapping.columns || {}).length > 0 && (
                    <div className="mb-2">
                      <strong>Columns identified:</strong>{' '}
                      {Object.keys(queryResults.results.schema_mapping.columns).join(', ')}
                    </div>
                  )}
                  {queryResults.results.schema_mapping.concepts?.length > 0 && (
                    <div>
                      <strong>Query concepts:</strong>{' '}
                      {queryResults.results.schema_mapping.concepts.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Query History */}
      {history?.history?.length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Recent Queries</h2>
          </div>
          <div className="max-h-64 overflow-y-auto">
            {history.history.slice(-5).reverse().map((item, index) => (
              <div
                key={index}
                className="px-6 py-3 border-b border-gray-100 last:border-b-0 hover:bg-gray-50 cursor-pointer"
                onClick={() => setQuery(item.query)}
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-900 truncate">{item.query}</p>
                  <div className="flex items-center space-x-2 text-xs text-gray-500">
                    <span>{item.response_time?.toFixed(2)}s</span>
                    <span className="bg-gray-200 px-2 py-1 rounded">{item.type}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default QueryInterface;