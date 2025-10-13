# AWS FinOps MCP Server

Model Context Protocol (MCP) server for AWS FinOps cost optimization and resource management.

## Features

### Cost Management
- **Cost & Usage Data**: Collect and analyze AWS costs with breakdown by service, region, and tags
- **Cost Forecasting**: AI-powered cost predictions for the next 30 days
- **Cost Trends**: Compare current vs previous period spending patterns
- **Budget Tracking**: Monitor budget utilization and overspend alerts

### Resource Inventory
- **Multi-Region Support**: Automatically discover resources across all AWS regions
- **EC2 Instances**: Track compute with CloudWatch metrics and utilization
- **EBS Volumes**: Monitor storage with attachment status and cost
- **S3 Buckets**: Inventory object storage with size and access patterns
- **RDS Databases**: Track database instances with engine and configuration details

### Optimization Recommendations
- **Right-sizing**: Identify over/under-provisioned EC2 instances based on CPU metrics
- **Idle Resources**: Detect stopped instances and unattached volumes
- **Storage Optimization**: Recommend gp3 migration and S3 lifecycle policies
- **Database Optimization**: Identify Multi-AZ opportunities for non-production databases

## Installation

```bash
cd mcp-servers/aws-finops
npm install
npm run build
```

## Configuration

### AWS Credentials

The server uses standard AWS SDK credential resolution:

1. **Environment Variables**
   ```bash
   export AWS_ACCESS_KEY_ID=your_access_key
   export AWS_SECRET_ACCESS_KEY=your_secret_key
   export AWS_REGION=us-east-1
   ```

2. **AWS CLI Profile**
   ```bash
   export AWS_PROFILE=cloudoptima
   ```

3. **IAM Role** (recommended for EC2/ECS/Lambda)

### Required AWS Permissions

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetCostForecast",
        "ec2:Describe*",
        "cloudwatch:GetMetricStatistics",
        "s3:ListAllMyBuckets",
        "s3:GetBucketLocation",
        "s3:GetBucketTagging",
        "rds:DescribeDBInstances"
      ],
      "Resource": "*"
    }
  ]
}
```

## Usage

### With Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "aws-finops": {
      "command": "node",
      "args": ["/path/to/mcp-servers/aws-finops/dist/index.js"],
      "env": {
        "AWS_PROFILE": "cloudoptima",
        "AWS_REGION": "us-east-1"
      }
    }
  }
}
```

### With MCP Inspector

```bash
npm run inspector
```

### Programmatic Usage

```typescript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const transport = new StdioClientTransport({
  command: "node",
  args: ["dist/index.js"],
});

const client = new Client({
  name: "finops-client",
  version: "1.0.0",
}, {
  capabilities: {},
});

await client.connect(transport);

// Get cost summary
const result = await client.request({
  method: "tools/call",
  params: {
    name: "get_aws_cost_summary",
    arguments: {
      startDate: "2025-01-01",
      endDate: "2025-01-31"
    }
  }
});
```

## Available Tools

### Cost Tools

#### `get_aws_cost_summary`
Get AWS cost summary for a date range with breakdown.

**Arguments:**
- `startDate` (optional): Start date (YYYY-MM-DD)
- `endDate` (optional): End date (YYYY-MM-DD)
- `groupBy` (optional): Array of dimensions to group by

**Example:**
```json
{
  "startDate": "2025-01-01",
  "endDate": "2025-01-31",
  "groupBy": ["SERVICE", "REGION"]
}
```

#### `get_aws_cost_forecast`
Get cost forecast for the next 30 days.

#### `get_aws_cost_trends`
Compare last 7 days vs previous 7 days.

#### `get_aws_cost_by_service`
Get costs grouped by AWS service.

#### `get_aws_cost_by_region`
Get costs grouped by AWS region.

### Resource Tools

#### `get_aws_resources`
Get complete resource inventory across all regions.

#### `get_aws_ec2_instances`
Get all EC2 instances with metrics and optimization scores.

### Optimization Tools

#### `get_aws_optimization_recommendations`
Get all cost optimization recommendations.

#### `get_aws_rightsizing_recommendations`
Get right-sizing recommendations for EC2 instances.

#### `get_aws_idle_resources`
Identify idle and unused resources.

#### `get_aws_storage_optimization`
Get storage optimization recommendations.

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build
npm run build

# Test with MCP Inspector
npm run inspector
```

## Architecture

```
aws-finops-mcp/
├── src/
│   ├── index.ts                    # Main MCP server
│   ├── types.ts                    # TypeScript types
│   ├── collectors/
│   │   ├── cost-collector.ts       # AWS Cost Explorer integration
│   │   └── resource-collector.ts   # Resource inventory collection
│   └── analyzers/
│       └── optimization-analyzer.ts # Recommendation engine
├── dist/                           # Compiled output
├── package.json
└── tsconfig.json
```

## Cost Estimation

The server includes simplified cost estimation for:
- EC2 instances (by instance type)
- EBS volumes (by type and size)
- RDS databases (by instance class)

For production use, integrate with AWS Pricing API for accurate pricing.

## Error Handling

All tools include comprehensive error handling:
- Graceful degradation on API failures
- Detailed error logging to stderr
- Partial data collection support

## Performance

- Parallel region collection for faster inventory
- CloudWatch metrics collection (14-day average)
- Recommendation caching support

## License

MIT
