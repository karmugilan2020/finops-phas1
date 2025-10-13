# CloudOptima Multi-Cloud FinOps MCP Servers

Model Context Protocol (MCP) servers for comprehensive multi-cloud cost optimization across AWS, Azure, and Google Cloud Platform.

## Overview

This repository contains three specialized MCP servers that provide real-time cost data, resource inventory, and AI-powered optimization recommendations:

- **AWS FinOps MCP** - AWS Cost Explorer, EC2, EBS, S3, RDS optimization
- **Azure FinOps MCP** - Azure Cost Management, VM, Disk, Storage Account optimization
- **GCP FinOps MCP** - BigQuery billing, Compute Engine, Persistent Disk, Cloud Storage optimization

## Quick Start

### 1. Install AWS FinOps MCP Server

```bash
cd mcp-servers/aws-finops
npm install
npm run build
```

### 2. Configure AWS Credentials

```bash
export AWS_PROFILE=cloudoptima
export AWS_REGION=us-east-1
```

### 3. Add to Claude Desktop

Edit `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "aws-finops": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/aws-finops/dist/index.js"],
      "env": {
        "AWS_PROFILE": "cloudoptima",
        "AWS_REGION": "us-east-1"
      }
    }
  }
}
```

### 4. Test with MCP Inspector

```bash
cd mcp-servers/aws-finops
npm run inspector
```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                  CloudOptima Frontend (Next.js)              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │         FinOps Dashboard Phase 1                     │  │
│  │  - Multi-Cloud Overview                              │  │
│  │  - Cost Trends & Forecasting                         │  │
│  │  - AI Recommendations                                │  │
│  └──────────┬───────────────────────────────────────────┘  │
└─────────────┼──────────────────────────────────────────────┘
              │ HTTP/WebSocket
              ↓
┌─────────────────────────────────────────────────────────────┐
│         Multi-Cloud MCP Orchestrator (Future)                │
│  - Parallel data collection                                  │
│  - Cross-cloud recommendations                               │
│  - Unified data model                                        │
└────────┬──────────────┬──────────────┬──────────────────────┘
         │              │              │
         ↓              ↓              ↓
  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
  │  AWS MCP     │  │  Azure MCP   │  │  GCP MCP     │
  │  Server      │  │  Server      │  │  Server      │
  │              │  │              │  │              │
  │ - Cost API   │  │ - Cost Mgmt  │  │ - BigQuery   │
  │ - EC2        │  │ - Compute    │  │ - Compute    │
  │ - EBS/S3     │  │ - Disks      │  │ - Storage    │
  │ - RDS        │  │ - Storage    │  │ - SQL        │
  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘
         │                 │                  │
         ↓                 ↓                  ↓
  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
  │   AWS APIs   │  │  Azure APIs  │  │  GCP APIs    │
  └──────────────┘  └──────────────┘  └──────────────┘
