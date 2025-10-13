'use client';

import { UserHeader } from '@/components/UserHeader';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [costData, setCostData] = useState<any>(null);
  const [resources, setResources] = useState<any>(null);
  const [recommendations, setRecommendations] = useState<any>(null);

  useEffect(() => {
    // Check authentication
    fetch('/api/auth/me')
      .then((res) => {
        if (!res.ok) {
          router.push('/login');
          throw new Error('Not authenticated');
        }
        return res.json();
      })
      .then(() => {
        setLoading(false);
        // Load dashboard data
        loadDashboardData();
      })
      .catch((err) => {
        console.error('Auth check failed:', err);
        setLoading(false);
      });
  }, [router]);

  const loadDashboardData = async () => {
    try {
      const [costsRes, resourcesRes, recommendationsRes] = await Promise.all([
        fetch('/api/aws/costs'),
        fetch('/api/aws/resources'),
        fetch('/api/aws/recommendations'),
      ]);

      if (costsRes.ok) {
        const costs = await costsRes.json();
        setCostData(costs);
      }

      if (resourcesRes.ok) {
        const res = await resourcesRes.json();
        setResources(res);
      }

      if (recommendationsRes.ok) {
        const rec = await recommendationsRes.json();
        setRecommendations(rec);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                CloudOptima Dashboard
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Multi-Cloud FinOps Platform
              </p>
            </div>
            <UserHeader />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total Cost */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Total Cost (7 days)</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  ${costData?.totalCost?.toFixed(2) || '0.00'}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-blue-600 dark:text-blue-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Resources */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Resources</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  {resources?.summary?.totalResources || 0}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-green-600 dark:text-green-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Savings */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Potential Savings</p>
                <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">
                  ${recommendations?.summary?.totalPotentialSavings?.toFixed(2) || '0.00'}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-purple-600 dark:text-purple-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Data Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Cost Breakdown */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Cost by Service
              </h3>
            </div>
            <div className="p-6">
              {costData?.costByService ? (
                <div className="space-y-3">
                  {Object.entries(costData.costByService).map(([service, cost]: [string, any]) => (
                    <div key={service} className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{service}</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        ${cost.toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No data available</p>
              )}
            </div>
          </div>

          {/* Recommendations */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
            <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Top Recommendations
              </h3>
            </div>
            <div className="p-6">
              {recommendations?.recommendations?.length > 0 ? (
                <div className="space-y-4">
                  {recommendations.recommendations.slice(0, 3).map((rec: any) => (
                    <div key={rec.id} className="border-l-4 border-indigo-500 pl-4">
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white">
                        {rec.title}
                      </h4>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        {rec.description}
                      </p>
                      <p className="text-xs text-green-600 dark:text-green-400 mt-1 font-medium">
                        Save ${rec.savings.toFixed(2)}/month
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400">No recommendations available</p>
              )}
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-4 gap-4">
          <a
            href="/finops/phase1"
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow"
          >
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">Phase 1 Dashboard</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Detailed cloud resources view
            </p>
          </a>
          <a
            href="/finops/demo"
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow"
          >
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">MCP Demo</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Model Context Protocol integration
            </p>
          </a>
          <a
            href="/clouds/aws"
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow"
          >
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">AWS Details</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              AWS-specific insights
            </p>
          </a>
          <a
            href="/dashboard/cfo"
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 hover:shadow-md transition-shadow"
          >
            <h4 className="text-sm font-medium text-gray-900 dark:text-white">CFO Dashboard</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Executive financial view
            </p>
          </a>
        </div>
      </main>
    </div>
  );
}
