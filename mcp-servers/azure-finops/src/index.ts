#!/usr/bin/env node

/**
 * Azure FinOps MCP Server
 * Provides cost optimization and resource management data for Azure
 */

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { AzureCostCollector } from "./collectors/cost-collector.js";
import { AzureResourceCollector } from "./collectors/resource-collector.js";
import { AzureOptimizationAnalyzer } from "./analyzers/optimization-analyzer.js";
import { format, subDays, subMonths, startOfMonth, endOfMonth } from "date-fns";
import type { AzureCredentials } from "./types.js";

// Initialize collectors
const costCollector = new AzureCostCollector();
const resourceCollector = new AzureResourceCollector();
const optimizationAnalyzer = new AzureOptimizationAnalyzer();

// Create MCP server
const server = new Server(
  {
    name: "azure-finops-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

/**
 * Tool Definitions
 */
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_azure_cost_summary",
        description: "Get Azure cost summary for a date range with breakdown by service and location",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string", description: "Azure Tenant ID" },
            clientId: { type: "string", description: "Azure Client ID" },
            clientSecret: { type: "string", description: "Azure Client Secret" },
            subscriptionId: { type: "string", description: "Azure Subscription ID" },
            startDate: { type: "string", description: "Start date (YYYY-MM-DD)" },
            endDate: { type: "string", description: "End date (YYYY-MM-DD)" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId", "startDate", "endDate"],
        },
      },
      {
        name: "get_azure_cost_forecast",
        description: "Get Azure cost forecast for the current month",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_cost_trends",
        description: "Get Azure cost trends with week-over-week comparison",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_resources",
        description: "Get complete Azure resource inventory across all resource types",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_virtual_machines",
        description: "Get detailed information about Azure Virtual Machines",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_optimization_recommendations",
        description: "Get AI-powered cost optimization recommendations for Azure resources",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_rightsizing_recommendations",
        description: "Get Azure VM rightsizing recommendations to reduce costs",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_idle_resources",
        description: "Identify idle and unused Azure resources to eliminate waste",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_storage_optimization",
        description: "Get Azure storage and disk optimization recommendations",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId"],
        },
      },
      {
        name: "get_azure_cost_by_service",
        description: "Get Azure costs grouped by service",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
            startDate: { type: "string", description: "Start date (YYYY-MM-DD)" },
            endDate: { type: "string", description: "End date (YYYY-MM-DD)" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId", "startDate", "endDate"],
        },
      },
      {
        name: "get_azure_cost_by_location",
        description: "Get Azure costs grouped by location/region",
        inputSchema: {
          type: "object",
          properties: {
            tenantId: { type: "string" },
            clientId: { type: "string" },
            clientSecret: { type: "string" },
            subscriptionId: { type: "string" },
            startDate: { type: "string", description: "Start date (YYYY-MM-DD)" },
            endDate: { type: "string", description: "End date (YYYY-MM-DD)" },
          },
          required: ["tenantId", "clientId", "clientSecret", "subscriptionId", "startDate", "endDate"],
        },
      },
    ],
  };
});

/**
 * Tool Handlers
 */
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    // Extract credentials from arguments
    const credentials: AzureCredentials = {
      tenantId: args.tenantId as string,
      clientId: args.clientId as string,
      clientSecret: args.clientSecret as string,
      subscriptionId: args.subscriptionId as string,
    };

    switch (name) {
      case "get_azure_cost_summary": {
        costCollector.initialize(credentials);
        const startDate = new Date(args.startDate as string);
        const endDate = new Date(args.endDate as string);
        const summary = await costCollector.getCostSummary(startDate, endDate);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(summary, null, 2),
            },
          ],
        };
      }

      case "get_azure_cost_forecast": {
        costCollector.initialize(credentials);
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

      case "get_azure_cost_trends": {
        costCollector.initialize(credentials);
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

      case "get_azure_resources": {
        resourceCollector.initialize(credentials);
        const inventory = await resourceCollector.getAllResources();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(inventory, null, 2),
            },
          ],
        };
      }

      case "get_azure_virtual_machines": {
        resourceCollector.initialize(credentials);
        const vms = await resourceCollector.getVirtualMachines();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(vms, null, 2),
            },
          ],
        };
      }

      case "get_azure_optimization_recommendations": {
        costCollector.initialize(credentials);
        resourceCollector.initialize(credentials);
        optimizationAnalyzer.initialize(credentials);

        // Get data needed for recommendations
        const now = new Date();
        const startDate = subMonths(now, 1);
        const summary = await costCollector.getCostSummary(startDate, now);
        const inventory = await resourceCollector.getAllResources();

        const recommendations = await optimizationAnalyzer.getAllRecommendations(
          inventory.resources,
          summary.dailyTrends.map(d => ({
            date: d.date,
            service: '',
            location: '',
            cost: d.cost,
            currency: summary.currency,
          }))
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(recommendations, null, 2),
            },
          ],
        };
      }

      case "get_azure_rightsizing_recommendations": {
        resourceCollector.initialize(credentials);
        optimizationAnalyzer.initialize(credentials);

        const vms = await resourceCollector.getVirtualMachines();
        const recommendations = await optimizationAnalyzer.getRightsizingRecommendations(vms);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(recommendations, null, 2),
            },
          ],
        };
      }

      case "get_azure_idle_resources": {
        resourceCollector.initialize(credentials);
        optimizationAnalyzer.initialize(credentials);

        const inventory = await resourceCollector.getAllResources();
        const recommendations = await optimizationAnalyzer.getIdleResources(inventory.resources);

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(recommendations, null, 2),
            },
          ],
        };
      }

      case "get_azure_storage_optimization": {
        resourceCollector.initialize(credentials);
        optimizationAnalyzer.initialize(credentials);

        const storageAccounts = await resourceCollector.getStorageAccounts();
        const inventory = await resourceCollector.getAllResources();
        const disks = inventory.resources.filter(r => r.type === 'microsoft.compute/disks');

        const recommendations = await optimizationAnalyzer.getStorageOptimization(
          storageAccounts,
          disks as any
        );

        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(recommendations, null, 2),
            },
          ],
        };
      }

      case "get_azure_cost_by_service": {
        costCollector.initialize(credentials);
        const startDate = new Date(args.startDate as string);
        const endDate = new Date(args.endDate as string);
        const costByService = await costCollector.getCostByService(startDate, endDate);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(costByService, null, 2),
            },
          ],
        };
      }

      case "get_azure_cost_by_location": {
        costCollector.initialize(credentials);
        const startDate = new Date(args.startDate as string);
        const endDate = new Date(args.endDate as string);
        const costByLocation = await costCollector.getCostByLocation(startDate, endDate);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(costByLocation, null, 2),
            },
          ],
        };
      }

      default:
        throw new McpError(
          ErrorCode.MethodNotFound,
          `Unknown tool: ${name}`
        );
    }
  } catch (error: any) {
    console.error(`Error executing tool ${name}:`, error);
    throw new McpError(
      ErrorCode.InternalError,
      `Tool execution failed: ${error.message}`
    );
  }
});

/**
 * Start the server
 */
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Azure FinOps MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
