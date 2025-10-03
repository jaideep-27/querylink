import React from 'react';
import { useQuery } from 'react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  Clock, 
  Database, 
  FileText, 
  Activity,
  Zap
} from 'lucide-react';
import { apiService } from '../services/api';

const Analytics = () => {
  // Get performance metrics
  const { data: performance, isLoading } = useQuery(
    'performance',
    apiService.getPerformanceMetrics,
    {
      refetchInterval: 30000,
    }
  );

  // Get query history for charts
  const { data: history } = useQuery(
    'queryHistory',
    apiService.getQueryHistory,
    {
      refetchInterval: 30000,
    }
  );

  // Get system status
  const { data: systemStatus } = useQuery(
    'systemStatus',
    apiService.getSystemStatus,
    {
      refetchInterval: 30000,
    }
  );

  // Get ingestion status
  const { data: ingestionStatus } = useQuery(
    'ingestionStatus',
    apiService.getIngestionStatus,
    {
      refetchInterval: 30000,
    }
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // Prepare data for charts
  const queryTypeData = Object.entries(performance?.query_metrics?.query_types || {}).map(
    ([type, count]) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      value: count,
      count: count
    })
  );

  const responseTimeData = history?.history?.slice(-10).map((query, index) => ({
    query: index + 1,
    time: query.response_time || 0,
    type: query.type
  })) || [];

  const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b'];

  const MetricCard = ({ title, value, subtitle, icon: Icon, color = 'indigo' }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        <div className={`flex-shrink-0 p-3 rounded-lg bg-${color}-100`}>
          <Icon className={`h-8 w-8 text-${color}-600`} />
        </div>
        <div className="ml-4 flex-1">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-sm font-medium text-gray-500">{title}</div>
          {subtitle && (
            <div className="text-xs text-gray-400 mt-1">{subtitle}</div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Analytics Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Performance metrics and system analytics
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Total Queries"
          value={performance?.query_metrics?.total_queries || 0}
          subtitle="All time queries processed"
          icon={Activity}
          color="blue"
        />
        <MetricCard
          title="Avg Response Time"
          value={`${(performance?.query_metrics?.average_response_time || 0).toFixed(2)}s`}
          subtitle="Query processing speed"
          icon={Clock}
          color="green"
        />
        <MetricCard
          title="Cache Hit Rate"
          value={`${((performance?.query_metrics?.cache_hit_rate || 0) * 100).toFixed(1)}%`}
          subtitle="Performance optimization"
          icon={Zap}
          color="yellow"
        />
        <MetricCard
          title="Documents Indexed"
          value={performance?.system_metrics?.documents_processed || 0}
          subtitle="Searchable documents"
          icon={FileText}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Query Types Distribution */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <BarChart className="h-5 w-5 mr-2 text-indigo-600" />
              Query Types Distribution
            </h2>
          </div>
          <div className="p-6">
            {queryTypeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={queryTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {queryTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No query data available
              </div>
            )}
          </div>
        </div>

        {/* Response Time Trend */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900 flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-indigo-600" />
              Response Time Trend
            </h2>
          </div>
          <div className="p-6">
            {responseTimeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={responseTimeData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="query" 
                    label={{ value: 'Recent Queries', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis 
                    label={{ value: 'Response Time (s)', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip 
                    formatter={(value) => [`${value.toFixed(2)}s`, 'Response Time']}
                    labelFormatter={(label) => `Query #${label}`}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="time" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex items-center justify-center text-gray-500">
                No response time data available
              </div>
            )}
          </div>
        </div>
      </div>

      {/* System Health Overview */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900 flex items-center">
            <Activity className="h-5 w-5 mr-2 text-indigo-600" />
            System Health Overview
          </h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* API Status */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-4">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  systemStatus?.api === 'healthy' ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  <Activity className={`h-8 w-8 ${
                    systemStatus?.api === 'healthy' ? 'text-green-600' : 'text-red-600'
                  }`} />
                </div>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">API Service</h3>
              <p className={`text-sm ${
                systemStatus?.api === 'healthy' ? 'text-green-600' : 'text-red-600'
              }`}>
                {systemStatus?.api || 'Unknown'}
              </p>
            </div>

            {/* Database Status */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-4">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  performance?.system_metrics?.database_connected ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  <Database className={`h-8 w-8 ${
                    performance?.system_metrics?.database_connected ? 'text-green-600' : 'text-red-600'
                  }`} />
                </div>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Database</h3>
              <p className={`text-sm ${
                performance?.system_metrics?.database_connected ? 'text-green-600' : 'text-red-600'
              }`}>
                {performance?.system_metrics?.database_connected ? 'Connected' : 'Disconnected'}
              </p>
              {ingestionStatus?.database?.connected && (
                <p className="text-xs text-gray-500 mt-1">
                  {Object.keys(ingestionStatus.database.schema?.tables || {}).length} tables
                </p>
              )}
            </div>

            {/* Cache Status */}
            <div className="text-center">
              <div className="flex items-center justify-center mb-4">
                <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                  systemStatus?.cache?.includes('healthy') ? 'bg-green-100' : 'bg-yellow-100'
                }`}>
                  <Zap className={`h-8 w-8 ${
                    systemStatus?.cache?.includes('healthy') ? 'text-green-600' : 'text-yellow-600'
                  }`} />
                </div>
              </div>
              <h3 className="font-medium text-gray-900 mb-1">Cache System</h3>
              <p className={`text-sm ${
                systemStatus?.cache?.includes('healthy') ? 'text-green-600' : 'text-yellow-600'
              }`}>
                {systemStatus?.cache?.includes('healthy') ? 'Active' : 'Limited'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Query Statistics */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Query Statistics</h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Queries Processed</span>
              <span className="font-medium text-gray-900">
                {performance?.query_metrics?.total_queries || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Average Response Time</span>
              <span className="font-medium text-gray-900">
                {(performance?.query_metrics?.average_response_time || 0).toFixed(3)}s
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Cache Hit Rate</span>
              <span className="font-medium text-gray-900">
                {((performance?.query_metrics?.cache_hit_rate || 0) * 100).toFixed(1)}%
              </span>
            </div>
            {Object.entries(performance?.query_metrics?.query_types || {}).map(([type, count]) => (
              <div key={type} className="flex justify-between items-center">
                <span className="text-sm text-gray-600 capitalize">{type} Queries</span>
                <span className="font-medium text-gray-900">{count}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Document Statistics */}
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-medium text-gray-900">Document Statistics</h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Documents Processed</span>
              <span className="font-medium text-gray-900">
                {ingestionStatus?.documents?.processed_count || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Total Chunks Created</span>
              <span className="font-medium text-gray-900">
                {ingestionStatus?.documents?.total_chunks || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Documents with Embeddings</span>
              <span className="font-medium text-gray-900">
                {ingestionStatus?.documents?.documents_with_embeddings || 0}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Processing Status</span>
              <span className={`font-medium ${
                ingestionStatus?.documents?.processing ? 'text-blue-600' : 'text-green-600'
              }`}>
                {ingestionStatus?.documents?.processing ? 'Processing...' : 'Ready'}
              </span>
            </div>
            {ingestionStatus?.documents?.processing_time && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600">Last Processing Time</span>
                <span className="font-medium text-gray-900">
                  {ingestionStatus.documents.processing_time.toFixed(2)}s
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;