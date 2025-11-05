# Azure FinOps MCP Implementation Plan

## Overview

Complete implementation plan for Azure FinOps real-time data collection using MCP (Model Context Protocol) server with multi-tenant architecture, mirroring the existing AWS implementation.

---

## 🎯 Objectives

1. **Real-time Azure cost tracking** - Hourly/Daily cost data collection
2. **Multi-tenant isolation** - Each tenant has separate Azure credentials
3. **Resource inventory** - VMs, Disks, Storage Accounts, SQL Databases, etc.
4. **Cost optimization recommendations** - Right-sizing, unused resources, storage optimization
5. **Billing period support** - Current month, last N months, YTD, custom ranges
6. **Multi-currency support** - USD, INR, BOTH (with real-time exchange rates)

---

## 📁 Directory Structure

```
D:\Saas-Claude-API\
├── mcp-servers/
│   ├── azure-finops/              # NEW - Azure MCP Server
│   │   ├── src/
│   │   │   ├── index.ts           # Main MCP server entry point
│   │   │   ├── types.ts           # TypeScript interfaces
│   │   │   ├── collectors/
│   │   │   │   ├── cost-collector.ts        # Azure Cost Management API
│   │   │   │   └── resource-collector.ts    # Azure Resource Graph queries
│   │   │   └── analyzers/
│   │   │       └── optimization-analyzer.ts # Cost optimization logic
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── README.md
│   └── aws-finops/                # EXISTING
│
├── app/
│   ├── api/
│   │   ├── azure/                 # NEW - Azure-specific APIs
│   │   │   ├── costs/
│   │   │   │   └── route.ts       # GET /api/azure/costs
│   │   │   └── resources/
│   │   │       └── route.ts       # GET /api/azure/resources
│   │   └── collect-data/
│   │       └── route.ts           # MODIFY - Add Azure provider support
│   └── clouds/
│       └── azure/
│           └── page.tsx           # MODIFY - Use real Azure data
│
├── lib/
│   ├── background-collector.ts    # MODIFY - Add Azure collection support
│   ├── encryption.ts              # EXISTING - Reuse for Azure credentials
│   ├── cache.ts                   # EXISTING - Reuse for Azure data
│   └── currency.ts                # EXISTING - Reuse for Azure costs
│
└── prisma/
    └── schema.prisma              # EXISTING - Already supports multiple providers
```

---

## 🔧 Azure Services & APIs Required

### 1. **Azure Cost Management API**
- **Purpose:** Retrieve billing and cost data
- **API:** `Microsoft.CostManagement/query`
- **Endpoints:**
  - `/providers/Microsoft.CostManagement/query` - Cost query API
  - Supports grouping by: Service, Resource, Location, Tag
  - Granularity: Daily, Monthly
  - Timeframe: Custom, MonthToDate, BillingMonthToDate

### 2. **Azure Resource Graph API**
- **Purpose:** Query all resources across subscriptions
- **API:** `Microsoft.ResourceGraph/resources`
- **Query Language:** Kusto Query Language (KQL)
- **Resources to Track:**
  - Virtual Machines (Microsoft.Compute/virtualMachines)
  - Managed Disks (Microsoft.Compute/disks)
  - Storage Accounts (Microsoft.Storage/storageAccounts)
  - SQL Databases (Microsoft.Sql/servers/databases)
  - App Services (Microsoft.Web/sites)
  - Virtual Networks (Microsoft.Network/virtualNetworks)
  - Public IPs (Microsoft.Network/publicIPAddresses)
  - Load Balancers (Microsoft.Network/loadBalancers)

### 3. **Azure Monitor API (Optional)**
- **Purpose:** Resource metrics for right-sizing recommendations
- **API:** `Microsoft.Insights/metrics`
- **Metrics:**
  - CPU utilization
  - Memory utilization
  - Disk IOPS
  - Network throughput

---

## 🔐 Authentication & Credentials

### Azure Service Principal (Recommended)

Azure credentials will be stored encrypted (similar to AWS):

