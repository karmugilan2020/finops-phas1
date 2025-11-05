# Azure FinOps MCP Server

Real-time Azure cost optimization and resource management MCP server.

## Features

- **Cost Tracking**: Real-time cost data from Azure Cost Management API
- **Resource Inventory**: Complete Azure resource discovery via Resource Graph API
- **Optimization Recommendations**: AI-powered cost savings recommendations
- **Multi-Tenant Support**: Secure credential isolation per tenant
- **11 Specialized Tools**: Comprehensive Azure FinOps capabilities

## Installation

```bash
npm install
npm run build
```

## Configuration

Requires Azure Service Principal with these permissions:
- Cost Management Reader
- Reader (for all resources)
- Monitoring Reader (optional, for metrics)

## Tools

1. `get_azure_cost_summary` - Cost breakdown by service/location
2. `get_azure_cost_forecast` - Month-end cost projection
3. `get_azure_cost_trends` - Week-over-week comparison
4. `get_azure_resources` - Complete resource inventory
5. `get_azure_virtual_machines` - VM details with networking
6. `get_azure_optimization_recommendations` - All recommendations
7. `get_azure_rightsizing_recommendations` - VM sizing optimization
8. `get_azure_idle_resources` - Unused resource detection
9. `get_azure_storage_optimization` - Storage tier optimization
10. `get_azure_cost_by_service` - Service-level costs
11. `get_azure_cost_by_location` - Location-level costs

## Usage

```bash
node dist/index.js
```

## Architecture

- **Cost Collector**: Azure Cost Management API integration
- **Resource Collector**: Azure Resource Graph + specific service APIs
- **Optimization Analyzer**: Cost optimization logic with savings calculations
