# MCP Servers Setup Guide

Complete guide to setting up CloudOptima FinOps MCP servers.

## Prerequisites

- Node.js 18+ installed
- AWS CLI configured (for AWS MCP server)
- Cloud provider credentials set up
- Claude Desktop installed (optional, for testing)

## Step 1: Install AWS FinOps MCP Server

### 1.1 Navigate and Install

```bash
cd mcp-servers/aws-finops
npm install
```

### 1.2 Build the Server

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

## Step 2: Configure AWS Credentials

### Option A: AWS CLI Profile (Recommended)

```bash
# Configure AWS CLI
aws configure --profile cloudoptima

# Set environment variable
export AWS_PROFILE=cloudoptima
export AWS_REGION=us-east-1
```

### Option B: Environment Variables

```bash
export AWS_ACCESS_KEY_ID=your_access_key
export AWS_SECRET_ACCESS_KEY=your_secret_key
export AWS_REGION=us-east-1
```

### Option C: IAM Role (for EC2/ECS)

If running on AWS infrastructure, attach IAM role with required permissions.

## Step 3: Test the MCP Server

### 3.1 Using MCP Inspector

```bash
cd mcp-servers/aws-finops
npm run inspector
```

This opens an interactive UI at http://localhost:5173 where you can:
- View available tools
- Test tool execution
- Inspect responses

### 3.2 Test Individual Tools

In the inspector, try these tools:

1. **Get Cost Summary**
   - Tool: `get_aws_cost_summary`
   - Args: `{ "startDate": "2025-01-01", "endDate": "2025-01-31" }`

2. **Get Cost Forecast**
   - Tool: `get_aws_cost_forecast`
   - Args: `{}`

3. **Get Recommendations**
   - Tool: `get_aws_optimization_recommendations`
   - Args: `{}`

## Step 4: Configure Claude Desktop

### 4.1 Find Configuration File

**Windows:**
```
%APPDATA%\Claude\claude_desktop_config.json
```

**macOS:**
```
~/Library/Application Support/Claude/claude_desktop_config.json
```

**Linux:**
```
~/.config/Claude/claude_desktop_config.json
```

### 4.2 Add MCP Server Configuration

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

**Note:** Update the path in `args` to your actual project location.

### 4.3 Restart Claude Desktop

Close and reopen Claude Desktop for changes to take effect.

### 4.4 Verify Connection

In Claude Desktop, you should see:
- 🔌 Icon indicating MCP server is connected
- Available tools when you ask Claude to list them

## Step 5: Test with Claude

Ask Claude:

> "Using the AWS FinOps MCP server, get me a cost summary for the last 30 days"

> "What are the top 5 optimization recommendations for my AWS resources?"

> "Show me all EC2 instances with low CPU utilization"

## Step 6: Integrate with Next.js Frontend (Optional)

### 6.1 Create API Route

Create `app/api/aws/costs/route.ts`:

```typescript
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const startDate = searchParams.get('startDate') || '2025-01-01';
  const endDate = searchParams.get('endDate') || '2025-01-31';

  try {
    // Call MCP server via stdin/stdout
    const mcpScript = `
      const { Client } = require("@modelcontextprotocol/sdk/client/index.js");
      const { StdioClientTransport } = require("@modelcontextprotocol/sdk/client/stdio.js");

      async function main() {
        const transport = new StdioClientTransport({
          command: "node",
          args: ["${process.cwd()}/mcp-servers/aws-finops/dist/index.js"],
        });

        const client = new Client({ name: "api", version: "1.0.0" }, { capabilities: {} });
        await client.connect(transport);

        const result = await client.request({
          method: "tools/call",
          params: {
            name: "get_aws_cost_summary",
            arguments: {
              startDate: "${startDate}",
              endDate: "${endDate}"
            }
          }
        });

        console.log(JSON.stringify(result));
      }

      main();
    `;

    const { stdout } = await execAsync(`node -e '${mcpScript}'`);
    const response = JSON.parse(stdout);

    return Response.json(response);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}
```

### 6.2 Update Frontend Component

```typescript
// app/finops/phase1/page.tsx
"use client"

import { useEffect, useState } from 'react';

export default function Phase1Dashboard() {
  const [costData, setCostData] = useState(null);

  useEffect(() => {
    fetch('/api/aws/costs?startDate=2025-01-01&endDate=2025-01-31')
      .then(res => res.json())
      .then(data => setCostData(data));
  }, []);

  // Render cost data...
}
```

## AWS IAM Policy

