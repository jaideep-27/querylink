import React from 'react';
import { useQuery } from 'react-query';
import { 
  Database, 
  FileText, 
  Search, 
  Activity, 
  Clock, 
  TrendingUp,
  Server,
  Zap
} from 'lucide-react';
import { apiService } from '../services/api';

const Dashboard = () => {
  // Fetch system status
  const { data: systemStatus, isLoading } = useQuery(
    'systemStatus',
    apiService.getSystemStatus,
    {
      refetchInterval: 30000, // Refresh every 30 seconds
    }
  );

  // Fetch ingestion status
  const { data: ingestionStatus } = useQuery(
    'ingestionStatus',
    apiService.getIngestionStatus,
    {
      refetchInterval: 10000, // Refresh every 10 seconds
    }
  );

  // Fetch performance metrics
  const { data: performance } = useQuery(
    'performance',
    apiService.getPerformanceMetrics,
    {
      refetchInterval: 15000, // Refresh every 15 seconds
    }
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy':
      case 'connected':
      case 'configured':
        return 'text-green-600 bg-green-100';
      case 'disconnected':
      case 'error':
        return 'text-red-600 bg-red-100';
      case 'unknown':
      case 'ready':
        return 'text-yellow-600 bg-yellow-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  const StatCard = ({ title, value, subtitle, icon: Icon, trend }) => (
    <div className="bg-white rounded-lg shadow p-6 card-hover">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <Icon className="h-8 w-8 text-indigo-600" />
        </div>
        <div className="ml-4 flex-1">
          <div className="flex items-baseline">
            <p className="text-2xl font-semibold text-gray-900">{value}</p>
            {trend && (
              <p className={`ml-2 flex items-baseline text-sm font-semibold ${
                trend > 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                <TrendingUp className="h-4 w-4 mr-1" />
                {Math.abs(trend)}%
              </p>
            )}
          </div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          {subtitle && (
            <p className="text-xs text-gray-400">{subtitle}</p>
          )}
        </div>
      </div>
    </div>
  );

  const StatusBadge = ({ status, label }) => (
    <div className="flex items-center space-x-2">
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(status)}`}>
        {status}
      </span>
      <span className="text-sm text-gray-600">{label}</span>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          QueryLink NLP Query Engine - System Overview
        </p>
      </div>

      {/* System Status Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Queries"
          value={performance?.query_metrics?.total_queries || 0}
          subtitle="All time"
          icon={Search}
          trend={12}
        />
        <StatCard
          title="Avg Response Time"
          value={`${(performance?.query_metrics?.average_response_time || 0).toFixed(2)}s`}
          subtitle="Query processing"
          icon={Clock}
        />
        <StatCard
          title="Documents Processed"
          value={performance?.system_metrics?.documents_processed || 0}
          subtitle="Ready for search"
          icon={FileText}
        />
        <StatCard
          title="Cache Hit Rate"
          value={`${((performance?.query_metrics?.cache_hit_rate || 0) * 100).toFixed(1)}%`}
          subtitle="Performance boost"
          icon={Zap}
          trend={8}
        />
      </div>

      {/* System Status Overview */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <Server className="h-5 w-5 mr-2 text-indigo-600" />
            System Status
          </h2>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <StatusBadge 
              status={systemStatus?.api || 'unknown'} 
              label="API Service" 
            />
            <StatusBadge 
              status={systemStatus?.cache || 'unknown'} 
              label="Cache System" 
            />
            <StatusBadge 
              status={systemStatus?.gemini_ai || 'unknown'} 
              label="Gemini AI" 
            />
            <StatusBadge 
              status={performance?.system_metrics?.database_connected ? 'connected' : 'disconnected'} 
              label="Database" 
            />
          </div>
        </div>
      </div>

      {/* Data Ingestion Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Database Connection Status */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <Database className="h-5 w-5 mr-2 text-indigo-600" />
              Database Connection
            </h2>
          </div>
          <div className="px-6 py-4">
            {ingestionStatus?.database?.connected ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Status</span>
                  <StatusBadge status="connected" label="" />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Tables</span>
                  <span className="text-sm font-medium text-gray-900">
                    {Object.keys(ingestionStatus.database.schema?.tables || {}).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Last Updated</span>
                  <span className="text-xs text-gray-500">
                    {ingestionStatus.database.last_update ? 
                      new Date(ingestionStatus.database.last_update).toLocaleString() : 
                      'Never'
                    }
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <Database className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-sm text-gray-500">No database connected</p>
                <button className="mt-2 text-indigo-600 hover:text-indigo-500 text-sm font-medium">
                  Connect Database
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Document Processing Status */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <FileText className="h-5 w-5 mr-2 text-indigo-600" />
              Document Processing
            </h2>
          </div>
          <div className="px-6 py-4">
            {ingestionStatus?.documents ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Status</span>
                  <StatusBadge 
                    status={ingestionStatus.documents.processing ? 'processing' : 'ready'} 
                    label="" 
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Processed</span>
                  <span className="text-sm font-medium text-gray-900">
                    {ingestionStatus.documents.processed_count || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Chunks</span>
                  <span className="text-sm font-medium text-gray-900">
                    {ingestionStatus.documents.total_chunks || 0}
                  </span>
                </div>
                {ingestionStatus.documents.processing && (
                  <div className="mt-3">
                    <div className="bg-blue-100 border border-blue-200 rounded p-3">
                      <p className="text-sm text-blue-700">Processing documents...</p>
                      <div className="mt-2 bg-blue-200 rounded-full h-2">
                        <div className="bg-blue-600 h-2 rounded-full animate-pulse w-1/3"></div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-sm text-gray-500">No documents uploaded</p>
                <button className="mt-2 text-indigo-600 hover:text-indigo-500 text-sm font-medium">
                  Upload Documents
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <Activity className="h-5 w-5 mr-2 text-indigo-600" />
            Quick Actions
          </h2>
        </div>
        <div className="px-6 py-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button className="flex items-center justify-center px-4 py-3 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
              <Database className="h-4 w-4 mr-2" />
              Connect Database
            </button>
            <button className="flex items-center justify-center px-4 py-3 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
              <FileText className="h-4 w-4 mr-2" />
              Upload Documents
            </button>
            <button className="flex items-center justify-center px-4 py-3 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
              <Search className="h-4 w-4 mr-2" />
              Start Querying
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;