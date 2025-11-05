"use client"

import React, { useState, useMemo, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserHeader } from "@/components/UserHeader"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Area,
  AreaChart,
  ScatterChart,
  Scatter,
  ComposedChart
} from "recharts"
import {
  Cloud,
  Server,
  Database,
  HardDrive,
  Network,
  Zap,
  Shield,
  Globe,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  AlertTriangle,
  CheckCircle,
  Filter,
  Search,
  Calendar,
  MapPin,
  Clock,
  Cpu,
  MemoryStick,
  Activity,
  Settings,
  Download,
  RefreshCw,
  Heart,
  Sparkles,
  Brain,
  Container,
  Code,
  Workflow,
  ArrowLeft,
  ChevronDown
} from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"

// Service icon mapping for GCP
const gcpServiceIcons: Record<string, any> = {
  'gcp_compute_instance': Server,
  'gcp_disk': HardDrive,
  'gcp_vpc': Network,
  'gcp_static_ip': Globe,
  'gcp_storage_bucket': Database,
  'gcp_sql_instance': Database,
  'gcp_kubernetes_cluster': Container,
  'gcp_function': Zap,
  'gcp_cloud_run': Code,
}

// Vibrant color palette for GCP services
const GCP_COLORS = [
  '#4285F4', // Blue
  '#34A853', // Green
  '#FBBC04', // Yellow
  '#EA4335', // Red
  '#9AA0A6', // Gray
  '#0F9D58', // Dark Green
  '#FF6F00', // Orange
  '#7B1FA2', // Purple
  '#00ACC1', // Cyan
  '#FF5722', // Deep Orange
  '#8E24AA', // Deep Purple
  '#43A047', // Light Green
]