```

## MCP Servers

### AWS FinOps MCP Server ✅

**Status:** Production Ready

**Features:**
- Cost Explorer integration with daily/monthly granularity
- EC2 instance rightsizing with CloudWatch metrics
- EBS volume optimization (gp2 → gp3)
- S3 lifecycle policy recommendations
- RDS Multi-AZ optimization
- Idle resource detection

**Tools (11):**
- `get_aws_cost_summary`
- `get_aws_cost_forecast`
- `get_aws_cost_trends`
- `get_aws_resources`
- `get_aws_ec2_instances`
- `get_aws_optimization_recommendations`
- `get_aws_rightsizing_recommendations`
- `get_aws_idle_resources`
- `get_aws_storage_optimization`
- `get_aws_cost_by_service`
- `get_aws_cost_by_region`

**Setup:**
```bash
cd aws-finops
npm install && npm run build
```

**Test:**
```bash
npm run inspector
```

### Azure FinOps MCP Server 🚧

**Status:** In Development

**Planned Features:**
- Azure Cost Management API integration
- Virtual Machine rightsizing
- Managed Disk optimization
- Storage Account lifecycle policies
- SQL Database tier recommendations

**Setup:**
```bash
cd azure-finops
npm install && npm run build
```

### GCP FinOps MCP Server 🚧

**Status:** In Development

**Planned Features:**
- BigQuery billing export analysis
- Compute Engine rightsizing with Cloud Monitoring
- Persistent Disk optimization
- Cloud Storage class recommendations
- Cloud SQL optimization

**Setup:**
```bash
cd gcp-finops
npm install && npm run build
```

## Configuration

### Claude Desktop Configuration

Full multi-cloud setup:

```json
{
  "mcpServers": {
    "aws-finops": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/aws-finops/dist/index.js"],
      "env": {
        "AWS_PROFILE": "cloudoptima",
        "AWS_REGION": "us-east-1"
      }
    },
    "azure-finops": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/azure-finops/dist/index.js"],
      "env": {
        "AZURE_TENANT_ID": "your-tenant-id",
        "AZURE_CLIENT_ID": "your-client-id",
        "AZURE_CLIENT_SECRET": "your-client-secret",
        "AZURE_SUBSCRIPTION_ID": "your-subscription-id"
      }
    },
    "gcp-finops": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/gcp-finops/dist/index.js"],
      "env": {
        "GOOGLE_APPLICATION_CREDENTIALS": "/path/to/service-account.json",
        "GCP_PROJECT_ID": "your-project-id"
      }
    }
  }
}
```

## Integration with Next.js Frontend

### Example: Fetching AWS Cost Data

```typescript
// app/api/aws/costs/route.ts
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get('startDate');
  const endDate = searchParams.get('endDate');

  // Call MCP server tool
  const mcpRequest = {
    method: 'tools/call',
    params: {
      name: 'get_aws_cost_summary',
      arguments: { startDate, endDate }
    }
  };

  // Execute MCP server and get response
  const response = await callMCPServer('aws-finops', mcpRequest);

  return Response.json(response);
}
```

### Example: Real-time Recommendations

```typescript
// app/api/recommendations/route.ts
export async function GET() {
  const awsRecs = await callMCPTool('aws-finops', 'get_aws_optimization_recommendations');
  const azureRecs = await callMCPTool('azure-finops', 'get_azure_optimization_recommendations');
  const gcpRecs = await callMCPTool('gcp-finops', 'get_gcp_optimization_recommendations');

  return Response.json({
    aws: awsRecs,
    azure: azureRecs,
    gcp: gcpRecs,
    totalSavings: calculateTotalSavings([awsRecs, azureRecs, gcpRecs])
  });
}
```

## Development

### Build All Servers

```bash
# From mcp-servers directory
npm run build:all
```

### Test Individual Server

```bash
cd aws-finops
npm run dev
```

### Add New Tool

1. Define tool in `server.setRequestHandler(ListToolsRequestSchema)`
2. Implement handler in `server.setRequestHandler(CallToolRequestSchema)`
3. Add types in `types.ts`
4. Rebuild: `npm run build`

## Data Models

All MCP servers use standardized data models for cross-cloud compatibility:

### Cost Data Point
```typescript
{
  provider: "aws" | "azure" | "gcp",
  time: "2025-01-15",
  service: "EC2" | "Virtual Machines" | "Compute Engine",
  region: "us-east-1" | "eastus" | "us-central1",
  cost: 1234.56,
  currency: "USD"
}
```

### Recommendation
```typescript
{
  id: "rec-001",
  type: "rightsizing" | "unused" | "storage-optimization",
  provider: "aws" | "azure" | "gcp",
  resourceId: "i-1234567890",
  service: "EC2",
  savings: 140.00,
  confidence: 95,
  impact: "high" | "medium" | "low",
  effort: "low" | "medium" | "high"
}
```

## Performance

- **Parallel Collection**: Resources collected across regions simultaneously
- **Caching**: 5-minute cache for cost data, 1-hour for resource inventory
- **Rate Limiting**: Respects cloud provider API limits
- **Partial Failures**: Graceful degradation on region/service failures

## Security

### AWS Permissions
- Read-only Cost Explorer access
- Read-only EC2/EBS/S3/RDS describe permissions
- CloudWatch metrics read access

### Azure Permissions
- Reader role on subscription
- Cost Management Reader role

### GCP Permissions
- Billing Account Viewer
- Compute Viewer
- BigQuery Data Viewer

## Roadmap

- [ ] **Azure MCP Server** - Complete implementation
- [ ] **GCP MCP Server** - Complete implementation
- [ ] **Multi-Cloud Orchestrator** - Unified data aggregation
- [ ] **Real-time Streaming** - WebSocket support for live updates
- [ ] **Historical Analysis** - 90-day cost trend analysis
- [ ] **Anomaly Detection** - ML-based cost spike detection
- [ ] **Budget Alerts** - Proactive overspend notifications
- [ ] **Reserved Instance Recommendations** - RI/SP optimization
- [ ] **Sustainability Metrics** - Carbon footprint tracking

## Troubleshooting

### AWS MCP Server Not Connecting

```bash
# Check AWS credentials
aws sts get-caller-identity

# Test Cost Explorer access
aws ce get-cost-and-usage --time-period Start=2025-01-01,End=2025-01-31 --granularity=MONTHLY --metrics=UnblendedCost

# Check MCP server logs
tail -f ~/.config/Claude/logs/mcp-server-aws-finops.log
```

### Permission Denied Errors

Ensure IAM user/role has required permissions (see individual server READMEs).

### Slow Response Times

- Reduce number of regions being queried
- Increase cache TTL
- Use filters to limit resource scope

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/azure-disk-optimization`
3. Implement changes in respective server directory
4. Add tests
5. Submit pull request

## License

MIT

## Support

- **GitHub Issues**: https://github.com/cloudoptima/finops-mcp/issues
- **Documentation**: See individual server READMEs
- **Discord**: https://discord.gg/cloudoptima
