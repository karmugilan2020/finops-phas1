#!/usr/bin/env node
/**
 * AWS FinOps MCP Server
 * Provides cost optimization and resource management data for AWS
 */
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema, ErrorCode, McpError, } from "@modelcontextprotocol/sdk/types.js";
import { AWSCostCollector } from "./collectors/cost-collector.js";
import { AWSResourceCollector } from "./collectors/resource-collector.js";
import { AWSOptimizationAnalyzer } from "./analyzers/optimization-analyzer.js";
import { format, subDays } from "date-fns";
// Initialize collectors
const costCollector = new AWSCostCollector();
const resourceCollector = new AWSResourceCollector();
const optimizationAnalyzer = new AWSOptimizationAnalyzer();
// Create MCP server
const server = new Server({
    name: "aws-finops-mcp",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
/**
 * Tool Definitions
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
    return {
        tools: [
            {
                name: "get_aws_cost_summary",
                description: "Get AWS cost summary for a date range with breakdown by service and region",
                inputSchema: {
                    type: "object",
                    properties: {
                        startDate: {
                            type: "string",
                            description: "Start date (YYYY-MM-DD). Defaults to 30 days ago.",
                        },
                        endDate: {
                            type: "string",
                            description: "End date (YYYY-MM-DD). Defaults to today.",
                        },
                        groupBy: {
                            type: "array",
                            items: { type: "string" },
                            description: "Group by dimensions (SERVICE, REGION, etc.)",
                        },
                    },
                },
            },
            {
                name: "get_aws_cost_forecast",
                description: "Get AWS cost forecast for the next 30 days with budget analysis",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_cost_trends",
                description: "Get AWS cost trends comparing last 7 days vs previous 7 days",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_resources",
                description: "Get complete AWS resource inventory (EC2, EBS, S3, RDS) across all regions",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_ec2_instances",
                description: "Get all EC2 instances with metrics and optimization scores",
                inputSchema: {
                    type: "object",
                    properties: {
                        region: {
                            type: "string",
                            description: "Specific region to query (optional)",
                        },
                    },
                },
            },
            {
                name: "get_aws_optimization_recommendations",
                description: "Get AI-powered cost optimization recommendations for all AWS resources",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_rightsizing_recommendations",
                description: "Get right-sizing recommendations for EC2 instances based on CloudWatch metrics",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_idle_resources",
                description: "Identify idle and unused AWS resources (stopped instances, unattached volumes)",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_storage_optimization",
                description: "Get storage optimization recommendations for EBS and S3",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_aws_cost_by_service",
                description: "Get AWS costs broken down by service for the last N days",
                inputSchema: {
                    type: "object",
                    properties: {
                        days: {
                            type: "number",
                            description: "Number of days to analyze (default: 30)",
                        },
                    },
                },
            },
            {
                name: "get_aws_cost_by_region",
                description: "Get AWS costs broken down by region for the last N days",
                inputSchema: {
                    type: "object",
                    properties: {
                        days: {
                            type: "number",
                            description: "Number of days to analyze (default: 30)",
                        },
                    },
                },
            },
        ],
    };
});
/**
 * Tool Execution Handler
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case "get_aws_cost_summary": {
                const startDate = args?.startDate || format(subDays(new Date(), 30), "yyyy-MM-dd");
                const endDate = args?.endDate || format(new Date(), "yyyy-MM-dd");
                const groupBy = args?.groupBy || ["SERVICE", "REGION"];
                const costData = await costCollector.collectCostAndUsage(startDate, endDate, "DAILY", groupBy);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(costData, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_cost_forecast": {
                const forecast = await costCollector.getCostForecast();
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(forecast, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_cost_trends": {
                const trends = await costCollector.getCostTrends();
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(trends, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_resources": {
                const inventory = await resourceCollector.collectAllResources();
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(inventory, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_ec2_instances": {
                const inventory = await resourceCollector.collectAllResources();
                const ec2Instances = inventory.compute;
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(ec2Instances, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_optimization_recommendations": {
                const inventory = await resourceCollector.collectAllResources();
                const recommendations = optimizationAnalyzer.analyzeAll(inventory);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(recommendations, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_rightsizing_recommendations": {
                const inventory = await resourceCollector.collectAllResources();
                const allRecommendations = optimizationAnalyzer.analyzeAll(inventory);
                const rightsizing = allRecommendations.filter((r) => r.type === "rightsizing");
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(rightsizing, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_idle_resources": {
                const inventory = await resourceCollector.collectAllResources();
                const allRecommendations = optimizationAnalyzer.analyzeAll(inventory);
                const idleResources = allRecommendations.filter((r) => r.type === "unused");
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(idleResources, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_storage_optimization": {
                const inventory = await resourceCollector.collectAllResources();
                const allRecommendations = optimizationAnalyzer.analyzeAll(inventory);
                const storageOptimizations = allRecommendations.filter((r) => r.type === "storage-optimization");
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(storageOptimizations, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_cost_by_service": {
                const days = args?.days || 30;
                const costData = await costCollector.getCostByService(days);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(costData, null, 2),
                        },
                    ],
                };
            }
            case "get_aws_cost_by_region": {
                const days = args?.days || 30;
                const costData = await costCollector.getCostByRegion(days);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(costData, null, 2),
                        },
                    ],
                };
            }
            default:
                throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
        }
    }
    catch (error) {
        console.error(`Error executing tool ${name}:`, error);
        throw new McpError(ErrorCode.InternalError, `Tool execution failed: ${error}`);
    }
});
/**
 * Start server
 */
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("AWS FinOps MCP Server running on stdio");
    console.error("Available tools:");
    console.error("  - get_aws_cost_summary");
    console.error("  - get_aws_cost_forecast");
    console.error("  - get_aws_cost_trends");
    console.error("  - get_aws_resources");
    console.error("  - get_aws_ec2_instances");
    console.error("  - get_aws_optimization_recommendations");
    console.error("  - get_aws_rightsizing_recommendations");
    console.error("  - get_aws_idle_resources");
    console.error("  - get_aws_storage_optimization");
    console.error("  - get_aws_cost_by_service");
    console.error("  - get_aws_cost_by_region");
}
main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map