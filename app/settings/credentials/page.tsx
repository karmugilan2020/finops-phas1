'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { UserHeader } from '@/components/UserHeader';
import { Button } from '@/components/ui/button';

interface CloudCredential {
  id: string;
  provider: 'aws' | 'azure' | 'gcp';
  name: string;
  status: string;
  regions: string[];
  services: string[];
  lastValidated: string | null;
  createdAt: string;
}

export default function CloudCredentialsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo') || '/finops/phase1';
  const [credentials, setCredentials] = useState<CloudCredential[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<'aws' | 'azure' | 'gcp'>('aws');

  useEffect(() => {
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    try {
      const res = await fetch('/api/credentials');
      if (res.ok) {
        const data = await res.json();
        setCredentials(data.credentials || []);
      }
    } catch (error) {
      console.error('Failed to load credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCredential = () => {
    setShowAddModal(true);
  };

  const handleDeleteCredential = async (id: string) => {
    if (!confirm('Are you sure you want to delete this credential?')) return;

    try {
      const res = await fetch(`/api/credentials/${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        loadCredentials();
      } else {
        alert('Failed to delete credential');
      }
    } catch (error) {
      console.error('Failed to delete credential:', error);
    }
  };

  const handleCollectData = async (credentialId: string) => {
    if (!confirm('This will fetch data from your cloud account. Continue?')) return;

    try {
      const res = await fetch('/api/collect-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credentialId }),
      });

      if (res.ok) {
        alert('Data collection started! Check your dashboard in a few minutes.');
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to start data collection');
      }
    } catch (error) {
      console.error('Failed to collect data:', error);
      alert('Failed to start data collection');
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
                Cloud Credentials
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Connect your cloud accounts to fetch real data
              </p>
            </div>
            <UserHeader />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Add Button */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              Connected Accounts
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {credentials.length} credential{credentials.length !== 1 ? 's' : ''} connected
            </p>
          </div>
          <Button
            onClick={handleAddCredential}
            className="bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Credential
          </Button>
        </div>

        {/* Credentials List */}
        {credentials.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-full mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              No cloud accounts connected
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
              Add your AWS, Azure, or GCP credentials to start tracking costs
            </p>
            <Button
              onClick={handleAddCredential}
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Add Your First Credential
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {credentials.map((cred) => (
              <div
                key={cred.id}
                className="bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-md transition-shadow"
              >
                {/* Card Header */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      {/* Provider Icon */}
                      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                        cred.provider === 'aws' ? 'bg-orange-100 dark:bg-orange-900' :
                        cred.provider === 'azure' ? 'bg-blue-100 dark:bg-blue-900' :
                        'bg-red-100 dark:bg-red-900'
                      }`}>
                        <span className="text-2xl">
                          {cred.provider === 'aws' ? '☁️' : cred.provider === 'azure' ? '⚡' : '🌐'}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white">
                          {cred.name}
                        </h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 uppercase">
                          {cred.provider}
                        </p>
                      </div>
                    </div>
                    {/* Status Badge */}
                    <span className={`px-2 py-1 text-xs font-medium rounded ${
                      cred.status === 'active'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300'
                        : 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300'
                    }`}>
                      {cred.status}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-6">
                  <div className="space-y-3">
                    {/* Regions */}
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Regions</p>
                      <div className="flex flex-wrap gap-1">
                        {cred.regions.slice(0, 3).map((region) => (
                          <span
                            key={region}
                            className="px-2 py-1 text-xs bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded"
                          >
                            {region}
                          </span>
                        ))}
                        {cred.regions.length > 3 && (
                          <span className="px-2 py-1 text-xs text-gray-500 dark:text-gray-400">
                            +{cred.regions.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Services */}
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Services</p>
                      <div className="flex flex-wrap gap-1">
                        {cred.services.slice(0, 3).map((service) => (
                          <span
                            key={service}
                            className="px-2 py-1 text-xs bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 rounded"
                          >
                            {service}
                          </span>
                        ))}
                        {cred.services.length > 3 && (
                          <span className="px-2 py-1 text-xs text-gray-500 dark:text-gray-400">
                            +{cred.services.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Last Validated */}
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        Last validated: {cred.lastValidated
                          ? new Date(cred.lastValidated).toLocaleDateString()
                          : 'Never'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="p-4 bg-gray-50 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 flex gap-2">
                  <Button
                    onClick={() => handleCollectData(cred.id)}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm py-2"
                  >
                    Collect Data
                  </Button>
                  <Button
                    onClick={() => handleDeleteCredential(cred.id)}
                    className="bg-red-600 hover:bg-red-700 text-white text-sm py-2 px-4"
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Back to Previous Page Button */}
        <div className="mt-6 flex justify-center">
          <Button
            onClick={() => router.push(returnTo)}
            variant="outline"
            className="bg-white dark:bg-gray-800"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Dashboard
          </Button>
        </div>

        {/* Add Modal */}
        {showAddModal && (
          <AddCredentialModal
            onClose={() => setShowAddModal(false)}
            onSuccess={() => {
              setShowAddModal(false);
              loadCredentials();
              // Optionally redirect back after adding credential
              setTimeout(() => {
                if (returnTo !== '/finops/phase1') {
                  router.push(returnTo);
                }
              }, 1500);
            }}
          />
        )}
      </main>
    </div>
  );
}

// Add Credential Modal Component
function AddCredentialModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: () => void }) {
  const [provider, setProvider] = useState<'aws' | 'azure' | 'gcp'>('aws');
  const [awsFormData, setAwsFormData] = useState({
    name: '',
    accessKeyId: '',
    secretAccessKey: '',
    region: 'us-east-1',
  });
  const [azureFormData, setAzureFormData] = useState({
    name: '',
    tenantId: '',
    clientId: '',
    clientSecret: '',
    subscriptionId: '',
  });
  const [gcpFormData, setGcpFormData] = useState({
    name: '',
    projectId: '',
    serviceAccountKey: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let credentials: any = {};
      let regions: string[] = [];
      let services: string[] = [];
      let name = '';

      if (provider === 'aws') {
        name = awsFormData.name;
        credentials = {
          accessKeyId: awsFormData.accessKeyId,
          secretAccessKey: awsFormData.secretAccessKey,
          region: awsFormData.region,
        };
        regions = [awsFormData.region];
        services = ['ec2', 'ebs', 's3', 'rds', 'lambda'];
      } else if (provider === 'azure') {
        name = azureFormData.name;
        credentials = {
          tenantId: azureFormData.tenantId,
          clientId: azureFormData.clientId,
          clientSecret: azureFormData.clientSecret,
          subscriptionId: azureFormData.subscriptionId,
        };
        regions = ['eastus'];
        services = ['compute', 'storage', 'sql', 'network'];
      } else if (provider === 'gcp') {
        name = gcpFormData.name;

        // Parse service account JSON
        try {
          const serviceAccount = JSON.parse(gcpFormData.serviceAccountKey);
          credentials = {
            projectId: gcpFormData.projectId,
            clientEmail: serviceAccount.client_email,
            privateKey: serviceAccount.private_key,
            billingAccountId: serviceAccount.billing_account_id,
          };
        } catch (error) {
          setError('Invalid service account JSON. Please paste the complete service account key file.');
          setLoading(false);
          return;
        }

        regions = ['us-central1'];
        services = ['compute', 'storage', 'bigquery'];
      }

      const res = await fetch('/api/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          name,
          credentials,
          regions,
          services,
        }),
      });

      if (res.ok) {
        onSuccess();
      } else {
        const data = await res.json();
        setError(data.error || 'Failed to add credential');
      }
    } catch (err) {
      setError('An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Add Cloud Credential
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          {/* Provider Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Cloud Provider
            </label>
            <select
              value={provider}
              onChange={(e) => setProvider(e.target.value as any)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
            >
              <option value="aws">AWS</option>
              <option value="azure">Azure</option>
              <option value="gcp">GCP</option>
            </select>
          </div>

          {/* AWS Form */}
          {provider === 'aws' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Credential Name
                </label>
                <input
                  type="text"
                  value={awsFormData.name}
                  onChange={(e) => setAwsFormData({ ...awsFormData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Production AWS Account"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  AWS Access Key ID
                </label>
                <input
                  type="text"
                  value={awsFormData.accessKeyId}
                  onChange={(e) => setAwsFormData({ ...awsFormData, accessKeyId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="AKIA..."
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  AWS Secret Access Key
                </label>
                <input
                  type="password"
                  value={awsFormData.secretAccessKey}
                  onChange={(e) => setAwsFormData({ ...awsFormData, secretAccessKey: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Default Region
                </label>
                <select
                  value={awsFormData.region}
                  onChange={(e) => setAwsFormData({ ...awsFormData, region: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                >
                  <option value="us-east-1">US East (N. Virginia)</option>
                  <option value="us-west-2">US West (Oregon)</option>
                  <option value="eu-west-1">EU West (Ireland)</option>
                  <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                </select>
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <strong>Note:</strong> Your credentials are encrypted before storage and never exposed in logs or API responses.
                </p>
              </div>
            </>
          )}

          {/* Azure Form */}
          {provider === 'azure' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Credential Name
                </label>
                <input
                  type="text"
                  value={azureFormData.name}
                  onChange={(e) => setAzureFormData({ ...azureFormData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Production Azure Subscription"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Tenant ID
                </label>
                <input
                  type="text"
                  value={azureFormData.tenantId}
                  onChange={(e) => setAzureFormData({ ...azureFormData, tenantId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Client ID (Application ID)
                </label>
                <input
                  type="text"
                  value={azureFormData.clientId}
                  onChange={(e) => setAzureFormData({ ...azureFormData, clientId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Client Secret
                </label>
                <input
                  type="password"
                  value={azureFormData.clientSecret}
                  onChange={(e) => setAzureFormData({ ...azureFormData, clientSecret: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="••••••••"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Subscription ID
                </label>
                <input
                  type="text"
                  value={azureFormData.subscriptionId}
                  onChange={(e) => setAzureFormData({ ...azureFormData, subscriptionId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  required
                />
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <strong>Note:</strong> Create an App Registration in Azure AD and grant it Cost Management Reader and Reader permissions.
                </p>
              </div>
            </>
          )}

          {/* GCP Form */}
          {provider === 'gcp' && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Credential Name
                </label>
                <input
                  type="text"
                  value={gcpFormData.name}
                  onChange={(e) => setGcpFormData({ ...gcpFormData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="Production GCP Project"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Project ID
                </label>
                <input
                  type="text"
                  value={gcpFormData.projectId}
                  onChange={(e) => setGcpFormData({ ...gcpFormData, projectId: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white"
                  placeholder="my-gcp-project"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Service Account Key (JSON)
                </label>
                <textarea
                  value={gcpFormData.serviceAccountKey}
                  onChange={(e) => setGcpFormData({ ...gcpFormData, serviceAccountKey: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-indigo-500 dark:bg-gray-700 dark:text-white font-mono text-sm"
                  placeholder='{"type": "service_account", "project_id": "..."}'
                  rows={6}
                  required
                />
              </div>

              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  <strong>Note:</strong> Create a service account with Cloud Asset Viewer, Compute Viewer, and BigQuery User roles.
                </p>
              </div>
            </>
          )}
        </form>

        {/* Modal Footer */}
        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex gap-3">
          <Button
            onClick={onClose}
            className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800"
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white"
            disabled={loading}
          >
            {loading ? 'Adding...' : 'Add Credential'}
          </Button>
        </div>
      </div>
    </div>
  );
}