```json
{
  "tenantId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "clientId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "clientSecret": "your-client-secret",
  "subscriptionId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

### Required Azure Permissions

Create a Service Principal with these roles:
- **Cost Management Reader** - Read billing data
- **Reader** - Read all resources
- **Monitoring Reader** - Read metrics (optional)

### Azure CLI Setup (for testing)

```bash
# Create Service Principal
az ad sp create-for-rbac --name "finops-collector" \
  --role "Cost Management Reader" \
  --scopes /subscriptions/{subscription-id}

# Add Reader role
az role assignment create \
  --assignee {client-id} \
  --role "Reader" \
  --scope /subscriptions/{subscription-id}
```

---

## 📦 NPM Packages Required

### Azure MCP Server (`mcp-servers/azure-finops/package.json`)

```json
{
  "name": "azure-finops-mcp",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "@azure/identity": "^4.0.0",
    "@azure/arm-costmanagement": "^1.0.0",
    "@azure/arm-resourcegraph": "^5.0.0",
    "@azure/arm-resources": "^5.2.0",
    "@azure/arm-compute": "^21.0.0",
    "@azure/arm-storage": "^18.0.0",
    "@azure/arm-sql": "^10.0.0",
    "@azure/arm-network": "^33.0.0",
    "@azure/monitor-query": "^1.1.0",
    "@modelcontextprotocol/sdk": "^1.0.4",
    "date-fns": "^4.1.0",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "typescript": "^5.7.2"
  }
}
```

### Main Application (already installed)
- Already has Prisma, Redis, encryption utilities
- No additional packages needed

---

## 🏗️ Implementation Steps

### Phase 1: Azure MCP Server Setup (2-3 hours)

#### Step 1.1: Create Azure MCP Server Structure
```bash
cd D:\Saas-Claude-API\mcp-servers
mkdir -p azure-finops/src/{collectors,analyzers}
cd azure-finops
npm init -y
```

#### Step 1.2: Install Dependencies
```bash
npm install @azure/identity @azure/arm-costmanagement @azure/arm-resourcegraph \
  @azure/arm-resources @azure/arm-compute @azure/arm-storage @azure/arm-sql \
  @azure/arm-network @modelcontextprotocol/sdk date-fns zod

npm install -D @types/node typescript
```

#### Step 1.3: Create TypeScript Config
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

#### Step 1.4: Implement Core Files

**Files to Create:**
1. `src/types.ts` - Azure-specific type definitions
2. `src/collectors/cost-collector.ts` - Cost Management API integration
3. `src/collectors/resource-collector.ts` - Resource Graph queries
4. `src/analyzers/optimization-analyzer.ts` - Cost optimization logic
5. `src/index.ts` - MCP server entry point with 11 tools

**Tools to Implement:**
1. `get_azure_cost_summary` - Cost breakdown by service/location
2. `get_azure_cost_forecast` - 30-day cost projection
3. `get_azure_cost_trends` - Week-over-week comparison
4. `get_azure_resources` - Complete resource inventory
5. `get_azure_vms` - Virtual machine details
6. `get_azure_optimization_recommendations` - AI-powered savings
7. `get_azure_rightsizing_recommendations` - VM rightsizing
8. `get_azure_idle_resources` - Unused resources
9. `get_azure_storage_optimization` - Disk/Storage optimization
10. `get_azure_cost_by_service` - Service-level costs
11. `get_azure_cost_by_location` - Location-level costs

---

### Phase 2: Database Schema Updates (15 minutes)

#### Verify Existing Schema Supports Azure

**No changes needed!** The existing `prisma/schema.prisma` already supports Azure:

```prisma
model CloudCredential {
  provider String // aws, azure, gcp ✅
  credentials Json @db.JsonB // Encrypted Azure credentials ✅
  // ...
}

model CostData {
  provider String // aws, azure, gcp ✅
  service String? // Azure service names ✅
  region String? // Azure locations ✅
  // ...
}

