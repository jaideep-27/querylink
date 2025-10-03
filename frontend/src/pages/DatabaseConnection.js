import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from 'react-query';
import { Database, Loader, CheckCircle, XCircle, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiService } from '../services/api';

const DatabaseConnection = () => {
  const [connectionString, setConnectionString] = useState('');
  const [showConnectionString, setShowConnectionString] = useState(false);
  const [testMode, setTestMode] = useState(false);
  const queryClient = useQueryClient();

  // Get current connection status
  const { data: ingestionStatus } = useQuery(
    'ingestionStatus',
    apiService.getIngestionStatus,
    {
      refetchInterval: 5000,
    }
  );

  // Test database connection mutation
  const testConnection = useMutation(
    (connectionString) => apiService.testDatabaseConnection(connectionString),
    {
      onSuccess: (data) => {
        if (data.success) {
          toast.success('Database connection successful!');
        } else {
          toast.error('Database connection failed');
        }
      },
      onError: (error) => {
        toast.error(`Connection test failed: ${error.message}`);
      },
    }
  );

  // Connect database mutation
  const connectDatabase = useMutation(
    (connectionData) => apiService.connectDatabase(connectionData),
    {
      onSuccess: (data) => {
        if (data.success) {
          toast.success(`Connected successfully! Found ${data.table_count} tables.`);
          queryClient.invalidateQueries('ingestionStatus');
          setConnectionString('');
        } else {
          toast.error('Connection failed');
        }
      },
      onError: (error) => {
        toast.error(`Connection failed: ${error.message}`);
      },
    }
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!connectionString.trim()) {
      toast.error('Please enter a connection string');
      return;
    }

    if (testMode) {
      testConnection.mutate(connectionString);
    } else {
      connectDatabase.mutate({
        connection_string: connectionString,
        test_only: false,
      });
    }
  };

  const handleQuickConnect = (type) => {
    let template = '';
    switch (type) {
      case 'postgresql':
        template = 'postgresql://username:password@localhost:5432/database_name';
        break;
      case 'mysql':
        template = 'mysql://username:password@localhost:3306/database_name';
        break;
      case 'sqlite':
        template = 'sqlite:///./database.db';
        break;
      default:
        return;
    }
    setConnectionString(template);
  };

  const isConnected = ingestionStatus?.database?.connected;
  const schema = ingestionStatus?.database?.schema;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Database Connection</h1>
        <p className="mt-1 text-sm text-gray-600">
          Connect to your employee database for schema discovery
        </p>
      </div>

      {/* Connection Status */}
      {isConnected && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center">
            <CheckCircle className="h-5 w-5 text-green-400 mr-3" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-green-800">
                Database Connected Successfully
              </h3>
              <p className="text-sm text-green-700 mt-1">
                Found {Object.keys(schema?.tables || {}).length} tables
                {schema?.database_type && ` (${schema.database_type})`}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Connection Form */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <Database className="h-5 w-5 mr-2 text-indigo-600" />
              Database Connection
            </h2>
          </div>
          
          <form onSubmit={handleSubmit} className="px-6 py-4 space-y-4">
            {/* Quick Connect Templates */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Quick Templates
              </label>
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => handleQuickConnect('postgresql')}
                  className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                >
                  PostgreSQL
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickConnect('mysql')}
                  className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                >
                  MySQL
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickConnect('sqlite')}
                  className="px-3 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200"
                >
                  SQLite
                </button>
              </div>
            </div>

            {/* Connection String Input */}
            <div>
              <label htmlFor="connectionString" className="block text-sm font-medium text-gray-700 mb-2">
                Connection String
              </label>
              <div className="relative">
                <textarea
                  id="connectionString"
                  rows={3}
                  value={connectionString}
                  onChange={(e) => setConnectionString(e.target.value)}
                  placeholder="postgresql://username:password@hostname:port/database_name"
                  className={`w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${
                    !showConnectionString ? 'font-mono text-xs filter blur-sm' : 'font-mono text-sm'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConnectionString(!showConnectionString)}
                  className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600"
                >
                  {showConnectionString ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Enter your database connection string. Credentials will be encrypted.
              </p>
            </div>

            {/* Test Mode Toggle */}
            <div className="flex items-center">
              <input
                id="testMode"
                type="checkbox"
                checked={testMode}
                onChange={(e) => setTestMode(e.target.checked)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-gray-300 rounded"
              />
              <label htmlFor="testMode" className="ml-2 block text-sm text-gray-700">
                Test connection only (don't save or discover schema)
              </label>
            </div>

            {/* Submit Buttons */}
            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={testConnection.isLoading || connectDatabase.isLoading}
                className="flex-1 flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {(testConnection.isLoading || connectDatabase.isLoading) ? (
                  <>
                    <Loader className="animate-spin h-4 w-4 mr-2" />
                    {testMode ? 'Testing...' : 'Connecting...'}
                  </>
                ) : (
                  <>
                    <Database className="h-4 w-4 mr-2" />
                    {testMode ? 'Test Connection' : 'Connect & Discover'}
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Schema Visualization */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">
              Database Schema
            </h2>
          </div>
          
          <div className="px-6 py-4">
            {isConnected && schema ? (
              <div className="space-y-4">
                {/* Schema Summary */}
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="font-medium text-gray-700">Database Type:</span>
                      <span className="ml-2 text-gray-900">{schema.database_type}</span>
                    </div>
                    <div>
                      <span className="font-medium text-gray-700">Tables:</span>
                      <span className="ml-2 text-gray-900">{Object.keys(schema.tables).length}</span>
                    </div>
                  </div>
                </div>

                {/* Tables List */}
                <div className="max-h-96 overflow-y-auto">
                  <div className="space-y-3">
                    {Object.entries(schema.tables).map(([tableName, tableInfo]) => (
                      <div key={tableName} className="border border-gray-200 rounded-lg">
                        <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
                          <div className="flex items-center justify-between">
                            <h4 className="font-medium text-gray-900">{tableName}</h4>
                            <div className="flex items-center space-x-2 text-xs text-gray-500">
                              <span>{tableInfo.columns?.length || 0} columns</span>
                              <span>•</span>
                              <span>{tableInfo.row_count || 0} rows</span>
                              {tableInfo.purpose && (
                                <>
                                  <span>•</span>
                                  <span className="text-indigo-600 font-medium">{tableInfo.purpose}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="px-4 py-3">
                          <div className="space-y-2">
                            {tableInfo.columns?.slice(0, 5).map((column) => (
                              <div key={column.name} className="flex items-center justify-between text-sm">
                                <div className="flex items-center">
                                  <span className="font-medium text-gray-900">{column.name}</span>
                                  {column.primary_key && (
                                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-yellow-100 text-yellow-800 rounded">
                                      PK
                                    </span>
                                  )}
                                  {column.foreign_key && (
                                    <span className="ml-2 px-1.5 py-0.5 text-xs bg-blue-100 text-blue-800 rounded">
                                      FK
                                    </span>
                                  )}
                                </div>
                                <span className="text-gray-500">{column.type}</span>
                              </div>
                            ))}
                            {tableInfo.columns?.length > 5 && (
                              <div className="text-xs text-gray-500 text-center pt-2">
                                +{tableInfo.columns.length - 5} more columns
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <Database className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">
                  {isConnected ? 'No schema information available' : 'Connect to a database to view schema'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Connection Examples */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">
            Connection Examples
          </h2>
        </div>
        
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium text-gray-900 mb-2">PostgreSQL</h3>
              <code className="block text-xs bg-gray-100 p-3 rounded font-mono">
                postgresql://user:password@localhost:5432/employees_db
              </code>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">MySQL</h3>
              <code className="block text-xs bg-gray-100 p-3 rounded font-mono">
                mysql://user:password@localhost:3306/hr_database
              </code>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">SQLite</h3>
              <code className="block text-xs bg-gray-100 p-3 rounded font-mono">
                sqlite:///./employee_data.db
              </code>
            </div>
            
            <div>
              <h3 className="font-medium text-gray-900 mb-2">SQL Server</h3>
              <code className="block text-xs bg-gray-100 p-3 rounded font-mono">
                mssql://user:password@server:1433/database
              </code>
            </div>
          </div>
          
          <div className="mt-4 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-700">
              <strong>Note:</strong> QueryLink automatically discovers your database schema and maps common 
              employee data patterns. Supported databases include PostgreSQL, MySQL, SQLite, and SQL Server.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DatabaseConnection;