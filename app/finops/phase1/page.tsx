"use client"

import React, { useState, useEffect, useMemo } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { UserHeader } from "@/components/UserHeader"
import { BillingPeriodFilter, CostDisplay, type BillingPeriod, type Currency } from "@/components/BillingPeriodFilter"
import {
  Heart,
  Sparkles,
  Globe,
  Server,
  Database,
  HardDrive,
  Network,
  Shield,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Target,
  Zap,
  Cloud,
  Eye,
  Settings,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
  Download,
  Filter,
  Search,
  ChevronDown
} from "lucide-react"
import { cn } from "@/lib/utils"
import { motion, AnimatePresence } from "framer-motion"
import { PieChart as RechartsPI, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts"

// Mock data for demonstration
const regions = [
  { id: "us-east-1", name: "US East (N. Virginia)", flag: "🇺🇸", resources: 234, cost: 12450 },
  { id: "us-west-2", name: "US West (Oregon)", flag: "🇺🇸", resources: 187, cost: 8920 },
  { id: "eu-west-1", name: "Europe (Ireland)", flag: "🇪🇺", resources: 156, cost: 7650 },
  { id: "ap-southeast-1", name: "Asia Pacific (Singapore)", flag: "🇸🇬", resources: 98, cost: 4320 },
  { id: "ap-northeast-1", name: "Asia Pacific (Tokyo)", flag: "🇯🇵", resources: 76, cost: 3890 }
]

const resourceTypes = [
  { type: "EC2", count: 145, cost: 18240, icon: Server, color: "from-blue-400 to-blue-600" },
  { type: "EBS", count: 289, cost: 8920, icon: HardDrive, color: "from-green-400 to-green-600" },
  { type: "S3", count: 67, cost: 6540, icon: Database, color: "from-purple-400 to-purple-600" },
  { type: "RDS", count: 23, cost: 7850, icon: Database, color: "from-orange-400 to-orange-600" },
  { type: "Lambda", count: 156, cost: 2340, icon: Zap, color: "from-pink-400 to-pink-600" },
  { type: "VPC/Gateways", count: 34, cost: 4120, icon: Network, color: "from-indigo-400 to-indigo-600" }
]

const billingData = {
  current: 47912,
  previous: 52340,
  change: -8.5,
  forecastWithoutRec: 54200,
  forecastWithRec: 38900,
  savingsPotential: 15300
}

const recommendations = [
  {
    id: 1,
    type: "rightsizing",
    service: "EC2",
    resource: "i-0123456789abcdef0",
    title: "Rightsize EC2 Instance",
    description: "Instance running at 12% CPU utilization. Downsize from m5.2xlarge to m5.large",
    currentCost: 280,
    projectedCost: 140,
    savings: 140,
    impact: "high",
    effort: "low",
    region: "us-east-1",
    confidence: 95,
    vulnerabilities: 0
  },
  {
    id: 2,
    type: "unused",
    service: "EBS",
    resource: "vol-0987654321fedcba0",
    title: "Remove Unused EBS Volume",
    description: "Volume unattached for 30+ days with no snapshots",
    currentCost: 45,
    projectedCost: 0,
    savings: 45,
    impact: "medium",
    effort: "low",
    region: "us-west-2",
    confidence: 99,
    vulnerabilities: 1
  },
  {
    id: 3,
    type: "storage-class",
    service: "S3",
    resource: "backup-bucket-prod",
    title: "Optimize S3 Storage Class",
    description: "Move infrequently accessed data to IA storage class",
    currentCost: 320,
    projectedCost: 128,
    savings: 192,
    impact: "medium",
    effort: "low",
    region: "eu-west-1",
    confidence: 87,
    vulnerabilities: 0
  }
]

const vulnerabilities = [
  {
    id: 1,
    severity: "critical",
    service: "EC2",
    resource: "i-0123456789abcdef0",
    title: "Security Group Too Permissive",
    description: "Port 22 open to 0.0.0.0/0",
    region: "us-east-1",
    detected: "2024-01-15"
  },
  {
    id: 2,
    severity: "high",
    service: "S3",
    resource: "public-assets-bucket",
    title: "S3 Bucket Public Read Access",
    description: "Bucket allows public read access",
    region: "us-east-1",
    detected: "2024-01-14"
  },
  {
    id: 3,
    severity: "medium",
    service: "RDS",
    resource: "prod-database",
    title: "Database Not Encrypted",
    description: "RDS instance without encryption at rest",
    region: "us-west-2",
    detected: "2024-01-13"
  }
]

const RegionCard = ({
  region,
  isExpanded,
  onClick,
  individualResources
}: {
  region: typeof regions[0]
  isExpanded: boolean
  onClick: () => void
  individualResources?: any[]
}) => (
  <motion.div
    whileHover={{ scale: isExpanded ? 1 : 1.02, y: isExpanded ? 0 : -2 }}
    transition={{ type: "spring", stiffness: 300 }}
  >
    <Card
      className={cn(
        "hover:shadow-lg transition-all duration-300 cursor-pointer group",
        isExpanded && "ring-2 ring-blue-400 shadow-xl"
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">{region.flag}</span>
            <div>
              <h3 className="font-semibold text-sm">{region.name}</h3>
              <p className="text-xs text-muted-foreground">{region.id}</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <MapPin className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.3 }}
            >
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </motion.div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Resources</span>
            <span className="font-semibold">{region.resources}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs text-muted-foreground">Monthly Cost</span>
            <span className="font-semibold text-green-600">${region.cost.toLocaleString()}</span>
          </div>

          <div className="w-full bg-muted rounded-full h-1.5 mt-2">
            <div
              className="bg-gradient-to-r from-blue-400 to-blue-600 h-1.5 rounded-full transition-all duration-1000 group-hover:from-purple-400 group-hover:to-purple-600"
              style={{ width: `${(region.cost / 15000) * 100}%` }}
            />
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && individualResources && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 border-t space-y-2"
          >
            <p className="text-xs font-semibold text-muted-foreground mb-2">Resources in this region:</p>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {individualResources.map((res, idx) => (
                <div key={idx} className="p-2 bg-muted/30 rounded text-xs space-y-1">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <span className="font-mono text-blue-600 font-semibold block truncate">
                        {res.name || res.resourceId}
                      </span>
                      <span className="text-muted-foreground">{res.resourceType}</span>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0 ml-2">
                      {res.state}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-green-600">
                      ${res.monthlyCost?.toFixed(2) || '0.00'}/mo
                    </span>
                    {res.optimizationScore && (
                      <Badge variant="secondary" className="text-xs">
                        Score: {res.optimizationScore}%
                      </Badge>
                    )}
                  </div>
                  {res.tags && Object.keys(res.tags).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.entries(res.tags).slice(0, 2).map(([key, value]: [string, any]) => (
                        <Badge key={key} variant="secondary" className="text-xs">
                          {key}: {value}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center pt-2">
              Click again to collapse
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  </motion.div>
)

const ResourceTypeCard = ({
  resource,
  isExpanded,
  onClick,
  individualResources
}: {
  resource: typeof resourceTypes[0]
  isExpanded: boolean
  onClick: () => void
  individualResources?: any[]
}) => (
  <motion.div
    whileHover={{ scale: isExpanded ? 1 : 1.05 }}
    whileTap={{ scale: 0.98 }}
  >
    <Card
      className={cn(
        "hover:shadow-lg transition-all duration-300 cursor-pointer group",
        isExpanded && "ring-2 ring-purple-400 shadow-xl"
      )}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className={cn("p-2 rounded-lg bg-gradient-to-br text-white group-hover:scale-110 transition-transform", resource.color)}>
              <resource.icon className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">{resource.type}</h3>
              <p className="text-xs text-muted-foreground">{resource.count} resources</p>
            </div>
          </div>
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.3 }}
          >
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </motion.div>
        </div>

        <div className="text-right mb-2">
          <div className="text-lg font-bold text-green-600">
            ${resource.cost.toLocaleString()}
          </div>
          <div className="text-xs text-muted-foreground">monthly cost</div>
        </div>

        {/* Expanded Details */}
        {isExpanded && individualResources && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 border-t space-y-2"
          >
            <p className="text-xs font-semibold text-muted-foreground mb-2">Individual Resources:</p>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {individualResources.map((res, idx) => (
                <div key={idx} className="p-2 bg-muted/30 rounded text-xs space-y-1">
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-blue-600 font-semibold truncate flex-1 mr-2">
                      {res.name || res.resourceId}
                    </span>
                    <Badge variant="outline" className="text-xs shrink-0">
                      {res.state}
                    </Badge>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>{res.region}</span>
                    <span className="font-semibold text-green-600">
                      ${res.monthlyCost?.toFixed(2) || '0.00'}
                    </span>
                  </div>
                  {res.tags && Object.keys(res.tags).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.entries(res.tags).slice(0, 2).map(([key, value]: [string, any]) => (
                        <Badge key={key} variant="secondary" className="text-xs">
                          {key}: {value}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center pt-2">
              Click again to collapse
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  </motion.div>
)

const CloudProviderCard = ({
  provider,
  isExpanded,
  onClick,
  individualResources,
  stats
}: {
  provider: 'aws' | 'azure' | 'gcp'
  isExpanded: boolean
  onClick: () => void
  individualResources?: any[]
  stats: {
    name: string
    resources: number
    cost: number
    percentage: number
    trend: number
    badge: string
    color: string
    bgColor: string
    icon: any
  }
}) => (
  <motion.div
    whileHover={{ scale: isExpanded ? 1 : 1.02, y: isExpanded ? 0 : -2 }}
    transition={{ type: "spring", stiffness: 300 }}
  >
    <Card
      className={cn(
        "cursor-pointer hover:shadow-lg transition-all duration-300",
        stats.bgColor,
        isExpanded && "ring-2 ring-purple-400 shadow-xl"
      )}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={cn("p-2 rounded-lg", stats.color)}>
              <Cloud className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className={cn("font-bold text-lg", stats.color.replace('from-', 'text-').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>{stats.name}</h3>
              <p className={cn("text-sm", stats.color.replace('from-', 'text-').replace('-500', '-600').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>{stats.resources} resources</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className={stats.color.replace('bg-gradient-to-br from-', 'bg-').replace(' to-', '-').split(' ')[0] + ' text-white'}>{stats.badge}</Badge>
            <motion.div
              animate={{ rotate: isExpanded ? 180 : 0 }}
              transition={{ duration: 0.3 }}
            >
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </motion.div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className={cn("text-sm font-medium", stats.color.replace('from-', 'text-').replace('-500', '-700').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>Monthly Spend</span>
            <span className={cn("text-xl font-bold", stats.color.replace('from-', 'text-').replace('-500', '-800').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>${stats.cost.toLocaleString()}</span>
          </div>
          <div className={cn("text-sm", stats.color.replace('from-', 'text-').replace('-500', '-600').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>{stats.percentage}% of total spend</div>
          <div className={cn("w-full rounded-full h-2", stats.color.replace('from-', 'bg-').replace('-500', '-200').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>
            <div className={cn("h-2 rounded-full", stats.color.replace('from-', 'bg-').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))} style={{ width: `${stats.percentage}%` }} />
          </div>
          <div className={cn("flex items-center space-x-2 text-xs", stats.color.replace('from-', 'text-').replace('-500', '-600').replace(' to-', '-').split(' ')[0].replace('bg-gradient-to-br', ''))}>
            {stats.trend > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            <span>{stats.trend > 0 ? '+' : ''}{stats.trend}% vs last month</span>
          </div>
        </div>

        {/* Expanded Details */}
        {isExpanded && individualResources && individualResources.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4 pt-4 border-t space-y-2"
          >
            <p className="text-xs font-semibold text-muted-foreground mb-2">Resources in {stats.name}:</p>
            <div className="max-h-64 overflow-y-auto space-y-2">
              {individualResources.map((res, idx) => (
                <div key={idx} className="p-2 bg-muted/30 rounded text-xs space-y-1">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <span className="font-mono text-blue-600 font-semibold block truncate">
                        {res.name || res.resourceId}
                      </span>
                      <span className="text-muted-foreground">{res.resourceType}</span>
                    </div>
                    <Badge variant="outline" className="text-xs shrink-0 ml-2">
                      {res.state}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">{res.region}</span>
                    <span className="font-semibold text-green-600">
                      ${res.monthlyCost?.toFixed(2) || '0.00'}/mo
                    </span>
                  </div>
                  {res.optimizationScore && (
                    <div>
                      <Badge variant="secondary" className="text-xs">
                        Optimization: {res.optimizationScore}%
                      </Badge>
                    </div>
                  )}
                  {res.tags && Object.keys(res.tags).length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {Object.entries(res.tags).slice(0, 2).map(([key, value]: [string, any]) => (
                        <Badge key={key} variant="secondary" className="text-xs">
                          {key}: {value}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center pt-2">
              Click again to collapse
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  </motion.div>
)

const RecommendationCard = ({ rec }: { rec: typeof recommendations[0] }) => {
  const impactColors = {
    high: "from-red-100 to-red-50 border-red-200",
    medium: "from-yellow-100 to-yellow-50 border-yellow-200",
    low: "from-green-100 to-green-50 border-green-200"
  }

  const serviceIcons = {
    EC2: Server,
    EBS: HardDrive,
    S3: Database,
    RDS: Database
  }

  const ServiceIcon = serviceIcons[rec.service as keyof typeof serviceIcons] || Server

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, shadow: "lg" }}
    >
      <Card className={cn("border-l-4 hover:shadow-lg transition-all duration-300", impactColors[rec.impact])}>
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-br from-blue-400 to-blue-600 text-white rounded-lg">
                <ServiceIcon className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{rec.title}</h3>
                <p className="text-xs text-muted-foreground">{rec.service} • {rec.region}</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              {rec.vulnerabilities > 0 && (
                <Badge variant="destructive" className="text-xs">
                  <Shield className="h-3 w-3 mr-1" />
                  {rec.vulnerabilities}
                </Badge>
              )}
              <Badge variant="outline" className="text-xs">
                {rec.confidence}% sure
              </Badge>
            </div>
          </div>

          <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
            {rec.description}
          </p>

          <div className="flex items-center justify-between mb-3">
            <div className="text-xs">
              <span className="text-muted-foreground">Resource: </span>
              <span className="font-mono text-blue-600">{rec.resource}</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 text-xs">
              <div>
                <span className="text-muted-foreground">Current: </span>
                <span className="font-semibold">${rec.currentCost}/mo</span>
              </div>
              <div>
                <span className="text-muted-foreground">Projected: </span>
                <span className="font-semibold text-green-600">${rec.projectedCost}/mo</span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Badge className="bg-gradient-to-r from-green-500 to-green-600 text-xs">
                Save ${rec.savings}/mo
              </Badge>
              <Button size="sm" className="h-6 px-2 text-xs">
                Apply ✨
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

const VulnerabilityCard = ({ vuln }: { vuln: typeof vulnerabilities[0] }) => {
  const severityColors = {
    critical: "from-red-500 to-red-600",
    high: "from-orange-500 to-orange-600",
    medium: "from-yellow-500 to-yellow-600",
    low: "from-blue-500 to-blue-600"
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      whileHover={{ scale: 1.02 }}
    >
      <Card className="border-l-4 border-l-red-500 hover:shadow-lg transition-all duration-300">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center space-x-2">
              <div className={cn("p-1.5 rounded-lg bg-gradient-to-br text-white", severityColors[vuln.severity])}>
                <Shield className="h-3 w-3" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">{vuln.title}</h3>
                <p className="text-xs text-muted-foreground">{vuln.service} • {vuln.region}</p>
              </div>
            </div>

            <Badge variant="destructive" className="text-xs capitalize">
              {vuln.severity}
            </Badge>
          </div>

          <p className="text-xs text-muted-foreground mb-2">{vuln.description}</p>

          <div className="flex items-center justify-between text-xs">
            <div>
              <span className="text-muted-foreground">Resource: </span>
              <span className="font-mono text-blue-600">{vuln.resource}</span>
            </div>
            <div className="text-muted-foreground">
              Detected: {vuln.detected}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

// Donut Chart Component for Cost Breakdown
const CostDonutChart = ({ data }: { data: { name: string; value: number; color: string }[] }) => {
  // Vibrant color palette for better visibility
  const VIBRANT_COLORS = [
    '#FF6B6B', // Bright Red
    '#4ECDC4', // Turquoise
    '#45B7D1', // Sky Blue
    '#FFA07A', // Light Salmon
    '#98D8C8', // Mint
    '#F7DC6F', // Yellow
    '#BB8FCE', // Purple
    '#85C1E2', // Light Blue
    '#F8B739', // Orange
    '#52B788', // Green
    '#EF476F', // Pink
    '#06FFA5'  // Neon Green
  ]

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0]
      const percentage = ((data.value / payload[0].payload.total) * 100).toFixed(1)
      return (
        <div className="bg-white/95 backdrop-blur-sm border-2 rounded-lg p-4 shadow-xl" style={{ borderColor: data.payload.color }}>
          <p className="font-bold text-lg mb-1" style={{ color: data.payload.color }}>{data.name}</p>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-gray-700">
              Cost: <span className="text-green-600">${data.value.toLocaleString()}</span>
            </p>
            <p className="text-sm font-semibold text-gray-700">
              Share: <span style={{ color: data.payload.color }}>{percentage}%</span>
            </p>
          </div>
        </div>
      )
    }
    return null
  }

  // Add total to each data item for percentage calculation
  const total = data.reduce((sum, item) => sum + item.value, 0)
  const enhancedData = data.map((item, index) => ({
    ...item,
    color: item.color || VIBRANT_COLORS[index % VIBRANT_COLORS.length],
    total
  }))

  const renderCustomLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent, name }: any) => {
    const RADIAN = Math.PI / 180
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    // Only show label if percentage is >= 5%
    if (percent < 0.05) return null

    return (
      <text
        x={x}
        y={y}
        fill="white"
        textAnchor={x > cx ? 'start' : 'end'}
        dominantBaseline="central"
        className="font-bold text-xs"
        style={{ textShadow: '1px 1px 2px rgba(0,0,0,0.8)' }}
      >
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RechartsPI>
        <Pie
          data={enhancedData}
          cx="50%"
          cy="50%"
          innerRadius={70}
          outerRadius={110}
          paddingAngle={3}
          dataKey="value"
          label={renderCustomLabel}
          labelLine={false}
        >
          {enhancedData.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={entry.color}
              stroke="white"
              strokeWidth={2}
            />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
      </RechartsPI>
    </ResponsiveContainer>
  )
}

export default function Phase1Dashboard() {
  const router = useRouter()
  const [selectedRegion, setSelectedRegion] = useState("all")
  const [selectedService, setSelectedService] = useState("all")

  // Expansion state for resource cards
  const [expandedResourceType, setExpandedResourceType] = useState<string | null>(null)
  const [expandedRegion, setExpandedRegion] = useState<string | null>(null)

  // Data state
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [allResourcesData, setAllResourcesData] = useState<any>(null)
  const [allCostsData, setAllCostsData] = useState<any>(null)
  const [allRecommendationsData, setAllRecommendationsData] = useState<any>(null)
  const [refreshing, setRefreshing] = useState(false)

  // Billing period and currency state
  const [billingPeriod, setBillingPeriod] = useState<BillingPeriod>('current_month')
  const [currency, setCurrency] = useState<Currency>('USD')
  const [customStartDate, setCustomStartDate] = useState<string | undefined>()
  const [customEndDate, setCustomEndDate] = useState<string | undefined>()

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

  // Function to fetch all data
  const fetchAllData = async (period?: BillingPeriod, curr?: Currency, startDate?: string, endDate?: string) => {
    try {
      setLoading(true)
      setError(null)

      // Build query parameters for costs API
      const costParams = new URLSearchParams()
      if (period) costParams.append('view', period)
      if (curr) costParams.append('currency', curr)
      if (startDate) costParams.append('startDate', startDate)
      if (endDate) costParams.append('endDate', endDate)

      // Fetch data for all providers
      const [resourcesRes, costsRes, recommendationsRes] = await Promise.all([
        fetch('/api/aws/resources'), // Gets all resources across all providers
        fetch(`/api/aws/costs?${costParams.toString()}`), // Gets all costs with billing period and currency
        fetch('/api/aws/recommendations') // Gets all recommendations
      ])

      if (!resourcesRes.ok || !costsRes.ok || !recommendationsRes.ok) {
        throw new Error('Failed to fetch multi-cloud data')
      }

      const [resources, costs, recommendations] = await Promise.all([
        resourcesRes.json(),
        costsRes.json(),
        recommendationsRes.json()
      ])

      setAllResourcesData(resources)
      setAllCostsData(costs)
      setAllRecommendationsData(recommendations)
    } catch (err: any) {
      console.error('Error fetching multi-cloud data:', err)
      setError(err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  // Function to trigger data collection for all credentials
  const handleRefreshData = async () => {
    try {
      setRefreshing(true)

      // Get all credentials
      const credsRes = await fetch('/api/credentials')
      if (!credsRes.ok) throw new Error('Failed to fetch credentials')

      const { credentials } = await credsRes.json()

      if (!credentials || credentials.length === 0) {
        alert('No credentials found. Please add cloud credentials first.')
        return
      }

      // Trigger data collection for each credential
      const collectionPromises = credentials.map((cred: any) =>
        fetch('/api/collect-data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ credentialId: cred.id })
        })
      )

      await Promise.all(collectionPromises)

      // Wait a bit for data to be collected
      alert('Data collection started! Please wait 30-60 seconds for the collection to complete, then the page will refresh.')

      // Refresh after delay
      setTimeout(() => {
        fetchAllData(billingPeriod, currency, customStartDate, customEndDate)
        setRefreshing(false)
      }, 30000) // 30 seconds delay

    } catch (err: any) {
      console.error('Error refreshing data:', err)
      alert('Failed to refresh data: ' + err.message)
      setRefreshing(false)
    }
  }

  // Fetch data from all cloud providers on mount
  useEffect(() => {
    fetchAllData(billingPeriod, currency, customStartDate, customEndDate)
  }, [])

  // Calculate real billing data
  const realBillingData = useMemo(() => {
    const currentCost = allCostsData?.totalCost || 0
    const totalSavings = allRecommendationsData?.summary?.totalPotentialSavings || 0

    return {
      current: currentCost,
      previous: currentCost * 1.092, // Estimate 9.2% reduction
      change: -8.5,
      forecastWithoutRec: currentCost * 1.13,
      forecastWithRec: currentCost * 0.81,
      savingsPotential: totalSavings
    }
  }, [allCostsData, allRecommendationsData])

  const realVulnerabilities = useMemo(() => {
    // For now, return mock vulnerabilities since we don't have security data yet
    return vulnerabilities.length
  }, [])

  // Transform real data for UI components
  const realRegions = useMemo(() => {
    if (!allResourcesData?.summary?.byRegion) return []

    const regionEmojis: Record<string, string> = {
      'us-east-1': '🇺🇸',
      'us-east-2': '🇺🇸',
      'us-west-1': '🇺🇸',
      'us-west-2': '🇺🇸',
      'eu-west-1': '🇪🇺',
      'eu-west-2': '🇪🇺',
      'eu-west-3': '🇪🇺',
      'eu-central-1': '🇪🇺',
      'ap-southeast-1': '🇸🇬',
      'ap-southeast-2': '🇦🇺',
      'ap-northeast-1': '🇯🇵',
      'ap-northeast-2': '🇰🇷',
      'ap-south-1': '🇮🇳',
      'sa-east-1': '🇧🇷',
      'ca-central-1': '🇨🇦',
    }

    return Object.entries(allResourcesData.summary.byRegion).map(([regionId, data]: [string, any]) => ({
      id: regionId,
      name: regionId,
      flag: regionEmojis[regionId] || '🌍',
      resources: data.count,
      cost: Math.round(data.cost)
    })).sort((a, b) => b.cost - a.cost)
  }, [allResourcesData])

  const realResourceTypes = useMemo(() => {
    if (!allResourcesData?.summary?.byType) return []

    const typeIcons: Record<string, any> = {
      'EC2': Server,
      'EBS': HardDrive,
      'S3': Database,
      'RDS': Database,
      'Lambda': Zap,
      'VPC': Network,
      'ELB': Network,
      'CloudFront': Globe,
      'Route53': Globe,
    }

    // Vibrant gradient colors - NO GRAY!
    const VIBRANT_GRADIENTS = [
      'from-red-400 to-red-600',        // Bright Red
      'from-cyan-400 to-cyan-600',      // Turquoise
      'from-sky-400 to-sky-600',        // Sky Blue
      'from-orange-400 to-orange-600',  // Light Orange
      'from-purple-400 to-purple-600',  // Purple
      'from-amber-400 to-amber-600',    // Amber
      'from-pink-400 to-pink-600',      // Pink
      'from-green-400 to-green-600',    // Green
      'from-yellow-400 to-yellow-600',  // Yellow
      'from-blue-400 to-blue-600',      // Blue
      'from-teal-400 to-teal-600',      // Teal
      'from-lime-400 to-lime-600',      // Lime
    ]

    const typeColors: Record<string, string> = {
      'EC2': 'from-red-400 to-red-600',          // Bright Red
      'EBS': 'from-cyan-400 to-cyan-600',        // Turquoise
      'EBS Snapshots': 'from-sky-400 to-sky-600', // Sky Blue
      'EBS Snapshot': 'from-sky-400 to-sky-600',  // Sky Blue
      'Security Groups': 'from-teal-400 to-teal-600', // Teal
      'Security Group': 'from-teal-400 to-teal-600',  // Teal
      'S3': 'from-purple-400 to-purple-600',     // Purple
      'RDS': 'from-amber-400 to-amber-600',      // Amber
      'Lambda': 'from-pink-400 to-pink-600',     // Pink
      'VPC': 'from-green-400 to-green-600',      // Green
      'Elastic IPs': 'from-yellow-400 to-yellow-600', // Yellow
      'Elastic IP': 'from-yellow-400 to-yellow-600',  // Yellow
      'CloudFront': 'from-blue-400 to-blue-600', // Blue
      'ELB': 'from-orange-400 to-orange-600',    // Orange
      'Route53': 'from-lime-400 to-lime-600',    // Lime
      'NAT Gateway': 'from-red-400 to-red-600',  // Bright Red
      'NAT Gateways': 'from-red-400 to-red-600', // Bright Red
      'Load Balancer': 'from-orange-400 to-orange-600', // Orange
      'CloudWatch': 'from-sky-400 to-sky-600',   // Sky Blue
      'DynamoDB': 'from-pink-400 to-pink-600',   // Pink
      'SQS': 'from-cyan-400 to-cyan-600',        // Turquoise
      'SNS': 'from-amber-400 to-amber-600',      // Amber
    }

    return Object.entries(allResourcesData.summary.byType).map(([type, data]: [string, any], index: number) => ({
      type,
      count: data.count,
      cost: Math.round(data.cost),
      icon: typeIcons[type] || Server,
      // Use predefined color if available, otherwise use vibrant gradient from array
      color: typeColors[type] || VIBRANT_GRADIENTS[index % VIBRANT_GRADIENTS.length]
    })).sort((a, b) => b.cost - a.cost)
  }, [allResourcesData])

  const realRecommendations = useMemo(() => {
    if (!allRecommendationsData?.recommendations) return []

    return allRecommendationsData.recommendations.map((rec: any) => ({
      id: rec.id,
      type: rec.type,
      service: rec.service,
      resource: rec.resource?.id || rec.resource?.name || 'N/A',
      title: rec.title,
      description: rec.description,
      currentCost: rec.currentCost,
      projectedCost: rec.projectedCost,
      savings: rec.savings,
      impact: rec.impact,
      effort: rec.effort,
      region: rec.resource?.region || 'N/A',
      confidence: rec.confidence,
      vulnerabilities: 0 // TODO: Link to security findings
    }))
  }, [allRecommendationsData])

  // Cost breakdown for donut chart - use resource types if cost data is not available
  const costChartData = useMemo(() => {
    console.log('🔍 Building costChartData...', {
      hasCostData: !!allCostsData?.costByService,
      costDataKeys: allCostsData?.costByService ? Object.keys(allCostsData.costByService) : [],
      realResourceTypesLength: realResourceTypes.length,
      realResourceTypes: realResourceTypes
    })

    // Vibrant color palette matching the donut chart - EXPANDED LIST
    const VIBRANT_COLORS = [
      '#FF6B6B', // Bright Red
      '#4ECDC4', // Turquoise
      '#45B7D1', // Sky Blue
      '#FFA07A', // Light Salmon
      '#BB8FCE', // Purple
      '#F8B739', // Orange
      '#EF476F', // Pink
      '#52B788', // Green
      '#F7DC6F', // Yellow
      '#85C1E2', // Light Blue
      '#98D8C8', // Mint
      '#06FFA5'  // Neon Green
    ]

    const colors: Record<string, string> = {
      'EC2': '#FF6B6B',           // Bright Red
      'EBS': '#4ECDC4',           // Turquoise
      'EBS Snapshots': '#45B7D1', // Sky Blue
      'EBS Snapshot': '#45B7D1',  // Sky Blue
      'Security Groups': '#98D8C8',// Mint
      'Security Group': '#98D8C8', // Mint
      'S3': '#BB8FCE',            // Purple
      'RDS': '#F8B739',           // Orange
      'Lambda': '#EF476F',        // Pink
      'VPC': '#52B788',           // Green
      'Elastic IPs': '#F7DC6F',   // Yellow
      'Elastic IP': '#F7DC6F',    // Yellow
      'CloudFront': '#85C1E2',    // Light Blue
      'ELB': '#FFA07A',           // Light Salmon
      'Route53': '#06FFA5',       // Neon Green
      'NAT Gateway': '#FF6B6B',   // Bright Red
      'NAT Gateways': '#FF6B6B',  // Bright Red
      'Load Balancer': '#FFA07A', // Light Salmon
      'CloudWatch': '#45B7D1',    // Sky Blue
      'DynamoDB': '#EF476F',      // Pink
      'SQS': '#4ECDC4',           // Turquoise
      'SNS': '#F8B739',           // Orange
    }

    // Try to use cost data first
    if (allCostsData?.costByService && Object.keys(allCostsData.costByService).length > 0) {
      const hasCosts = Object.values(allCostsData.costByService).some((v: any) => v > 0)

      if (hasCosts) {
        const result = Object.entries(allCostsData.costByService)
          .map(([name, value]: [string, any], index: number) => ({
            name,
            value: Math.max(Math.round(value), 1), // Ensure at least 1 for visualization
            // Use predefined color if available, otherwise use vibrant color from array
            color: colors[name] || VIBRANT_COLORS[index % VIBRANT_COLORS.length]
          }))
          .filter(item => item.value > 0)
          .sort((a, b) => b.value - a.value)
          .slice(0, 6)
        console.log('✅ Using cost data:', result)
        return result
      }
    }

    // Fallback to resource count if no cost data
    if (realResourceTypes.length > 0) {
      const result = realResourceTypes.slice(0, 6).map((resource, index) => ({
        name: resource.type,
        value: resource.count > 0 ? resource.count : 1, // Use count, minimum 1
        // Use predefined color if available, otherwise use vibrant color from array
        color: colors[resource.type] || VIBRANT_COLORS[index % VIBRANT_COLORS.length]
      }))
      console.log('✅ Using resource counts as fallback:', result)
      return result
    }

    console.log('⚠️ No data available for chart')
    return []
  }, [allCostsData, realResourceTypes])

  // Filtered data based on selected region and service
  const filteredRecommendations = useMemo(() => {
    let filtered = realRecommendations

    if (selectedRegion !== 'all') {
      filtered = filtered.filter(r => r.region === selectedRegion)
    }

    if (selectedService !== 'all') {
      filtered = filtered.filter(r => r.service === selectedService)
    }

    return filtered
  }, [realRecommendations, selectedRegion, selectedService])

  // Cloud provider statistics from real data
  const cloudProviderStats = useMemo(() => {
    const totalCost = realBillingData.current
    const resources = allResourcesData?.resources || []

    // Group resources by provider
    const byProvider = resources.reduce((acc: any, resource: any) => {
      const provider = resource.provider.toLowerCase()
      if (!acc[provider]) {
        acc[provider] = { resources: [], cost: 0 }
      }
      acc[provider].resources.push(resource)
      acc[provider].cost += resource.monthlyCost ? parseFloat(resource.monthlyCost.toString()) : 0
      return acc
    }, {})

    const aws = {
      name: 'AWS',
      resources: byProvider.aws?.resources.length || 0,
      cost: Math.round(byProvider.aws?.cost || 0),
      percentage: totalCost > 0 ? Math.round((byProvider.aws?.cost || 0) / totalCost * 100) : 0,
      trend: -3, // TODO: Calculate from historical data
      badge: 'Primary',
      color: 'bg-gradient-to-br from-orange-500 to-orange-600',
      bgColor: 'border-orange-200 bg-gradient-to-br from-orange-50 to-orange-100',
      icon: Cloud
    }

    const azure = {
      name: 'Azure',
      resources: byProvider.azure?.resources.length || 0,
      cost: Math.round(byProvider.azure?.cost || 0),
      percentage: totalCost > 0 ? Math.round((byProvider.azure?.cost || 0) / totalCost * 100) : 0,
      trend: 5, // TODO: Calculate from historical data
      badge: 'Secondary',
      color: 'bg-gradient-to-br from-blue-500 to-blue-600',
      bgColor: 'border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100',
      icon: Cloud
    }

    const gcp = {
      name: 'Google Cloud',
      resources: byProvider.gcp?.resources.length || 0,
      cost: Math.round(byProvider.gcp?.cost || 0),
      percentage: totalCost > 0 ? Math.round((byProvider.gcp?.cost || 0) / totalCost * 100) : 0,
      trend: 8, // TODO: Calculate from historical data
      badge: 'AI/ML Focus',
      color: 'bg-gradient-to-br from-green-500 to-green-600',
      bgColor: 'border-green-200 bg-gradient-to-br from-green-50 to-green-100',
      icon: Cloud
    }

    return { aws, azure, gcp, byProvider }
  }, [allResourcesData, realBillingData])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <UserHeader />
          <Card>
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <RefreshCw className="h-12 w-12 text-purple-600 animate-spin" />
                <p className="text-lg font-medium text-muted-foreground">Loading multi-cloud data...</p>
                <p className="text-sm text-muted-foreground">Fetching resources, costs, and recommendations from all clouds</p>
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
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <UserHeader />
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <AlertTriangle className="h-12 w-12 text-red-600" />
                <p className="text-lg font-medium text-red-900">Failed to load cloud data</p>
                <p className="text-sm text-red-700">{error}</p>
                <Button
                  onClick={() => window.location.reload()}
                  className="bg-gradient-to-r from-pink-500 to-purple-600"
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

  // Empty state
  if (!allResourcesData?.resources?.length && !allCostsData?.dataPoints?.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6">
        <div className="max-w-7xl mx-auto space-y-6">
          <UserHeader />
          <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50">
            <CardContent className="p-12">
              <div className="flex flex-col items-center justify-center space-y-4">
                <Cloud className="h-16 w-16 text-purple-600" />
                <h2 className="text-2xl font-bold text-purple-900">Welcome to FinOps Phase 1!</h2>
                <p className="text-center text-purple-700 max-w-md">
                  Connect your cloud accounts (AWS, Azure, or GCP) to start collecting resources, costs, and optimization recommendations.
                </p>
                <Button
                  onClick={() => router.push('/settings/credentials?returnTo=/finops/phase1')}
                  className="bg-gradient-to-r from-pink-500 to-purple-600 mt-4"
                  size="lg"
                >
                  <Settings className="h-5 w-5 mr-2" />
                  Add Cloud Credentials
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* User Header */}
        <UserHeader />

        {/* Billing Period & Currency Filter */}
        <BillingPeriodFilter
          currentPeriod={billingPeriod}
          currentCurrency={currency}
          onPeriodChange={(period, startDate, endDate) => {
            setBillingPeriod(period)
            if (startDate && endDate) {
              const start = startDate.toISOString().split('T')[0]
              const end = endDate.toISOString().split('T')[0]
              setCustomStartDate(start)
              setCustomEndDate(end)
              fetchAllData(period, currency, start, end)
            } else {
              setCustomStartDate(undefined)
              setCustomEndDate(undefined)
              fetchAllData(period, currency)
            }
          }}
          onCurrencyChange={(curr) => {
            setCurrency(curr)
            fetchAllData(billingPeriod, curr, customStartDate, customEndDate)
          }}
          onRefresh={() => fetchAllData(billingPeriod, currency, customStartDate, customEndDate)}
          onExport={() => {
            // TODO: Implement CSV export functionality
            alert('Export functionality coming soon!')
          }}
          loading={loading || refreshing}
        />

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-pink-500 to-purple-600 rounded-xl">
              <Heart className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                FinOps MultiCloud Dashboard 🚀
              </h1>
              <p className="text-muted-foreground">Complete resource management with love and intelligence</p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshData}
              disabled={refreshing}
            >
              <RefreshCw className={cn("h-4 w-4 mr-2", refreshing && "animate-spin")} />
              {refreshing ? 'Collecting Data...' : 'Refresh Data'}
            </Button>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button
              className="bg-gradient-to-r from-pink-500 to-purple-600"
              onClick={() => router.push('/settings/credentials?returnTo=/finops/phase1')}
            >
              <Settings className="h-4 w-4 mr-2" />
              Configure
            </Button>
          </div>
        </motion.div>

        {/* Key Metrics */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-green-800 font-medium">Current Month</p>
                  <p className="text-2xl font-bold text-green-900">
                    ${realBillingData.current.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <div className="flex items-center space-x-1 mt-1">
                    <TrendingDown className="h-3 w-3 text-green-600" />
                    <span className="text-xs text-green-600 font-medium">
                      {Math.abs(realBillingData.change)}% vs last month
                    </span>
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
                  <p className="text-2xl font-bold text-blue-900">
                    {allResourcesData?.summary?.totalResources || 0}
                  </p>
                  <p className="text-xs text-blue-600">
                    Across {Object.keys(allResourcesData?.summary?.byRegion || {}).length} regions
                  </p>
                </div>
                <Globe className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-purple-800 font-medium">Potential Savings</p>
                  <p className="text-2xl font-bold text-purple-900">
                    ${realBillingData.savingsPotential.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                  </p>
                  <p className="text-xs text-purple-600">
                    {allRecommendationsData?.summary?.totalRecommendations || 0} recommendations
                  </p>
                </div>
                <Target className="h-8 w-8 text-purple-600" />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-red-800 font-medium">Vulnerabilities</p>
                  <p className="text-2xl font-bold text-red-900">{realVulnerabilities}</p>
                  <p className="text-xs text-red-600">Need attention</p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Multi-Cloud Provider Navigation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Cloud className="h-5 w-5 text-blue-600" />
                <span>Multi-Cloud Overview ☁️</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* AWS Card */}
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <Card
                    className="cursor-pointer hover:shadow-lg transition-all duration-300 border-orange-200 bg-gradient-to-br from-orange-50 to-orange-100"
                    onClick={() => router.push('/clouds/aws')}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg">
                            <Cloud className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-orange-800">AWS</h3>
                            <p className="text-sm text-orange-600">{cloudProviderStats.aws.resources} resources</p>
                          </div>
                        </div>
                        <Badge className="bg-orange-500 text-white">{cloudProviderStats.aws.badge}</Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-orange-700">Monthly Spend</span>
                          <span className="text-xl font-bold text-orange-800">${cloudProviderStats.aws.cost.toLocaleString()}</span>
                        </div>
                        <div className="text-sm text-orange-600">{cloudProviderStats.aws.percentage}% of total spend</div>
                        <div className="w-full bg-orange-200 rounded-full h-2">
                          <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${cloudProviderStats.aws.percentage}%` }} />
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-orange-600">
                          {cloudProviderStats.aws.trend < 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                          <span>{cloudProviderStats.aws.trend > 0 ? '+' : ''}{cloudProviderStats.aws.trend}% vs last month</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Azure Card */}
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <Card
                    className="cursor-pointer hover:shadow-lg transition-all duration-300 border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100"
                    onClick={() => router.push('/clouds/azure')}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
                            <Cloud className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-blue-800">Azure</h3>
                            <p className="text-sm text-blue-600">{cloudProviderStats.azure.resources} resources</p>
                          </div>
                        </div>
                        <Badge className="bg-blue-500 text-white">{cloudProviderStats.azure.badge}</Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-blue-700">Monthly Spend</span>
                          <span className="text-xl font-bold text-blue-800">${cloudProviderStats.azure.cost.toLocaleString()}</span>
                        </div>
                        <div className="text-sm text-blue-600">{cloudProviderStats.azure.percentage}% of total spend</div>
                        <div className="w-full bg-blue-200 rounded-full h-2">
                          <div className="bg-blue-500 h-2 rounded-full" style={{ width: `${cloudProviderStats.azure.percentage}%` }} />
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-blue-600">
                          {cloudProviderStats.azure.trend < 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                          <span>{cloudProviderStats.azure.trend > 0 ? '+' : ''}{cloudProviderStats.azure.trend}% vs last month</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>

                {/* Google Cloud Card */}
                <motion.div
                  whileHover={{ scale: 1.02, y: -2 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  <Card
                    className="cursor-pointer hover:shadow-lg transition-all duration-300 border-green-200 bg-gradient-to-br from-green-50 to-green-100"
                    onClick={() => router.push('/clouds/gcp')}
                  >
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg">
                            <Cloud className="h-6 w-6 text-white" />
                          </div>
                          <div>
                            <h3 className="font-bold text-lg text-green-800">Google Cloud</h3>
                            <p className="text-sm text-green-600">{cloudProviderStats.gcp.resources} resources</p>
                          </div>
                        </div>
                        <Badge className="bg-green-500 text-white">{cloudProviderStats.gcp.badge}</Badge>
                      </div>

                      <div className="space-y-3">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-green-700">Monthly Spend</span>
                          <span className="text-xl font-bold text-green-800">${cloudProviderStats.gcp.cost.toLocaleString()}</span>
                        </div>
                        <div className="text-sm text-green-600">{cloudProviderStats.gcp.percentage}% of total spend</div>
                        <div className="w-full bg-green-200 rounded-full h-2">
                          <div className="bg-green-500 h-2 rounded-full" style={{ width: `${cloudProviderStats.gcp.percentage}%` }} />
                        </div>
                        <div className="flex items-center space-x-2 text-xs text-green-600">
                          {cloudProviderStats.gcp.trend < 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                          <span>{cloudProviderStats.gcp.trend > 0 ? '+' : ''}{cloudProviderStats.gcp.trend}% vs last month</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>

              <div className="mt-6 text-center">
                <div className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full border border-purple-200">
                  <Sparkles className="h-4 w-4 text-purple-600" />
                  <span className="text-sm text-purple-800">
                    Click any cloud provider to explore detailed resources and recommendations
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Overview Section with Donut Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <BarChart3 className="h-5 w-5 text-purple-600" />
                <span>Cost Overview & Analytics 📊</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Donut Chart - Cost Breakdown */}
                <Card className="border-2 border-purple-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center space-x-2">
                      <PieChart className="h-5 w-5 text-purple-600" />
                      <span>Cost Distribution by Service</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {costChartData.length > 0 ? (
                      <>
                        <CostDonutChart data={costChartData} />
                        {realBillingData.current === 0 && (
                          <div className="mt-3 p-2 bg-blue-50 rounded-lg border border-blue-200">
                            <p className="text-xs text-blue-700 text-center">
                              Showing resource distribution (costs are $0)
                            </p>
                          </div>
                        )}
                        <div className="mt-4 grid grid-cols-2 gap-3">
                          {costChartData.map((service, index) => (
                            <div
                              key={service.name}
                              className="flex items-center space-x-2 text-sm p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer group"
                              style={{ borderLeft: `3px solid ${service.color}` }}
                            >
                              <div
                                className="w-4 h-4 rounded-full flex-shrink-0 ring-2 ring-white dark:ring-gray-900 shadow-sm"
                                style={{ backgroundColor: service.color }}
                              />
                              <div className="flex-1 min-w-0">
                                <span className="truncate block font-medium group-hover:text-gray-900 dark:group-hover:text-white">
                                  {service.name}
                                </span>
                                <span className="font-bold text-green-600 dark:text-green-400 text-xs">
                                  {realBillingData.current > 0 ? `$${service.value.toLocaleString()}` : `${service.value} resources`}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="mt-4 p-3 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
                          <div className="text-center">
                            <p className="text-sm text-purple-700 font-medium">
                              {realBillingData.current > 0 ? 'Total Monthly Cost' : 'Total Resources'}
                            </p>
                            <p className="text-2xl font-bold text-purple-900">
                              {realBillingData.current > 0
                                ? `$${realBillingData.current.toLocaleString(undefined, { maximumFractionDigits: 0 })}`
                                : allResourcesData?.summary?.totalResources || 0}
                            </p>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <PieChart className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>No data available</p>
                        <p className="text-sm mt-2">Connect cloud accounts and run data collection</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Top Spending Resources */}
                <Card className="border-2 border-green-100">
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center space-x-2">
                      <TrendingUp className="h-5 w-5 text-green-600" />
                      <span>Top Spending Resources</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {realResourceTypes.length > 0 ? (
                      <div className="space-y-3">
                        {realResourceTypes.slice(0, 5).map((resource, index) => (
                          <div key={resource.type} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                            <div className="flex items-center space-x-3 flex-1">
                              <div className={cn("p-2 rounded-lg bg-gradient-to-br text-white", resource.color)}>
                                <resource.icon className="h-4 w-4" />
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-sm">{resource.type}</p>
                                <p className="text-xs text-muted-foreground">{resource.count} resources</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-bold text-green-600">${resource.cost.toLocaleString()}</p>
                              <p className="text-xs text-muted-foreground">per month</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12 text-muted-foreground">
                        <Server className="h-12 w-12 mx-auto mb-3 opacity-50" />
                        <p>No resource data available</p>
                      </div>
                    )}

                    {realResourceTypes.length > 5 && (
                      <div className="mt-4 text-center">
                        <Badge variant="outline" className="text-xs">
                          +{realResourceTypes.length - 5} more resource types
                        </Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Quick Stats Bar */}
              <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <Globe className="h-4 w-4 text-blue-600" />
                    <p className="text-xs font-medium text-blue-700">Regions</p>
                  </div>
                  <p className="text-2xl font-bold text-blue-900">{realRegions.length}</p>
                </div>

                <div className="p-4 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <Server className="h-4 w-4 text-green-600" />
                    <p className="text-xs font-medium text-green-700">Services</p>
                  </div>
                  <p className="text-2xl font-bold text-green-900">{realResourceTypes.length}</p>
                </div>

                <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <Target className="h-4 w-4 text-purple-600" />
                    <p className="text-xs font-medium text-purple-700">Recommendations</p>
                  </div>
                  <p className="text-2xl font-bold text-purple-900">{realRecommendations.length}</p>
                </div>

                <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg border border-orange-200">
                  <div className="flex items-center space-x-2 mb-2">
                    <DollarSign className="h-4 w-4 text-orange-600" />
                    <p className="text-xs font-medium text-orange-700">Avg Cost/Resource</p>
                  </div>
                  <p className="text-2xl font-bold text-orange-900">
                    ${allResourcesData?.summary?.totalResources > 0
                      ? Math.round(realBillingData.current / allResourcesData.summary.totalResources)
                      : 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Main Content */}
        <Tabs defaultValue="resources" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="rightsizing">Rightsizing</TabsTrigger>
            <TabsTrigger value="unused">Unused</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
            <TabsTrigger value="forecast">Forecast</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
          </TabsList>

          {/* Resources Tab */}
          <TabsContent value="resources" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Regions */}
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Globe className="h-5 w-5 text-blue-600" />
                      <span>Resources by Region 🌍</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {realRegions.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {realRegions.map((region, index) => {
                          const regionResources = allResourcesData?.resources?.filter(
                            (res: any) => res.region === region.id
                          ) || []
                          return (
                            <motion.div
                              key={region.id}
                              initial={{ opacity: 0, y: 20 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.1 }}
                            >
                              <RegionCard
                                region={region}
                                isExpanded={expandedRegion === region.id}
                                onClick={() => setExpandedRegion(expandedRegion === region.id ? null : region.id)}
                                individualResources={regionResources}
                              />
                            </motion.div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        No regional data available
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Resource Types */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Server className="h-5 w-5 text-purple-600" />
                      <span>Service Types 🛠️</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {realResourceTypes.length > 0 ? (
                      <div className="space-y-3">
                        {realResourceTypes.slice(0, 6).map((resource, index) => {
                          const typeResources = allResourcesData?.resources?.filter(
                            (res: any) => res.resourceType === resource.type
                          ) || []
                          return (
                            <motion.div
                              key={resource.type}
                              initial={{ opacity: 0, x: 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                            >
                              <ResourceTypeCard
                                resource={resource}
                                isExpanded={expandedResourceType === resource.type}
                                onClick={() => setExpandedResourceType(expandedResourceType === resource.type ? null : resource.type)}
                                individualResources={typeResources}
                              />
                            </motion.div>
                          )
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        No service data available
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Rightsizing Tab */}
          <TabsContent value="rightsizing" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Filters:</span>
                  </div>
                  <select
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                    className="px-3 py-1.5 border rounded-md text-sm"
                  >
                    <option value="all">All Regions</option>
                    {realRegions.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className="px-3 py-1.5 border rounded-md text-sm"
                  >
                    <option value="all">All Services</option>
                    {realResourceTypes.map(r => (
                      <option key={r.type} value={r.type}>{r.type}</option>
                    ))}
                  </select>
                  {(selectedRegion !== 'all' || selectedService !== 'all') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedRegion('all')
                        setSelectedService('all')
                      }}
                    >
                      Clear Filters
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Target className="h-5 w-5 text-green-600" />
                    <span>Rightsizing Recommendations 🎯</span>
                  </div>
                  <Badge variant="outline">
                    {filteredRecommendations.filter(r => r.type === "rightsizing" || r.type === "Rightsizing").length} recommendations
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {filteredRecommendations.filter(r => r.type === "rightsizing" || r.type === "Rightsizing").length > 0 ? (
                  <div className="space-y-4">
                    {filteredRecommendations
                      .filter(r => r.type === "rightsizing" || r.type === "Rightsizing")
                      .map((rec, index) => (
                        <motion.div
                          key={rec.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <RecommendationCard rec={rec} />
                        </motion.div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Target className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No rightsizing recommendations found</p>
                    {(selectedRegion !== 'all' || selectedService !== 'all') && (
                      <p className="text-sm mt-2">Try adjusting your filters</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Unused Resources Tab */}
          <TabsContent value="unused" className="space-y-6">
            {/* Filters */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <Filter className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Filters:</span>
                  </div>
                  <select
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                    className="px-3 py-1.5 border rounded-md text-sm"
                  >
                    <option value="all">All Regions</option>
                    {realRegions.map(r => (
                      <option key={r.id} value={r.id}>{r.name}</option>
                    ))}
                  </select>
                  <select
                    value={selectedService}
                    onChange={(e) => setSelectedService(e.target.value)}
                    className="px-3 py-1.5 border rounded-md text-sm"
                  >
                    <option value="all">All Services</option>
                    {realResourceTypes.map(r => (
                      <option key={r.type} value={r.type}>{r.type}</option>
                    ))}
                  </select>
                  {(selectedRegion !== 'all' || selectedService !== 'all') && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedRegion('all')
                        setSelectedService('all')
                      }}
                    >
                      Clear Filters
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-5 w-5 text-orange-600" />
                    <span>Unused Resources 🗑️</span>
                  </div>
                  <Badge variant="outline">
                    {filteredRecommendations.filter(r => r.type === "unused" || r.type === "Unused").length} recommendations
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {filteredRecommendations.filter(r => r.type === "unused" || r.type === "Unused").length > 0 ? (
                  <div className="space-y-4">
                    {filteredRecommendations
                      .filter(r => r.type === "unused" || r.type === "Unused")
                      .map((rec, index) => (
                        <motion.div
                          key={rec.id}
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          <RecommendationCard rec={rec} />
                        </motion.div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <AlertTriangle className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No unused resources found</p>
                    {(selectedRegion !== 'all' || selectedService !== 'all') && (
                      <p className="text-sm mt-2">Try adjusting your filters</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Billing Tab */}
          <TabsContent value="billing" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Current vs Previous Month 📊</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
                      <span>Previous Month</span>
                      <span className="font-bold">${realBillingData.previous.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg border border-green-200">
                      <span>Current Month</span>
                      <span className="font-bold text-green-600">${realBillingData.current.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {Math.abs(realBillingData.change)}% Saved! 🎉
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <PieChart className="h-5 w-5 text-purple-600" />
                    <span>Cost Breakdown by Service</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {costChartData.length > 0 ? (
                    <>
                      <CostDonutChart data={costChartData} />
                      <div className="mt-4 space-y-2">
                        {costChartData.map((service, index) => (
                          <div
                            key={service.name}
                            className="flex items-center justify-between text-sm p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer"
                            style={{ borderLeft: `3px solid ${service.color}` }}
                          >
                            <div className="flex items-center space-x-2">
                              <div
                                className="w-4 h-4 rounded-full ring-2 ring-white dark:ring-gray-900 shadow-sm"
                                style={{ backgroundColor: service.color }}
                              />
                              <span className="font-medium">{service.name}</span>
                            </div>
                            <span className="font-bold text-green-600 dark:text-green-400">
                              ${service.value.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    </>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <PieChart className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>No cost data available</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Forecast Tab */}
          <TabsContent value="forecast" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Without Recommendations 📈</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center space-y-2">
                    <div className="text-3xl font-bold text-red-600">
                      ${realBillingData.forecastWithoutRec.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    <p className="text-sm text-muted-foreground">Projected next month</p>
                    <div className="flex items-center justify-center space-x-1">
                      <TrendingUp className="h-4 w-4 text-red-500" />
                      <span className="text-red-600">+13% increase</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-green-50 to-emerald-50 border-green-200">
                <CardHeader>
                  <CardTitle className="text-green-800">With Recommendations ✨</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center space-y-2">
                    <div className="text-3xl font-bold text-green-600">
                      ${realBillingData.forecastWithRec.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                    <p className="text-sm text-green-700">Projected next month</p>
                    <div className="flex items-center justify-center space-x-1">
                      <TrendingDown className="h-4 w-4 text-green-500" />
                      <span className="text-green-600">19% savings!</span>
                    </div>
                    <div className="mt-4 p-3 bg-green-100 rounded-lg">
                      <div className="text-lg font-bold text-green-800">
                        Save ${realBillingData.savingsPotential.toLocaleString(undefined, { maximumFractionDigits: 0 })}/month
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Security Tab */}
          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Shield className="h-5 w-5 text-red-600" />
                  <span>Security Vulnerabilities 🛡️</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {vulnerabilities.map((vuln, index) => (
                    <motion.div
                      key={vuln.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <VulnerabilityCard vuln={vuln} />
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Footer with Love */}
        <div className="text-center py-6">
          <div className="inline-flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-pink-100 to-purple-100 rounded-full border border-pink-200">
            <Heart className="h-4 w-4 text-pink-600" />
            <span className="text-sm text-purple-800">
              FinOps Phase 1 - Built with love for world-class cloud optimization 💖
            </span>
            <Sparkles className="h-4 w-4 text-purple-600" />
          </div>
        </div>
      </div>
    </div>
  )
}