model CloudResource {
  provider String // aws, azure, gcp ✅
  resourceType String // azure_vm, azure_disk, etc. ✅
  // ...
}
```

**Action:** Run migrations to ensure schema is up to date:
```bash
npx prisma migrate dev --name azure_support
npx prisma generate
```

---

### Phase 3: API Endpoints for Azure (1-2 hours)

#### Step 3.1: Create Azure Cost API

**File:** `app/api/azure/costs/route.ts`

**Features:**
- Multi-tenant isolation (`WHERE tenantId = ?`)
- Billing period filters (current month, last N months, YTD, custom)
- Multi-currency support (USD, INR, BOTH)
- Cost forecasting
- Month-over-month comparison
- Caching (5-minute TTL)

**Endpoint:** `GET /api/azure/costs?view=current_month&currency=USD`

#### Step 3.2: Create Azure Resources API

**File:** `app/api/azure/resources/route.ts`

**Features:**
- Resource inventory
- Filters: resourceType, state, location
- Summary statistics
- Caching (10-minute TTL)

**Endpoint:** `GET /api/azure/resources`

#### Step 3.3: Update Data Collection API

**File:** `app/api/collect-data/route.ts`

**Modifications:**
- Add `else if (provider === 'azure')` branch
- Call Azure Cost Management API
- Call Azure Resource Graph API
- Store in same database tables (multi-provider support)
- Update `McpCollectionJob` with Azure metadata

---

### Phase 4: Background Collection Integration (30 minutes)

#### Step 4.1: Update Background Collector

**File:** `lib/background-collector.ts`

**Changes:**
```typescript
// EXISTING: Already supports multiple providers
const credentials = await db.cloudCredential.findMany({
  where: {
    status: 'active',
    provider: { in: ['aws', 'azure'] }, // Add azure here
  },
});