Create an IAM policy with these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "CostExplorerAccess",
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetCostForecast",
        "ce:GetReservationUtilization",
        "ce:GetSavingsPlansUtilization"
      ],
      "Resource": "*"
    },
    {
      "Sid": "EC2ReadOnly",
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeInstances",
        "ec2:DescribeVolumes",
        "ec2:DescribeRegions",
        "ec2:DescribeSnapshots"
      ],
      "Resource": "*"
    },
    {
      "Sid": "CloudWatchReadOnly",
      "Effect": "Allow",
      "Action": [
        "cloudwatch:GetMetricStatistics",
        "cloudwatch:ListMetrics"
      ],
      "Resource": "*"
    },
    {
      "Sid": "S3ReadOnly",
      "Effect": "Allow",
      "Action": [
        "s3:ListAllMyBuckets",
        "s3:GetBucketLocation",
        "s3:GetBucketTagging",
        "s3:GetBucketVersioning",
        "s3:GetBucketPolicy"
      ],
      "Resource": "*"
    },
    {
      "Sid": "RDSReadOnly",
      "Effect": "Allow",
      "Action": [
        "rds:DescribeDBInstances",
        "rds:DescribeDBClusters",
        "rds:ListTagsForResource"
      ],
      "Resource": "*"
    }
  ]
}
```

## Troubleshooting

### Issue: MCP server not connecting

**Solution:**
1. Check Claude Desktop logs: `%APPDATA%\Claude\logs\`
2. Verify Node.js version: `node --version` (should be 18+)
3. Test server manually: `node mcp-servers/aws-finops/dist/index.js`

### Issue: AWS credentials not found

**Solution:**
1. Verify AWS CLI: `aws sts get-caller-identity`
2. Check environment variables: `echo $AWS_PROFILE`
3. Test Cost Explorer access: `aws ce get-cost-and-usage --time-period Start=2025-01-01,End=2025-01-31 --granularity=MONTHLY --metrics=UnblendedCost`

### Issue: Permission denied errors

**Solution:**
1. Verify IAM permissions match the policy above
2. Check if MFA is required
3. Try with admin credentials to isolate permission issues

### Issue: Slow response times

**Solution:**
1. Limit regions in resource collection
2. Reduce date range for cost queries
3. Use filters to narrow resource scope

## Next Steps

1. **Explore Tools**: Try all 11 AWS FinOps tools
2. **Schedule Collection**: Set up cron job for daily data collection
3. **Build Dashboards**: Create custom dashboards in your Next.js app
4. **Add Azure**: Set up Azure MCP server (coming soon)
5. **Add GCP**: Set up GCP MCP server (coming soon)

## Support

- **Documentation**: See `mcp-servers/README.md`
- **AWS MCP README**: See `mcp-servers/aws-finops/README.md`
- **MCP SDK Docs**: https://modelcontextprotocol.io
- **GitHub Issues**: Report bugs and request features

## Advanced Configuration

### Custom Region List

```json
{
  "mcpServers": {
    "aws-finops": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/aws-finops/dist/index.js"],
      "env": {
        "AWS_PROFILE": "cloudoptima",
        "AWS_REGION": "us-east-1",
        "AWS_REGIONS": "us-east-1,us-west-2,eu-west-1"
      }
    }
  }
}
```

### Multiple AWS Accounts

Create separate MCP server instances:

```json
{
  "mcpServers": {
    "aws-prod": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/aws-finops/dist/index.js"],
      "env": {
        "AWS_PROFILE": "production"
      }
    },
    "aws-dev": {
      "command": "node",
      "args": ["D:/Saas-Claude-API/mcp-servers/aws-finops/dist/index.js"],
      "env": {
        "AWS_PROFILE": "development"
      }
    }
  }
}
```

## Production Deployment

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start MCP server
pm2 start mcp-servers/aws-finops/dist/index.js --name aws-finops

# Save configuration
pm2 save

# Set up auto-restart
pm2 startup
```

### Using Docker

```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY mcp-servers/aws-finops/package*.json ./
RUN npm install --production

COPY mcp-servers/aws-finops/dist ./dist

CMD ["node", "dist/index.js"]
```

### Using Systemd

```ini
[Unit]
Description=AWS FinOps MCP Server
After=network.target

[Service]
Type=simple
User=nodejs
WorkingDirectory=/opt/cloudoptima/mcp-servers/aws-finops
ExecStart=/usr/bin/node dist/index.js
Restart=on-failure
Environment="AWS_PROFILE=cloudoptima"
Environment="AWS_REGION=us-east-1"

[Install]
WantedBy=multi-user.target
```

Done! Your AWS FinOps MCP server should now be running and integrated with your FinOps platform. 🚀