const RegionFilter = ({ regions, selectedRegion, onRegionChange }: {
  regions: any[]
  selectedRegion: string
  onRegionChange: (region: string) => void
}) => (
  <Select value={selectedRegion} onValueChange={onRegionChange}>
    <SelectTrigger className="w-64">
      <SelectValue placeholder="Select Region" />
    </SelectTrigger>
    <SelectContent>
      <SelectItem value="all">All Regions</SelectItem>
      {regions.map(region => (
        <SelectItem key={region.id} value={region.id}>
          <div className="flex items-center space-x-2">
            <MapPin className="h-3 w-3" />
            <span>{region.name}</span>
          </div>
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
)

const GCPServiceDonutChart = ({ data }: { data: any[] }) => {
  const hasCostData = data.some(d => d.cost > 0)
  const chartDataKey = hasCostData ? "cost" : "count"
  const displayData = data.filter(d => d.count > 0)

  if (displayData.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px]">
        <p className="text-sm text-muted-foreground">No services found</p>
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={displayData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={120}
          paddingAngle={2}
          dataKey={chartDataKey}
        >
          {displayData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip
          content={({ active, payload }) => {
            if (active && payload && payload.length) {
              const data = payload[0].payload
              return (
                <div className="bg-white/95 backdrop-blur-sm p-3 rounded-lg shadow-lg border border-green-200">
                  <p className="font-medium text-sm">{data.name}</p>
                  <p className="text-xs text-muted-foreground">{data.count} resources</p>
                  {hasCostData && (
                    <p className="text-xs">Cost: <span className="font-semibold">${data.cost.toLocaleString()}</span></p>
                  )}
                </div>
              )
            }
            return null
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  )
}

const GCPRecommendationCard = ({ recommendation }: { recommendation: any }) => {
  const impactColors = {
    high: "from-red-100 to-red-50 border-red-200",
    medium: "from-yellow-100 to-yellow-50 border-yellow-200",
    low: "from-green-100 to-green-50 border-green-200"
  }

  const serviceIcons = {
    "Compute Engine": Server,
    "Cloud Storage": HardDrive,
    "Cloud SQL": Database,
    "GKE": Container
  }

  const ServiceIcon = serviceIcons[recommendation.service as keyof typeof serviceIcons] || Server

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, shadow: "lg" }}
    >
      <Card className={cn("border-l-4 hover:shadow-lg transition-all duration-300", impactColors[recommendation.impact])}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-green-400 to-green-600 text-white rounded-lg">
                <ServiceIcon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{recommendation.title}</h3>
                <p className="text-xs text-muted-foreground">{recommendation.service} • {recommendation.region}</p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs bg-green-50 border-green-200">
              {recommendation.confidence}% confidence
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
            {recommendation.description}
          </p>

          <div className="flex items-center justify-between mb-3">
            <div className="text-xs">
              <span className="text-muted-foreground">Timeline: </span>
              <span className="font-medium">{recommendation.timeline}</span>
            </div>
            <Badge className={cn("text-xs capitalize",
              recommendation.impact === "high" ? "bg-red-500" :
              recommendation.impact === "medium" ? "bg-yellow-500" : "bg-green-500"
            )}>
              {recommendation.impact} impact
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 text-xs">
              <div>
                <span className="text-muted-foreground">Current: </span>
                <span className="font-semibold">${recommendation.currentCost}/mo</span>
              </div>
              <div>
                <span className="text-muted-foreground">Projected: </span>
                <span className="font-semibold text-green-600">${recommendation.projectedCost}/mo</span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Badge className="bg-gradient-to-r from-green-500 to-green-600 text-xs">
                Save ${recommendation.savings}/mo
              </Badge>
              <Button size="sm" className="h-6 px-2 text-xs bg-gradient-to-r from-green-500 to-green-600">
                Apply 🚀
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

export default function GCPCloudPage() {
  const router = useRouter()
  const [selectedRegion, setSelectedRegion] = useState("all")
  const [selectedService, setSelectedService] = useState("all")
  const [expandedService, setExpandedService] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Real data from API
  const [resourcesData, setResourcesData] = useState<any>(null)
  const [costsData, setCostsData] = useState<any>(null)
  const [recommendationsData, setRecommendationsData] = useState<any>(null)
  const [allRegionsData, setAllRegionsData] = useState<any>(null)

  // Authentication check
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/me')
        if (!response.ok) {
          router.push('/login')
        }
      } catch (error) {
        console.error('Auth check failed:', error)
        router.push('/login')
      }
    }
    checkAuth()
  }, [])

  // Fetch all regions once on mount (for region dropdown)
  useEffect(() => {
    const fetchAllRegions = async () => {
      try {
        const response = await fetch('/api/gcp/resources')
        if (response.ok) {
          const data = await response.json()
          setAllRegionsData(data)
        }
      } catch (error) {
        console.error('Failed to fetch all regions:', error)
      }
    }
    fetchAllRegions()
  }, [])

  // Fetch real data from APIs
  const fetchData = async () => {
    try {
      setLoading(true)
      setError(null)

      // Build query parameters for filtering
      const params = new URLSearchParams()
      if (selectedRegion && selectedRegion !== 'all') {
        params.append('location', selectedRegion)
      }
      if (selectedService && selectedService !== 'all') {
        params.append('resourceType', selectedService)
      }

      const [resourcesRes, costsRes, recommendationsRes] = await Promise.all([
        fetch(`/api/gcp/resources?${params.toString()}`),
        fetch('/api/gcp/costs?view=current_month'),
        fetch('/api/gcp/recommendations')
      ])

      if (!resourcesRes.ok) {
        throw new Error('Failed to fetch resources')
      }

      const [resources, costs, recommendations] = await Promise.all([
        resourcesRes.json(),
        costsRes.ok ? costsRes.json() : { totalCost: 0 },
        recommendationsRes.ok ? recommendationsRes.json() : { recommendations: [] }
      ])

      console.log('GCP Resources API Response:', resources)
      console.log('Individual Resources:', resources?.resources?.slice(0, 5))

      setResourcesData(resources)
      setCostsData(costs)
      setRecommendationsData(recommendations)
    } catch (err: any) {
      console.error('Error fetching GCP data:', err)
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [selectedRegion, selectedService])

  // Sync function to trigger data collection
  const handleSync = async () => {
    try {
      setSyncing(true)

      // Get all GCP credentials
      const credsRes = await fetch('/api/credentials')
      if (!credsRes.ok) {
        throw new Error('Failed to fetch credentials')
      }

      const credsData = await credsRes.json()
      const gcpCredentials = credsData.credentials?.filter((c: any) => c.provider === 'gcp') || []

      if (gcpCredentials.length === 0) {
        alert('No GCP credentials found. Please add GCP credentials first.')
        return
      }

      // Trigger data collection for each GCP credential
      const collectionPromises = gcpCredentials.map((cred: any) =>
        fetch('/api/collect-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credentialId: cred.id })
        })
      )

      await Promise.all(collectionPromises)

      // Wait a bit for collection to start
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Refresh the data
      await fetchData()

      alert('Data collection started! The dashboard will refresh automatically.')
    } catch (error) {
      console.error('Sync failed:', error)
      alert('Failed to sync data. Please try again.')
    } finally {
      setSyncing(false)
    }
  }

  // Calculate real data from API responses
  const totalCost = useMemo(() => {
    if (!costsData) return 0
    return costsData.totalCost || 0
  }, [costsData])

  const totalResources = useMemo(() => {
    if (!resourcesData) return 0
    return resourcesData.summary?.totalResources || 0
  }, [resourcesData])

  const totalSavings = useMemo(() => {
    if (!recommendationsData) return 0
    return recommendationsData.summary?.totalSavings || 0
  }, [recommendationsData])

  // Get all available regions from unfiltered data (for dropdown)
  const allAvailableRegions = useMemo(() => {
    if (!allRegionsData?.summary?.byLocation) return []

    return Object.entries(allRegionsData.summary.byLocation).map(([regionId, data]: [string, any]) => ({
      id: regionId,
      name: regionId,
      resources: data.count,
      cost: data.cost
    }))
  }, [allRegionsData])

  // Get regions from filtered data (for display)
  const gcpRegionsFromData = useMemo(() => {
    if (!resourcesData?.summary?.byLocation) return []

    return Object.entries(resourcesData.summary.byLocation).map(([regionId, data]: [string, any]) => ({
      id: regionId,
      name: regionId,
      timezone: "UTC+0",
      resources: data.count,
      cost: data.cost,
      location: regionId
    }))
  }, [resourcesData])

  // Map resource types to display names
  const mapResourceTypeToServiceName = (resourceType: string): string => {
    const mapping: Record<string, string> = {
      'gcp_compute_instance': 'Compute Instance',
      'gcp_disk': 'Disk',
      'gcp_vpc': 'VPC Network',
      'gcp_static_ip': 'Static IP',
      'gcp_storage_bucket': 'Cloud Storage',
      'gcp_sql_instance': 'Cloud SQL',
      'gcp_kubernetes_cluster': 'GKE Cluster',
      'gcp_function': 'Cloud Functions',
      'gcp_cloud_run': 'Cloud Run',
    }
    return mapping[resourceType] || resourceType
  }

  // Get services from real data
  const gcpServicesFromData = useMemo(() => {
    if (!resourcesData?.summary?.byType) return []

    const services = Object.entries(resourcesData.summary.byType).map(([type, data]: [string, any], index) => {
      const serviceName = mapResourceTypeToServiceName(type)
      const costValue = typeof data.cost === 'number' ? data.cost : (data.cost ? parseFloat(data.cost) : 0)
      const icon = gcpServiceIcons[type] || Server

      return {
        name: serviceName,
        resourceType: type,
        count: data.count,
        cost: costValue,
        utilization: 0, // Not available from API
        color: GCP_COLORS[index % GCP_COLORS.length],
        icon: icon
      }
    })

    console.log('GCP Services Data:', services)
    console.log('Resource Data Summary:', resourcesData?.summary)

    return services
  }, [resourcesData])

  // Get recommendations from real data
  const gcpRecommendationsFromData = useMemo(() => {
    if (!recommendationsData?.recommendations) return []

    return recommendationsData.recommendations.map((rec: any) => ({
      id: rec.id,
      title: rec.title,
      service: rec.service || 'GCP',
      region: rec.resource?.region || 'N/A',
      description: rec.description,
      impact: rec.impact,
      effort: rec.effort || 'low',
      currentCost: rec.currentCost || 0,
      projectedCost: rec.projectedCost || 0,
      savings: rec.savings || 0,
      confidence: rec.confidence || 90,
      resources: rec.resource ? [rec.resource.id] : [],
      timeline: rec.status === 'pending' ? 'Immediate' : 'Scheduled'
    }))
  }, [recommendationsData])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-background to-green-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <UserHeader />
          <Card>
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <RefreshCw className="h-12 w-12 text-green-600 animate-spin" />
                <p className="text-lg font-medium text-muted-foreground">Loading GCP data...</p>
                <p className="text-sm text-muted-foreground">Fetching resources, costs, and recommendations</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-background to-green-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <UserHeader />
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <AlertTriangle className="h-12 w-12 text-red-600" />
                <p className="text-lg font-medium text-red-900">Failed to load GCP data</p>
                <p className="text-sm text-red-700">{error}</p>
                <Button
                  onClick={() => window.location.reload()}
                  className="bg-gradient-to-r from-green-500 to-green-600"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  // Empty state - no data collected yet
  if (!resourcesData?.resources?.length && totalCost === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-background to-green-50 p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <UserHeader />
          <Card className="border-green-200 bg-gradient-to-br from-green-50 to-green-100">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <Cloud className="h-16 w-16 text-green-600" />
                <h2 className="text-2xl font-bold text-green-900">No GCP Data Yet</h2>
                <p className="text-center text-green-700 max-w-md">
                  Connect your GCP account to start collecting resources, costs, and optimization recommendations.
                </p>
                <Button
                  onClick={() => router.push('/settings/credentials?returnTo=/clouds/gcp')}
                  className="bg-gradient-to-r from-green-500 to-green-600 mt-4"
                  size="lg"
                >
                  <Settings className="h-5 w-5 mr-2" />
                  Configure GCP Credentials
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-background to-green-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* User Header */}
        <UserHeader />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/finops/phase1')}
              className="flex items-center space-x-2 hover:bg-green-50"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Dashboard</span>
            </Button>
            <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
              <Cloud className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
                Google Cloud Management 🌟
              </h1>
              <p className="text-muted-foreground">Comprehensive resource discovery and intelligent optimization</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleSync}
              disabled={syncing}
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", syncing && "animate-spin")} />
              {syncing ? 'Syncing...' : 'Sync'}
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button
              className="bg-gradient-to-r from-green-500 to-green-600"
              onClick={() => router.push('/settings/credentials?returnTo=/clouds/gcp')}
            >
              <Settings className="h-4 w-4 mr-2" />
              Configure
            </Button>
          </div>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Filters:</span>
                </div>

                <RegionFilter
                  regions={allAvailableRegions}
                  selectedRegion={selectedRegion}
                  onRegionChange={setSelectedRegion}
                />

                <Select value={selectedService} onValueChange={setSelectedService}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder="Select Service" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Services</SelectItem>
                    {gcpServicesFromData.map(service => (
                      <SelectItem key={service.resourceType} value={service.resourceType}>
                        <div className="flex items-center space-x-2">
                          <service.icon className="h-3 w-3" />
                          <span>{service.name}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <div className="flex items-center space-x-2 ml-auto">
                  <span className="text-sm text-muted-foreground">
                    {totalResources} resources • ${totalCost.toLocaleString()} monthly
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Key Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-4 gap-4"
        >
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-800 font-medium">Monthly Spend</p>
                  <p className="text-2xl font-bold text-green-900">
                    ${totalCost.toLocaleString()}
                  </p>
                  <div className="flex items-center space-x-1 mt-1">
                    <TrendingUp className="h-3 w-3 text-blue-600" />
                    <span className="text-xs text-blue-600 font-medium">Real-time data</span>
                  </div>
                </div>
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-blue-800 font-medium">Total Resources</p>
                  <p className="text-2xl font-bold text-blue-900">{totalResources}</p>
                  <p className="text-xs text-blue-600">Across {gcpRegionsFromData.length} regions</p>
                </div>
                <Server className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-800 font-medium">AI Savings</p>
                  <p className="text-2xl font-bold text-purple-900">${totalSavings.toLocaleString()}</p>
                  <p className="text-xs text-purple-600">{gcpRecommendationsFromData.length} recommendations</p>
                </div>
                <Brain className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-orange-800 font-medium">Services</p>
                  <p className="text-2xl font-bold text-orange-900">{gcpServicesFromData.length}</p>
                  <p className="text-xs text-orange-600">Active service types</p>
                </div>
                <Activity className="h-8 w-8 text-orange-600" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content Tabs */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="costs">Cost Analysis</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Service Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Server className="h-5 w-5 text-green-600" />
                    <span>GCP Service Distribution</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <GCPServiceDonutChart data={gcpServicesFromData} />
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    {gcpServicesFromData.slice(0, 4).map((service, index) => (
                      <div key={service.name} className="flex items-center space-x-2 text-xs">
                        <div
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: service.color }}
                        />
                        <span>{service.name}: {service.count}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Regional Distribution */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Globe className="h-5 w-5 text-blue-600" />
                    <span>Regional Overview</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {gcpRegionsFromData.slice(0, 6).map((region, index) => (
                      <motion.div
                        key={region.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.1 }}
                        className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-green-50 transition-colors"
                      >
                        <div>
                          <div className="font-medium text-sm">{region.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {region.resources} resources
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-green-600">${region.cost.toLocaleString()}</div>
                          <div className="text-xs text-muted-foreground">monthly</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Resources Tab with Expandable Cards */}
          <TabsContent value="resources" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {gcpServicesFromData.map((service, index) => {
                const isExpanded = expandedService === service.name
                const serviceResources = resourcesData?.resources?.filter((res: any) =>
                  mapResourceTypeToServiceName(res.resourceType) === service.name
                ) || []

                return (
                  <motion.div
                    key={service.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className={isExpanded ? "md:col-span-2 lg:col-span-4" : ""}
                  >
                    <Card
                      className={cn(
                        "hover:shadow-lg transition-all duration-300 cursor-pointer group",
                        isExpanded && "ring-2 ring-green-400 shadow-xl"
                      )}
                      onClick={() => setExpandedService(isExpanded ? null : service.name)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div
                              className="p-2 rounded-lg text-white group-hover:scale-110 transition-transform"
                              style={{ backgroundColor: service.color }}
                            >
                              <service.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <h3 className="font-semibold text-sm">{service.name}</h3>
                              <p className="text-xs text-muted-foreground">{service.count} resources</p>
                            </div>
                          </div>
                          <motion.div
                            animate={{ rotate: isExpanded ? 180 : 0 }}
                            transition={{ duration: 0.3 }}
                          >
                            <ChevronDown className="h-4 w-4 text-muted-foreground" />
                          </motion.div>
                        </div>

                        <div className="space-y-2">
                          <div className="text-right">
                            <div className="text-lg font-bold text-green-600">
                              ${service.cost.toLocaleString()}
                            </div>
                            <div className="text-xs text-muted-foreground">monthly cost</div>
                          </div>
                        </div>

                        {/* Expanded Details - Individual Resources */}
                        {isExpanded && serviceResources.length > 0 && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 pt-4 border-t"
                          >
                            <p className="text-sm font-semibold text-muted-foreground mb-3">
                              {service.name} Resources ({serviceResources.length}):
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-96 overflow-y-auto">
                              {serviceResources.map((res: any, idx: number) => (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, scale: 0.95 }}
                                  animate={{ opacity: 1, scale: 1 }}
                                  transition={{ delay: idx * 0.05 }}
                                  className="p-3 bg-muted/40 rounded-lg border hover:border-green-300 hover:bg-muted/60 transition-colors"
                                >
                                  <div className="space-y-2">
                                    <div className="flex items-start justify-between">
                                      <div className="flex-1 min-w-0">
                                        <p className="font-mono text-xs font-semibold text-green-600 truncate" title={res.name || res.resourceId}>
                                          {res.name || res.resourceId}
                                        </p>
                                        <p className="text-xs text-muted-foreground truncate">
                                          {res.resourceType}
                                        </p>
                                      </div>
                                      <Badge variant="outline" className="text-xs shrink-0 ml-2">
                                        {res.state}
                                      </Badge>
                                    </div>

                                    <div className="flex items-center justify-between">
                                      <div className="text-xs">
                                        <MapPin className="h-3 w-3 inline mr-1 text-muted-foreground" />
                                        <span className="text-muted-foreground">{res.location || res.region}</span>
                                      </div>
                                    </div>

                                    <div className="flex items-center justify-between pt-2 border-t">
                                      <span className="text-sm font-bold text-green-600">
                                        ${typeof res.monthlyCost === 'number' ? res.monthlyCost.toFixed(2) : (res.monthlyCost ? parseFloat(res.monthlyCost).toFixed(2) : '0.00')}/mo
                                      </span>
                                      {res.optimizationScore !== null && res.optimizationScore !== undefined && (
                                        <Badge variant="secondary" className="text-xs">
                                          Score: {res.optimizationScore}%
                                        </Badge>
                                      )}
                                    </div>

                                    {res.tags && Object.keys(res.tags).length > 0 && (
                                      <div className="flex flex-wrap gap-1 pt-2">
                                        {Object.entries(res.tags).slice(0, 2).map(([key, value]: [string, any]) => (
                                          <Badge key={key} variant="secondary" className="text-xs">
                                            {key}: {value}
                                          </Badge>
                                        ))}
                                        {Object.keys(res.tags).length > 2 && (
                                          <Badge variant="secondary" className="text-xs">
                                            +{Object.keys(res.tags).length - 2} more
                                          </Badge>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </motion.div>
                              ))}
                            </div>
                            <p className="text-xs text-center text-muted-foreground mt-3 pt-3 border-t">
                              Click card again to collapse
                            </p>
                          </motion.div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                )
              })}
            </div>
          </TabsContent>

          {/* Cost Analysis Tab */}
          <TabsContent value="costs" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <span>Cost Summary</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                    <span className="font-medium">Current Monthly Spend</span>
                    <span className="font-bold text-green-600">${totalCost.toLocaleString()}</span>
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-semibold text-sm">Cost by Service</h3>
                    {gcpServicesFromData.map((service, index) => (
                      <div key={service.name} className="flex items-center justify-between p-2 bg-muted/30 rounded">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: service.color }} />
                          <span className="text-sm">{service.name}</span>
                        </div>
                        <span className="font-semibold text-sm">${service.cost.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Brain className="h-5 w-5 text-purple-600" />
                  <span>AI-Powered Recommendations</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {gcpRecommendationsFromData.length > 0 ? (
                  <div className="space-y-4">
                    {gcpRecommendationsFromData.map((rec, index) => (
                      <motion.div
                        key={rec.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <GCPRecommendationCard recommendation={rec} />
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground">No optimization recommendations at this time</p>
                    <p className="text-xs text-muted-foreground mt-2">Your GCP resources are well optimized!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="text-center py-6">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-100 to-green-200 rounded-full border border-green-300">
            <Heart className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-800">
              Google Cloud Management - Powered by real-time data 💚
            </span>
            <Sparkles className="h-4 w-4 text-green-600" />
          </div>
        </div>
      </div>
    </div>
  )
}