// The rest remains the same - it will call /api/collect-data
// which now handles Azure via the provider field
```

**No major changes needed!** The collector is already provider-agnostic.

---

### Phase 5: Frontend Integration (1-2 hours)

#### Step 5.1: Update Azure Dashboard Page

**File:** `app/clouds/azure/page.tsx`

**Changes:**
- Replace mock data with real API calls
- Use `BillingPeriodFilter` component (already exists)
- Fetch from `/api/azure/costs`
- Display cost charts using Recharts
- Show resource inventory from `/api/azure/resources`

**Components to Reuse:**
- `components/BillingPeriodFilter.tsx` ✅ (already exists)
- `components/ui/*` ✅ (Radix UI components)

#### Step 5.2: Credential Management UI

**File:** `app/settings/credentials/page.tsx` (or similar)

**Features:**
- Add Azure credentials form
- Fields: Tenant ID, Client ID, Client Secret, Subscription ID
- Encrypt before saving
- Test connection button
- Multi-cloud credential list

---

### Phase 6: Testing & Validation (1-2 hours)

#### Test Checklist

**Authentication:**
- [ ] Azure Service Principal credentials work
- [ ] Credentials are encrypted in database
- [ ] Multi-tenant isolation (Tenant A can't see Tenant B's data)

**Cost Collection:**
- [ ] Current month costs match Azure Portal
- [ ] Historical costs are accurate
- [ ] Service breakdown is correct
- [ ] Location breakdown is correct
- [ ] Currency conversion works (USD, INR, BOTH)

**Resource Collection:**
- [ ] All VMs are discovered
- [ ] All Disks are tracked
- [ ] Storage Accounts are listed
- [ ] SQL Databases are found
- [ ] Resource metadata is complete

**API Endpoints:**
- [ ] `/api/azure/costs` returns correct data
- [ ] `/api/azure/resources` works with filters
- [ ] Caching reduces database queries
- [ ] Error handling works (invalid credentials, etc.)

**Background Collection:**
- [ ] Auto-runs every 5 minutes
- [ ] Handles Azure credentials
- [ ] Updates `McpCollectionJob` status
- [ ] Logs success/failure

**Frontend:**
- [ ] Azure dashboard displays real data
- [ ] Billing period filter works
- [ ] Currency switcher works
- [ ] Charts render correctly
- [ ] Export functionality works

---

## 🔄 Azure-Specific Implementation Details

### Azure Cost Management API

**Endpoint:**
```
POST https://management.azure.com/subscriptions/{subscriptionId}/providers/Microsoft.CostManagement/query?api-version=2023-03-01
```

**Request Body:**
```json
{
  "type": "ActualCost",
  "timeframe": "Custom",
  "timePeriod": {
    "from": "2025-11-01T00:00:00Z",
    "to": "2025-11-05T23:59:59Z"
  },
  "dataset": {
    "granularity": "Daily",
    "aggregation": {
      "totalCost": {
        "name": "Cost",
        "function": "Sum"
      }
    },
    "grouping": [
      {
        "type": "Dimension",
        "name": "ServiceName"
      },
      {
        "type": "Dimension",
        "name": "ResourceLocation"
      }
    ]
  }
}
```

**Response Mapping:**
```typescript
interface AzureCostResponse {
  properties: {
    rows: [
      number,  // Cost
      string,  // Date
      string,  // ServiceName
      string,  // ResourceLocation
      string   // Currency
    ][];
  };
}

// Map to CostData model
for (const row of response.properties.rows) {
  await db.costData.upsert({
    where: {
      tenantId_credentialId_date_service_region: {
        tenantId,
        credentialId,
        date: new Date(row[1]),
        service: row[2],
        region: row[3],
      },
    },
    create: {
      tenantId,
      credentialId,
      provider: 'azure',
      date: new Date(row[1]),
      service: row[2],
      region: row[3],
      totalCost: row[0],
      currency: row[4],
    },
  });
}
```

### Azure Resource Graph API

**KQL Query for VMs:**
```kusto
Resources
| where type == "microsoft.compute/virtualmachines"
| project
    id,
    name,
    location,
    sku = properties.hardwareProfile.vmSize,
    state = properties.provisioningState,
    osType = properties.storageProfile.osDisk.osType,
    tags
```

**KQL Query for All Resources:**
```kusto
Resources
| where type in (
    "microsoft.compute/virtualmachines",
    "microsoft.compute/disks",
    "microsoft.storage/storageaccounts",
    "microsoft.sql/servers/databases"
  )
| project
    id,
    name,
    type,
    location,
    resourceGroup,
    subscriptionId,
    properties,
    tags
```

**Map to CloudResource model:**
```typescript
for (const resource of resources) {
  await db.cloudResource.upsert({
    where: {
      tenantId_provider_resourceId: {
        tenantId,
        provider: 'azure',
        resourceId: resource.id,
      },
    },
    create: {
      tenantId,
      credentialId,
      provider: 'azure',
      resourceType: mapAzureResourceType(resource.type),
      resourceId: resource.id,
      name: resource.name,
      region: resource.location,
      state: resource.properties?.provisioningState,
      tags: resource.tags || {},
      metadata: {
        resourceGroup: resource.resourceGroup,
        subscriptionId: resource.subscriptionId,
        sku: resource.sku,
      },
    },
  });
}
```

### Azure Resource Type Mapping

```typescript
function mapAzureResourceType(azureType: string): string {
  const mapping: Record<string, string> = {
    'microsoft.compute/virtualmachines': 'azure_vm',
    'microsoft.compute/disks': 'azure_disk',
    'microsoft.storage/storageaccounts': 'azure_storage_account',
    'microsoft.sql/servers/databases': 'azure_sql_database',
    'microsoft.network/virtualnetworks': 'azure_vnet',
    'microsoft.network/publicipaddresses': 'azure_public_ip',
    'microsoft.network/loadbalancers': 'azure_load_balancer',
    'microsoft.web/sites': 'azure_app_service',
  };
  return mapping[azureType.toLowerCase()] || 'azure_resource';
}
```

---

## 🚀 Deployment Checklist

### Environment Variables

**Add to `.env`:**
```bash
# Azure Configuration (Optional - for testing)
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret
AZURE_SUBSCRIPTION_ID=your-subscription-id

# Existing (reuse)
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
ENCRYPTION_KEY=your-32-byte-key
NEXTAUTH_SECRET=your-jwt-secret
AUTO_START_COLLECTOR=true
```

### Pre-Deployment Steps

1. **Create Azure Service Principal:**
```bash
az ad sp create-for-rbac --name "finops-collector" \
  --role "Cost Management Reader" \
  --scopes /subscriptions/{subscription-id}
```

2. **Test Credentials:**
```bash
az login --service-principal \
  -u {client-id} \
  -p {client-secret} \
  --tenant {tenant-id}

az account show
```

3. **Verify API Access:**
```bash
# Test Cost Management API
az costmanagement query --type ActualCost \
  --timeframe MonthToDate \
  --scope /subscriptions/{subscription-id}

# Test Resource Graph
az graph query -q "Resources | limit 5"
```

4. **Database Migration:**
```bash
npx prisma migrate dev
npx prisma generate
```

5. **Build & Test:**
```bash
# Build Azure MCP Server
cd mcp-servers/azure-finops
npm run build

# Test locally
node dist/index.js

# Build Next.js app
cd ../..
npm run build
```

---

## 📊 Cost Comparison: Azure vs AWS

### Similar Services Mapping

| AWS Service | Azure Service | Resource Type |
|-------------|---------------|---------------|
| EC2 | Virtual Machines | Compute |
| EBS | Managed Disks | Storage |
| S3 | Blob Storage | Object Storage |
| RDS | SQL Database | Database |
| VPC | Virtual Network | Networking |
| Elastic IP | Public IP | Networking |
| ELB | Load Balancer | Networking |
| Lambda | Functions | Serverless |

### Cost Data Structure (Identical)

Both AWS and Azure use the same database schema:
```prisma
model CostData {
  provider String // 'aws' or 'azure'
  service String // 'Amazon EC2' or 'Virtual Machines'
  region String // 'us-east-1' or 'East US'
  totalCost Decimal
  currency String // 'USD'
  // ...
}
```

---

## 🔧 Optimization Recommendations

### Azure-Specific Recommendations

**1. Right-Sizing VMs:**
- Analyze CPU/Memory utilization
- Recommend smaller VM sizes
- Example: "Standard_D4s_v3 → Standard_D2s_v3" = 50% savings

**2. Idle Resources:**
- Stopped VMs still incur disk costs
- Unattached disks
- Unused Public IPs ($4/month each)

**3. Reserved Instances:**
- 1-year or 3-year commitments
- 30-72% savings vs pay-as-you-go
- Analyze usage patterns

**4. Storage Optimization:**
- Move cold data to Cool/Archive tiers
- Delete old snapshots
- Use Premium SSD only when needed

**5. Azure Hybrid Benefit:**
- Use existing Windows Server licenses
- Up to 40% savings on VMs

---

## 📝 Code Examples

### Example: Azure Cost Collector

```typescript
// mcp-servers/azure-finops/src/collectors/cost-collector.ts
import { CostManagementClient } from '@azure/arm-costmanagement';
import { ClientSecretCredential } from '@azure/identity';

export class AzureCostCollector {
  async getCostSummary(
    tenantId: string,
    clientId: string,
    clientSecret: string,
    subscriptionId: string,
    startDate: Date,
    endDate: Date
  ) {
    const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
    const client = new CostManagementClient(credential);

    const scope = `/subscriptions/${subscriptionId}`;
    const result = await client.generateCostDetailsReport(scope, {
      metric: 'ActualCost',
      timePeriod: {
        from: startDate,
        to: endDate,
      },
      timeframe: 'Custom',
      dataset: {
        granularity: 'Daily',
        grouping: [
          { type: 'Dimension', name: 'ServiceName' },
          { type: 'Dimension', name: 'ResourceLocation' },
        ],
      },
    });

    return result;
  }
}
```

### Example: Azure Resource Collector

```typescript
// mcp-servers/azure-finops/src/collectors/resource-collector.ts
import { ResourceGraphClient } from '@azure/arm-resourcegraph';
import { ClientSecretCredential } from '@azure/identity';

export class AzureResourceCollector {
  async getAllResources(
    tenantId: string,
    clientId: string,
    clientSecret: string,
    subscriptionIds: string[]
  ) {
    const credential = new ClientSecretCredential(tenantId, clientId, clientSecret);
    const client = new ResourceGraphClient(credential);

    const query = `
      Resources
      | where type in (
          "microsoft.compute/virtualmachines",
          "microsoft.compute/disks",
          "microsoft.storage/storageaccounts",
          "microsoft.sql/servers/databases"
        )
      | project id, name, type, location, resourceGroup, properties, tags
    `;

    const result = await client.resources({
      query,
      subscriptions: subscriptionIds,
    });

    return result.data;
  }
}
```

---

## 🎯 Success Criteria

### Functional Requirements
- ✅ Azure credentials can be added and encrypted
- ✅ Background collector syncs Azure data every 5 minutes
- ✅ Cost data matches Azure Cost Management Portal
- ✅ All Azure resources are discovered and tracked
- ✅ Multi-currency support works (USD, INR, BOTH)
- ✅ Billing period filters work correctly
- ✅ Cost forecasting is accurate
- ✅ Optimization recommendations are generated
- ✅ Multi-tenant isolation is enforced
- ✅ API endpoints return correct data

### Performance Requirements
- ✅ API responses < 2 seconds (with caching)
- ✅ Background collection completes in < 5 minutes per tenant
- ✅ Database queries are optimized (indexed)
- ✅ Redis caching reduces API calls

### Security Requirements
- ✅ Azure credentials are encrypted (AES-256-CBC)
- ✅ Service Principal has minimal permissions
- ✅ Tenant data is isolated (no cross-tenant access)
- ✅ API authentication via JWT
- ✅ Rate limiting on API endpoints

---

## 🚧 Known Limitations & Future Enhancements

### Current Limitations
1. **Daily Granularity Only** - Azure Cost Management API has daily granularity (vs AWS hourly)
2. **Subscription-Level Only** - Does not support Management Groups (yet)
3. **No Anomaly Detection** - Future enhancement
4. **No Budget Alerts** - Future enhancement

### Future Enhancements
- **Azure Advisor Integration** - Built-in Azure recommendations
- **Azure Monitor Metrics** - Real-time performance data
- **Azure Blueprints** - Cost optimization policies
- **Azure DevOps Integration** - CI/CD pipeline costs
- **Azure Marketplace Costs** - Third-party service tracking

---

## 📞 Support & Troubleshooting

### Common Issues

**Issue 1: "Authorization failed" error**
- **Solution:** Verify Service Principal has "Cost Management Reader" and "Reader" roles
- **Check:** `az role assignment list --assignee {client-id}`

**Issue 2: "Subscription not found"**
- **Solution:** Ensure Subscription ID is correct
- **Check:** `az account list --output table`

**Issue 3: "No cost data returned"**
- **Solution:** Azure Cost Management data has 8-24 hour delay
- **Wait:** Check again tomorrow for today's costs

**Issue 4: "Resource Graph query failed"**
- **Solution:** Verify KQL syntax
- **Test:** Use Azure Portal Resource Graph Explorer

---

## 🎉 Summary

This implementation plan provides:
1. ✅ **Complete Azure MCP server** with 11 tools
2. ✅ **Multi-tenant architecture** reusing existing database schema
3. ✅ **Real-time data collection** every 5 minutes
4. ✅ **Cost tracking** matching Azure Portal accuracy
5. ✅ **Resource inventory** for all Azure services
6. ✅ **Optimization recommendations** for cost savings
7. ✅ **Multi-currency support** (USD, INR, BOTH)
8. ✅ **Billing period filters** (7 options)
9. ✅ **Production-ready** with caching, encryption, and error handling

**Estimated Implementation Time:** 8-12 hours

**Ready for both SaaS and On-Premise deployment!**

---

## Next Steps

1. Create Azure MCP server structure
2. Implement cost and resource collectors
3. Add Azure API endpoints
4. Update background collector
5. Integrate with frontend
6. Test with real Azure credentials
7. Deploy to production

**Let's build Azure FinOps! 🚀**
