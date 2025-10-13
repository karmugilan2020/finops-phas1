'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { UserHeader } from '@/components/UserHeader';
import {
  Cloud,
  Plus,
  Trash2,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Key,
  Globe,
  Server,
  Settings as SettingsIcon,
} from 'lucide-react';
import { motion } from 'framer-motion';

interface Credential {
  id: string;
  provider: string;
  name: string;
  regions: string[];
  services: string[];
  status: string;
  lastValidated: string | null;
  createdAt: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const [credentials, setCredentials] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [collectingData, setCollectingData] = useState<string | null>(null);
  const [editingCredential, setEditingCredential] = useState<Credential | null>(null);

  // Form state
  const [provider, setProvider] = useState('aws');
  const [name, setName] = useState('');
  const [accessKeyId, setAccessKeyId] = useState('');
  const [secretAccessKey, setSecretAccessKey] = useState('');
  const [region, setRegion] = useState('us-east-1');
  const [regions, setRegions] = useState<string[]>([
    'us-east-1',
    'us-west-2',
    'eu-west-1',
    'ap-southeast-1',
    'ap-northeast-1'
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Authentication check
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
          router.push('/login');
        }
      } catch (error) {
        console.error('Auth check failed:', error);
        router.push('/login');
      }
    };
    checkAuth();
  }, [router]);

  // Load credentials
  useEffect(() => {
    loadCredentials();
  }, []);

  const loadCredentials = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/credentials');
      if (response.ok) {
        const data = await response.json();
        setCredentials(data.credentials || []);
      }
    } catch (error) {
      console.error('Failed to load credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider,
          name,
          credentials: {
            accessKeyId,
            secretAccessKey,
            region,
          },
          regions,
          services: ['ec2', 's3', 'rds', 'lambda', 'ebs'],
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to add credential');
      }

      const data = await response.json();

      // Reset form
      setShowAddForm(false);
      setName('');
      setAccessKeyId('');
      setSecretAccessKey('');
      setRegion('us-east-1');
      setRegions(['us-east-1', 'us-west-2']);

      // Reload credentials
      await loadCredentials();

      // Automatically start data collection
      await triggerDataCollection(data.credential.id);
    } catch (err: any) {
      setError(err.message || 'Failed to add credential');
    } finally {
      setSubmitting(false);
    }
  };

  const triggerDataCollection = async (credentialId: string) => {
    try {
      setCollectingData(credentialId);
      const response = await fetch('/api/collect-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ credentialId }),
      });

      if (!response.ok) {
        throw new Error('Failed to start data collection');
      }

      // Reload credentials after a short delay
      setTimeout(() => {
        loadCredentials();
        setCollectingData(null);
      }, 2000);
    } catch (err: any) {
      console.error('Data collection error:', err);
      setCollectingData(null);
    }
  };

  const handleEditCredential = (credential: Credential) => {
    setEditingCredential(credential);
    setName(credential.name);
    setProvider(credential.provider);
    setRegions(credential.regions);
    setShowAddForm(false);
  };

  const handleUpdateCredential = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCredential) return;

    setError('');
    setSubmitting(true);

    try {
      const response = await fetch(`/api/credentials/${editingCredential.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          regions,
          services: editingCredential.services,
          // Only include credentials if they were updated
          ...(accessKeyId && secretAccessKey && {
            credentials: {
              accessKeyId,
              secretAccessKey,
              region: region || regions[0],
            },
          }),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to update credential');
      }

      // Reset form
      setEditingCredential(null);
      setName('');
      setAccessKeyId('');
      setSecretAccessKey('');
      setRegion('us-east-1');
      setRegions(['us-east-1', 'us-west-2']);

      // Reload credentials
      await loadCredentials();
    } catch (err: any) {
      setError(err.message || 'Failed to update credential');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCredential = async (credentialId: string) => {
    if (!confirm('Are you sure you want to delete this credential? This will also delete all associated resources, costs, and recommendations.')) {
      return;
    }

    try {
      const response = await fetch(`/api/credentials/${credentialId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        await loadCredentials();
      } else {
        const data = await response.json();
        alert(`Failed to delete: ${data.error}`);
      }
    } catch (error) {
      console.error('Failed to delete credential:', error);
      alert('Failed to delete credential');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-background to-indigo-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <UserHeader />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl">
              <SettingsIcon className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-indigo-800 bg-clip-text text-transparent">
                Cloud Credentials
              </h1>
              <p className="text-muted-foreground">
                Manage your cloud provider credentials and settings
              </p>
            </div>
          </div>

          <Button
            onClick={() => setShowAddForm(!showAddForm)}
            className="bg-gradient-to-r from-indigo-500 to-indigo-600"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Credential
          </Button>
        </motion.div>

        {/* Edit Credential Form */}
        {editingCredential && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-white">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Key className="h-5 w-5 text-blue-600" />
                  <span>Edit Credential</span>
                </CardTitle>
                <CardDescription>
                  Update your cloud provider credential details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleUpdateCredential} className="space-y-4">
                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="edit-provider">Provider</Label>
                      <select
                        id="edit-provider"
                        value={provider}
                        disabled
                        className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-100"
                      >
                        <option value="aws">AWS</option>
                        <option value="azure">Azure</option>
                        <option value="gcp">GCP</option>
                      </select>
                      <p className="text-xs text-muted-foreground mt-1">
                        Provider cannot be changed
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="edit-name">Credential Name</Label>
                      <Input
                        id="edit-name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Production AWS Account"
                        required
                      />
                    </div>
                  </div>

                  {provider === 'aws' && (
                    <>
                      <div>
                        <Label htmlFor="edit-accessKeyId">Access Key ID (Optional)</Label>
                        <Input
                          id="edit-accessKeyId"
                          value={accessKeyId}
                          onChange={(e) => setAccessKeyId(e.target.value)}
                          placeholder="Leave blank to keep existing"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Only fill if you want to update the credentials
                        </p>
                      </div>

                      <div>
                        <Label htmlFor="edit-secretAccessKey">Secret Access Key (Optional)</Label>
                        <Input
                          id="edit-secretAccessKey"
                          type="password"
                          value={secretAccessKey}
                          onChange={(e) => setSecretAccessKey(e.target.value)}
                          placeholder="Leave blank to keep existing"
                        />
                      </div>

                      <div>
                        <Label htmlFor="edit-regions">Regions to Scan</Label>
                        <div className="text-xs text-muted-foreground mb-2">
                          Current: {regions.join(', ')}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Region management coming soon
                        </p>
                      </div>
                    </>
                  )}

                  <div className="flex items-center space-x-2 pt-4">
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="bg-gradient-to-r from-blue-500 to-blue-600"
                    >
                      {submitting ? 'Updating...' : 'Update Credential'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setEditingCredential(null);
                        setName('');
                        setAccessKeyId('');
                        setSecretAccessKey('');
                        setError('');
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Add Credential Form */}
        {showAddForm && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50 to-white">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Key className="h-5 w-5 text-indigo-600" />
                  <span>Add New Credential</span>
                </CardTitle>
                <CardDescription>
                  Enter your cloud provider credentials. They will be encrypted and stored securely.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddCredential} className="space-y-4">
                  {error && (
                    <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="provider">Provider</Label>
                      <select
                        id="provider"
                        value={provider}
                        onChange={(e) => setProvider(e.target.value)}
                        className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        <option value="aws">AWS</option>
                        <option value="azure">Azure</option>
                        <option value="gcp">GCP</option>
                      </select>
                    </div>

                    <div>
                      <Label htmlFor="name">Credential Name</Label>
                      <Input
                        id="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Production AWS Account"
                        required
                      />
                    </div>
                  </div>

                  {provider === 'aws' && (
                    <>
                      <div>
                        <Label htmlFor="accessKeyId">Access Key ID</Label>
                        <Input
                          id="accessKeyId"
                          value={accessKeyId}
                          onChange={(e) => setAccessKeyId(e.target.value)}
                          placeholder="AKIAIOSFODNN7EXAMPLE"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="secretAccessKey">Secret Access Key</Label>
                        <Input
                          id="secretAccessKey"
                          type="password"
                          value={secretAccessKey}
                          onChange={(e) => setSecretAccessKey(e.target.value)}
                          placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                          required
                        />
                      </div>

                      <div>
                        <Label htmlFor="region">Default Region</Label>
                        <select
                          id="region"
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg"
                        >
                          <option value="us-east-1">US East (N. Virginia)</option>
                          <option value="us-west-2">US West (Oregon)</option>
                          <option value="us-west-1">US West (N. California)</option>
                          <option value="eu-west-1">EU (Ireland)</option>
                          <option value="eu-central-1">EU (Frankfurt)</option>
                          <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                          <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                          <option value="ap-southeast-2">Asia Pacific (Sydney)</option>
                          <option value="ap-northeast-1">Asia Pacific (Tokyo)</option>
                          <option value="ca-central-1">Canada (Central)</option>
                        </select>
                      </div>

                      <div>
                        <Label htmlFor="regions-to-scan">Regions to Scan (will collect data from these regions)</Label>
                        <div className="text-xs text-muted-foreground mb-2">
                          Selected: {regions.join(', ')}
                        </div>
                      </div>
                    </>
                  )}

                  <div className="flex items-center space-x-2 pt-4">
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="bg-gradient-to-r from-indigo-500 to-indigo-600"
                    >
                      {submitting ? 'Adding...' : 'Add Credential'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowAddForm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Credentials List */}
        <div className="space-y-4">
          {loading ? (
            <Card>
              <CardContent className="p-12">
                <div className="flex flex-col items-center justify-center space-y-4">
                  <RefreshCw className="h-12 w-12 text-indigo-600 animate-spin" />
                  <p className="text-lg font-medium text-muted-foreground">
                    Loading credentials...
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : credentials.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="p-12">
                <div className="flex flex-col items-center justify-center space-y-4 text-center">
                  <Cloud className="h-16 w-16 text-muted-foreground" />
                  <h3 className="text-xl font-semibold">No Credentials Yet</h3>
                  <p className="text-muted-foreground max-w-md">
                    Add your cloud provider credentials to start collecting resources, costs,
                    and optimization recommendations.
                  </p>
                  <Button
                    onClick={() => setShowAddForm(true)}
                    className="bg-gradient-to-r from-indigo-500 to-indigo-600 mt-4"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Credential
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            credentials.map((cred, index) => (
              <motion.div
                key={cred.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-all">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg">
                          {cred.provider === 'aws' && <Cloud className="h-6 w-6 text-white" />}
                          {cred.provider === 'azure' && <Server className="h-6 w-6 text-white" />}
                          {cred.provider === 'gcp' && <Globe className="h-6 w-6 text-white" />}
                        </div>
                        <div>
                          <h3 className="font-semibold text-lg">{cred.name}</h3>
                          <div className="flex items-center space-x-3 mt-1">
                            <Badge variant="outline" className="uppercase">
                              {cred.provider}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              {cred.regions.join(', ')}
                            </span>
                            {cred.status === 'active' ? (
                              <div className="flex items-center space-x-1 text-green-600">
                                <CheckCircle className="h-4 w-4" />
                                <span className="text-xs font-medium">Active</span>
                              </div>
                            ) : (
                              <div className="flex items-center space-x-1 text-red-600">
                                <AlertCircle className="h-4 w-4" />
                                <span className="text-xs font-medium">Inactive</span>
                              </div>
                            )}
                          </div>
                          {cred.lastValidated && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Last validated:{' '}
                              {new Date(cred.lastValidated).toLocaleString()}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {collectingData === cred.id ? (
                          <Button disabled variant="outline" size="sm">
                            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            Collecting Data...
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => triggerDataCollection(cred.id)}
                          >
                            <RefreshCw className="h-4 w-4 mr-2" />
                            Collect Data
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/clouds/${cred.provider}`)}
                        >
                          View Dashboard
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditCredential(cred)}
                          className="text-blue-600 hover:text-blue-700"
                        >
                          <SettingsIcon className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteCredential(cred.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
