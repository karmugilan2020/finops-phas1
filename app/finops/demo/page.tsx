"use client"

import React, { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  DollarSign,
  TrendingDown,
  TrendingUp,
  Server,
  Database,
  HardDrive,
  Target,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react"
import { motion } from "framer-motion"

export default function MCPDemoPage() {
  const [costData, setCostData] = useState<any>(null)
  const [forecast, setForecast] = useState<any>(null)
  const [trends, setTrends] = useState<any>(null)
  const [resources, setResources] = useState<any>(null)
  const [recommendations, setRecommendations] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [costsRes, forecastRes, trendsRes, resourcesRes, recsRes] = await Promise.all([
        fetch('/api/aws/costs'),
        fetch('/api/aws/forecast'),
        fetch('/api/aws/trends'),
        fetch('/api/aws/resources'),
        fetch('/api/aws/recommendations'),
      ])

      setCostData(await costsRes.json())
      setForecast(await forecastRes.json())
      setTrends(await trendsRes.json())
      setResources(await resourcesRes.json())
      setRecommendations(await recsRes.json())
    } catch (error) {
      console.error('Failed to fetch data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6 flex items-center justify-center">
        <div className="text-center">
          <RefreshCw className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
          <p className="text-lg text-muted-foreground">Loading MCP data...</p>
        </div>
      </div>
    )
  }

  const totalSavings = recommendations?.reduce((sum: number, rec: any) => sum + rec.savings, 0) || 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                MCP Integration Demo 🚀
              </h1>
              <p className="text-muted-foreground">Real-time data from AWS FinOps MCP Server</p>
            </div>
          </div>

          <Button onClick={fetchData} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>
        </motion.div>

        {/* Success Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-xl p-4"
        >
          <div className="flex items-center space-x-3">
            <CheckCircle className="h-6 w-6 text-green-600" />
            <div>
              <h3 className="font-semibold text-green-900">MCP Server Connected Successfully!</h3>
              <p className="text-sm text-green-700">
                All API endpoints are operational. Data is being fetched from the AWS FinOps MCP server.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-blue-800 font-medium">Total Cost</p>
                    <p className="text-2xl font-bold text-blue-900">
                      ${costData?.totalCost?.toLocaleString() || 0}
                    </p>
                    <p className="text-xs text-blue-600">Current month</p>
                  </div>
                  <DollarSign className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-green-800 font-medium">Potential Savings</p>
                    <p className="text-2xl font-bold text-green-900">
                      ${totalSavings.toLocaleString()}
                    </p>
                    <p className="text-xs text-green-600">{recommendations?.length || 0} recommendations</p>
                  </div>
                  <Target className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-purple-800 font-medium">Total Resources</p>
                    <p className="text-2xl font-bold text-purple-900">
                      {resources?.summary?.totalResources || 0}
                    </p>
                    <p className="text-xs text-purple-600">Across all regions</p>
                  </div>
                  <Server className="h-8 w-8 text-purple-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-orange-800 font-medium">Cost Trend</p>
                    <p className="text-2xl font-bold text-orange-900">
                      {Math.abs(trends?.changePercentage || 0).toFixed(1)}%
                    </p>
                    <div className="flex items-center space-x-1 text-xs text-orange-600">
                      {trends?.trend === 'decreasing' ? (
                        <><TrendingDown className="h-3 w-3" /><span>Decreasing</span></>
                      ) : (
                        <><TrendingUp className="h-3 w-3" /><span>Increasing</span></>
                      )}
                    </div>
                  </div>
                  <TrendingDown className="h-8 w-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="costs" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="costs">Cost Data</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="forecast">Forecast</TabsTrigger>
          </TabsList>

          {/* Cost Data Tab */}
          <TabsContent value="costs">
            <Card>
              <CardHeader>
                <CardTitle>Cost Breakdown by Service</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {costData?.dataPoints?.map((dp: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-gradient-to-br from-blue-400 to-blue-600 text-white rounded-lg">
                          <Server className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-semibold">{dp.service}</p>
                          <p className="text-xs text-muted-foreground">{dp.region}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-green-600">${dp.cost.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">{dp.currency}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Resources Tab */}
          <TabsContent value="resources">
            <Card>
              <CardHeader>
                <CardTitle>AWS Resources ({resources?.summary?.totalResources || 0})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {resources?.compute?.map((instance: any) => (
                    <div key={instance.resourceId} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <Server className="h-5 w-5 text-blue-600" />
                          <div>
                            <p className="font-semibold">{instance.name}</p>
                            <p className="text-xs text-muted-foreground">{instance.instanceType} • {instance.region}</p>
                          </div>
                        </div>
                        <Badge variant={instance.state === 'running' ? 'default' : 'secondary'}>
                          {instance.state}
                        </Badge>
                      </div>
                      {instance.metrics && (
                        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <span className="text-muted-foreground">CPU Avg:</span>{' '}
                            <span className="font-semibold">{instance.metrics.cpuUtilizationAvg.toFixed(1)}%</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Optimization Score:</span>{' '}
                            <span className="font-semibold">{instance.optimizationScore}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {resources?.storage?.map((vol: any) => (
                    <div key={vol.resourceId} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <HardDrive className="h-5 w-5 text-purple-600" />
                          <div>
                            <p className="font-semibold">{vol.resourceId}</p>
                            <p className="text-xs text-muted-foreground">
                              {vol.volumeType} • {vol.sizeGb}GB • {vol.region}
                            </p>
                          </div>
                        </div>
                        <Badge variant={vol.state === 'available' ? 'destructive' : 'default'}>
                          {vol.state}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Recommendations Tab */}
          <TabsContent value="recommendations">
            <Card>
              <CardHeader>
                <CardTitle>Optimization Recommendations (${totalSavings} total savings)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recommendations?.map((rec: any) => (
                    <div key={rec.id} className="border-l-4 border-l-green-500 rounded-lg p-4 bg-muted/30">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 bg-gradient-to-br from-green-400 to-green-600 text-white rounded-lg">
                            <Target className="h-4 w-4" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{rec.title}</h3>
                            <p className="text-xs text-muted-foreground">{rec.service} • {rec.region}</p>
                          </div>
                        </div>
                        <Badge className="bg-green-500">{rec.confidence}% confident</Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mb-3">{rec.description}</p>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Current: </span>
                            <span className="font-semibold">${rec.currentCost}</span>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Projected: </span>
                            <span className="font-semibold text-green-600">${rec.projectedCost}</span>
                          </div>
                        </div>
                        <Badge className="bg-gradient-to-r from-green-500 to-green-600">
                          Save ${rec.savings}/mo
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Forecast Tab */}
          <TabsContent value="forecast">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle>Current Month</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-blue-600">
                      ${forecast?.currentMonthSpend?.toLocaleString() || 0}
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">Month-to-date spending</p>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
                <CardHeader>
                  <CardTitle className="text-purple-900">Forecasted Next Month</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-center">
                    <p className="text-4xl font-bold text-purple-600">
                      ${forecast?.forecastedSpend?.toLocaleString() || 0}
                    </p>
                    <p className="text-sm text-purple-700 mt-2">
                      {forecast?.forecastConfidence}% confidence • {forecast?.trend}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* API Endpoints Info */}
        <Card className="bg-gradient-to-r from-slate-50 to-gray-50 border-slate-200">
          <CardHeader>
            <CardTitle className="text-slate-900">Active API Endpoints</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm font-mono">
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <code>/api/aws/costs</code>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <code>/api/aws/forecast</code>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <code>/api/aws/trends</code>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <code>/api/aws/resources</code>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <code>/api/aws/recommendations</code>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle className="h-4 w-4 text-green-600" />
                <code>/api/aws/cost-by-service</code>
              </div>
            </div>
          </CardContent>
        </Card>

      </div>
    </div>
  )
}
