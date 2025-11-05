# GCP FinOps MCP Implementation Plan

## Overview

Complete implementation plan for Google Cloud Platform (GCP) FinOps real-time data collection using MCP (Model Context Protocol) server with multi-tenant architecture, mirroring the existing AWS implementation.

---

## 🎯 Objectives

1. **Real-time GCP cost tracking** - Daily cost data collection from Cloud Billing
2. **Multi-tenant isolation** - Each tenant has separate GCP credentials
3. **Resource inventory** - Compute Engines, Disks, Storage Buckets, Cloud SQL, etc.
4. **Cost optimization recommendations** - Right-sizing, idle resources, committed use discounts
5. **Billing period support** - Current month, last N months, YTD, custom ranges
6. **Multi-currency support** - USD, INR, BOTH (with real-time exchange rates)

---

## 📁 Directory Structure

```
D:\Saas-Claude-API\
├── mcp-servers/
│   ├── gcp-finops/                # NEW - GCP MCP Server
│   │   ├── src/
│   │   │   ├── index.ts           # Main MCP server entry point
│   │   │   ├── types.ts           # TypeScript interfaces
│   │   │   ├── collectors/
│   │   │   │   ├── cost-collector.ts        # Cloud Billing API
│   │   │   │   └── resource-collector.ts    # Cloud Asset API
│   │   │   └── analyzers/
│   │   │       └── optimization-analyzer.ts # Cost optimization logic
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── README.md
│   ├── azure-finops/              # NEW (from previous plan)
│   └── aws-finops/                # EXISTING
│
├── app/
│   ├── api/
│   │   ├── gcp/                   # NEW - GCP-specific APIs
│   │   │   ├── costs/
│   │   │   │   └── route.ts       # GET /api/gcp/costs
│   │   │   └── resources/
│   │   │       └── route.ts       # GET /api/gcp/resources
│   │   └── collect-data/
│   │       └── route.ts           # MODIFY - Add GCP provider support
│   └── clouds/
│       └── gcp/
│           └── page.tsx           # MODIFY - Use real GCP data
│
├── lib/
│   ├── background-collector.ts    # MODIFY - Add GCP collection support
│   ├── encryption.ts              # EXISTING - Reuse for GCP credentials
│   ├── cache.ts                   # EXISTING - Reuse for GCP data
│   └── currency.ts                # EXISTING - Reuse for GCP costs
│
└── prisma/
    └── schema.prisma              # EXISTING - Already supports multiple providers
```

---

## 🔧 GCP Services & APIs Required

### 1. **Cloud Billing API**
- **Purpose:** Retrieve billing and cost data
- **API:** `cloudbilling.googleapis.com`
- **Endpoints:**
  - `projects/{project}/billingInfo` - Get billing account info
  - BigQuery export table: `billing_export_v1_{BILLING_ACCOUNT_ID}`
- **Data Source:** BigQuery (GCP exports billing data to BigQuery)

### 2. **Cloud Asset API**
- **Purpose:** Query all resources across projects
- **API:** `cloudasset.googleapis.com`
- **Endpoints:**
  - `/v1/projects/{project}/assets:searchAllResources` - Search resources
  - `/v1/projects/{project}/assets:exportAssets` - Export asset inventory
- **Resources to Track:**
  - Compute Engine Instances (compute.googleapis.com/Instance)
  - Persistent Disks (compute.googleapis.com/Disk)
  - Cloud Storage Buckets (storage.googleapis.com/Bucket)
  - Cloud SQL Instances (sqladmin.googleapis.com/Instance)
  - GKE Clusters (container.googleapis.com/Cluster)
  - VPC Networks (compute.googleapis.com/Network)
  - Load Balancers (compute.googleapis.com/ForwardingRule)
  - Cloud Functions (cloudfunctions.googleapis.com/CloudFunction)

### 3. **Cloud Monitoring API (Optional)**
- **Purpose:** Resource metrics for right-sizing recommendations
- **API:** `monitoring.googleapis.com`
- **Metrics:**
  - CPU utilization
  - Memory utilization
  - Disk IOPS
  - Network throughput

### 4. **BigQuery API**
- **Purpose:** Query billing export data
- **API:** `bigquery.googleapis.com`
- **Tables:**
  - `billing_export_v1_{BILLING_ACCOUNT_ID}` (standard export)
  - `detailed_usage` (detailed resource-level costs)

---

## 🔐 Authentication & Credentials

### GCP Service Account (Recommended)

GCP credentials will be stored encrypted (similar to AWS):

```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "key-id",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "finops-collector@project-id.iam.gserviceaccount.com",
  "client_id": "123456789",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
}
```

### Required GCP Permissions (IAM Roles)

Create a Service Account with these roles:
- **Billing Account Viewer** - Read billing data
- **BigQuery Data Viewer** - Query billing export
- **Cloud Asset Viewer** - Read all resources
- **Compute Viewer** - Read compute resources
- **Storage Object Viewer** - Read storage buckets
- **Monitoring Viewer** - Read metrics (optional)

### GCP Setup (for testing)

```bash
# Create Service Account
gcloud iam service-accounts create finops-collector \
  --display-name="FinOps Data Collector"

# Grant roles
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:finops-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/billing.viewer"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:finops-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudasset.viewer"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:finops-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/bigquery.dataViewer"

# Create and download key
gcloud iam service-accounts keys create finops-key.json \
  --iam-account=finops-collector@PROJECT_ID.iam.gserviceaccount.com
```

### Enable Required APIs

```bash
gcloud services enable cloudbilling.googleapis.com
gcloud services enable cloudasset.googleapis.com
gcloud services enable bigquery.googleapis.com
gcloud services enable compute.googleapis.com
gcloud services enable monitoring.googleapis.com
```

---

## 📦 NPM Packages Required

### GCP MCP Server (`mcp-servers/gcp-finops/package.json`)

```json
{
  "name": "gcp-finops-mcp",
  "version": "1.0.0",
  "type": "module",
  "dependencies": {
    "@google-cloud/bigquery": "^7.0.0",
    "@google-cloud/asset": "^4.0.0",
    "@google-cloud/billing": "^4.0.0",
    "@google-cloud/compute": "^4.0.0",
    "@google-cloud/storage": "^7.0.0",
    "@google-cloud/monitoring": "^4.0.0",
    "@google-cloud/sql": "^1.0.0",
    "google-auth-library": "^9.0.0",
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

### Phase 1: GCP MCP Server Setup (2-3 hours)

#### Step 1.1: Create GCP MCP Server Structure
```bash
cd D:\Saas-Claude-API\mcp-servers
mkdir -p gcp-finops/src/{collectors,analyzers}
cd gcp-finops
npm init -y
```

#### Step 1.2: Install Dependencies
```bash
npm install @google-cloud/bigquery @google-cloud/asset @google-cloud/billing \
  @google-cloud/compute @google-cloud/storage @google-cloud/monitoring \
  google-auth-library @modelcontextprotocol/sdk date-fns zod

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
1. `src/types.ts` - GCP-specific type definitions
2. `src/collectors/cost-collector.ts` - BigQuery billing export integration
3. `src/collectors/resource-collector.ts` - Cloud Asset API queries
4. `src/analyzers/optimization-analyzer.ts` - Cost optimization logic
5. `src/index.ts` - MCP server entry point with 11 tools

**Tools to Implement:**
1. `get_gcp_cost_summary` - Cost breakdown by service/region
2. `get_gcp_cost_forecast` - 30-day cost projection
3. `get_gcp_cost_trends` - Week-over-week comparison
4. `get_gcp_resources` - Complete resource inventory
5. `get_gcp_compute_instances` - Compute Engine details
6. `get_gcp_optimization_recommendations` - AI-powered savings
7. `get_gcp_rightsizing_recommendations` - Instance rightsizing
8. `get_gcp_idle_resources` - Unused resources
9. `get_gcp_storage_optimization` - Disk/Bucket optimization
10. `get_gcp_cost_by_service` - Service-level costs
11. `get_gcp_cost_by_region` - Region-level costs

---

### Phase 2: Database Schema Updates (15 minutes)

#### Verify Existing Schema Supports GCP

**No changes needed!** The existing `prisma/schema.prisma` already supports GCP:

```prisma
model CloudCredential {
  provider String // aws, azure, gcp ✅
  credentials Json @db.JsonB // Encrypted GCP service account JSON ✅
  // ...
}

model CostData {
  provider String // aws, azure, gcp ✅
  service String? // GCP service names ✅
  region String? // GCP regions ✅
  // ...
}

model CloudResource {
  provider String // aws, azure, gcp ✅
  resourceType String // gcp_instance, gcp_disk, etc. ✅
  // ...
}
```

**Action:** Run migrations to ensure schema is up to date:
```bash
npx prisma migrate dev --name gcp_support
npx prisma generate
```

---

### Phase 3: API Endpoints for GCP (1-2 hours)

#### Step 3.1: Create GCP Cost API

**File:** `app/api/gcp/costs/route.ts`

**Features:**
- Multi-tenant isolation (`WHERE tenantId = ?`)
- Billing period filters (current month, last N months, YTD, custom)
- Multi-currency support (USD, INR, BOTH)
- Cost forecasting
- Month-over-month comparison
- Caching (5-minute TTL)

**Endpoint:** `GET /api/gcp/costs?view=current_month&currency=USD`

#### Step 3.2: Create GCP Resources API

**File:** `app/api/gcp/resources/route.ts`

**Features:**
- Resource inventory
- Filters: resourceType, state, region
- Summary statistics
- Caching (10-minute TTL)

**Endpoint:** `GET /api/gcp/resources`

#### Step 3.3: Update Data Collection API

**File:** `app/api/collect-data/route.ts`

**Modifications:**
- Add `else if (provider === 'gcp')` branch
- Query BigQuery billing export
- Call Cloud Asset API
- Store in same database tables (multi-provider support)
- Update `McpCollectionJob` with GCP metadata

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
    provider: { in: ['aws', 'azure', 'gcp'] }, // Add gcp here
  },
});

// The rest remains the same - it will call /api/collect-data
// which now handles GCP via the provider field
```

**No major changes needed!** The collector is already provider-agnostic.

---

### Phase 5: Frontend Integration (1-2 hours)

#### Step 5.1: Update GCP Dashboard Page

**File:** `app/clouds/gcp/page.tsx`

**Changes:**
- Replace mock data with real API calls
- Use `BillingPeriodFilter` component (already exists)
- Fetch from `/api/gcp/costs`
- Display cost charts using Recharts
- Show resource inventory from `/api/gcp/resources`

**Components to Reuse:**
- `components/BillingPeriodFilter.tsx` ✅ (already exists)
- `components/ui/*` ✅ (Radix UI components)

#### Step 5.2: Credential Management UI

**File:** `app/settings/credentials/page.tsx` (or similar)

**Features:**
- Add GCP credentials form (upload service account JSON file)
- Auto-detect project ID from JSON
- Encrypt before saving
- Test connection button
- Multi-cloud credential list

---

### Phase 6: Testing & Validation (1-2 hours)

#### Test Checklist

**Authentication:**
- [ ] GCP Service Account credentials work
- [ ] Credentials are encrypted in database
- [ ] Multi-tenant isolation (Tenant A can't see Tenant B's data)

**Cost Collection:**
- [ ] Current month costs match GCP Console
- [ ] Historical costs are accurate
- [ ] Service breakdown is correct
- [ ] Region breakdown is correct
- [ ] Currency conversion works (USD, INR, BOTH)

**Resource Collection:**
- [ ] All Compute instances are discovered
- [ ] All Disks are tracked
- [ ] Storage Buckets are listed
- [ ] Cloud SQL instances are found
- [ ] Resource metadata is complete

**API Endpoints:**
- [ ] `/api/gcp/costs` returns correct data
- [ ] `/api/gcp/resources` works with filters
- [ ] Caching reduces database queries
- [ ] Error handling works (invalid credentials, etc.)

**Background Collection:**
- [ ] Auto-runs every 5 minutes
- [ ] Handles GCP credentials
- [ ] Updates `McpCollectionJob` status
- [ ] Logs success/failure

**Frontend:**
- [ ] GCP dashboard displays real data
- [ ] Billing period filter works
- [ ] Currency switcher works
- [ ] Charts render correctly
- [ ] Export functionality works

---

## 🔄 GCP-Specific Implementation Details

### GCP Cloud Billing via BigQuery

**Setup:**
1. Enable Cloud Billing Export to BigQuery
2. GCP automatically creates dataset: `billing_export_v1_{BILLING_ACCOUNT_ID}`
3. Daily updates with previous day's costs

**BigQuery Query:**
```sql
SELECT
  DATE(usage_start_time) as date,
  service.description as service,
  location.region as region,
  SUM(cost) as total_cost,
  currency
FROM `project-id.billing_export_v1_XXXXXX.gcp_billing_export_v1_XXXXXX`
WHERE DATE(usage_start_time) BETWEEN '2025-11-01' AND '2025-11-05'
  AND cost > 0
GROUP BY date, service, region, currency
ORDER BY date, total_cost DESC
```

**TypeScript Implementation:**
```typescript
import { BigQuery } from '@google-cloud/bigquery';

export class GCPCostCollector {
  async getCosts(projectId: string, billingAccountId: string, startDate: Date, endDate: Date) {
    const bigquery = new BigQuery({ projectId });

    const query = `
      SELECT
        DATE(usage_start_time) as date,
        service.description as service,
        location.region as region,
        SUM(cost) as total_cost,
        currency
      FROM \`${projectId}.billing_export_v1_${billingAccountId}.gcp_billing_export_v1_${billingAccountId}\`
      WHERE DATE(usage_start_time) BETWEEN @startDate AND @endDate
        AND cost > 0
      GROUP BY date, service, region, currency
      ORDER BY date, total_cost DESC
    `;

    const options = {
      query,
      params: {
        startDate: startDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
      },
    };

    const [rows] = await bigquery.query(options);
    return rows;
  }
}
```

**Map to CostData model:**
```typescript
for (const row of rows) {
  await db.costData.upsert({
    where: {
      tenantId_credentialId_date_service_region: {
        tenantId,
        credentialId,
        date: new Date(row.date.value),
        service: row.service,
        region: row.region,
      },
    },
    create: {
      tenantId,
      credentialId,
      provider: 'gcp',
      date: new Date(row.date.value),
      service: row.service,
      region: row.region || 'global',
      totalCost: row.total_cost,
      currency: row.currency,
    },
  });
}
```

### GCP Cloud Asset API

**List All Resources:**
```typescript
import { AssetServiceClient } from '@google-cloud/asset';

export class GCPResourceCollector {
  async getAllResources(projectId: string) {
    const client = new AssetServiceClient();
    const parent = `projects/${projectId}`;

    const request = {
      parent,
      assetTypes: [
        'compute.googleapis.com/Instance',
        'compute.googleapis.com/Disk',
        'storage.googleapis.com/Bucket',
        'sqladmin.googleapis.com/Instance',
      ],
    };

    const [assets] = await client.searchAllResources(request);
    return assets;
  }

  async getComputeInstances(projectId: string) {
    const client = new AssetServiceClient();
    const parent = `projects/${projectId}`;

    const request = {
      parent,
      assetTypes: ['compute.googleapis.com/Instance'],
    };

    const [instances] = await client.searchAllResources(request);
    return instances;
  }
}
```

**Map to CloudResource model:**
```typescript
for (const asset of assets) {
  await db.cloudResource.upsert({
    where: {
      tenantId_provider_resourceId: {
        tenantId,
        provider: 'gcp',
        resourceId: asset.name,
      },
    },
    create: {
      tenantId,
      credentialId,
      provider: 'gcp',
      resourceType: mapGCPResourceType(asset.assetType),
      resourceId: asset.name,
      name: asset.displayName || asset.name.split('/').pop(),
      region: extractRegion(asset.location),
      state: asset.state,
      tags: asset.labels || {},
      metadata: {
        project: asset.project,
        createTime: asset.createTime,
        updateTime: asset.updateTime,
      },
    },
  });
}
```

### GCP Resource Type Mapping

```typescript
function mapGCPResourceType(gcpType: string): string {
  const mapping: Record<string, string> = {
    'compute.googleapis.com/Instance': 'gcp_compute_instance',
    'compute.googleapis.com/Disk': 'gcp_disk',
    'storage.googleapis.com/Bucket': 'gcp_storage_bucket',
    'sqladmin.googleapis.com/Instance': 'gcp_sql_instance',
    'container.googleapis.com/Cluster': 'gcp_gke_cluster',
    'compute.googleapis.com/Network': 'gcp_vpc',
    'compute.googleapis.com/Address': 'gcp_static_ip',
    'compute.googleapis.com/ForwardingRule': 'gcp_load_balancer',
    'cloudfunctions.googleapis.com/CloudFunction': 'gcp_cloud_function',
  };
  return mapping[gcpType] || 'gcp_resource';
}

function extractRegion(location: string): string {
  // location format: "//compute.googleapis.com/projects/PROJECT/zones/us-central1-a"
  const match = location.match(/\/([\w-]+)-[a-z]$/);
  if (match) {
    return match[1]; // "us-central1"
  }
  return location;
}
```

---

## 🚀 Deployment Checklist

### Environment Variables

**Add to `.env`:**
```bash
# GCP Configuration (Optional - for testing)
GCP_PROJECT_ID=your-project-id
GCP_SERVICE_ACCOUNT_KEY_PATH=/path/to/service-account-key.json
GCP_BILLING_ACCOUNT_ID=01XXXX-XXXXXX-XXXXXX

# Existing (reuse)
DATABASE_URL=postgresql://...
REDIS_URL=redis://localhost:6379
ENCRYPTION_KEY=your-32-byte-key
NEXTAUTH_SECRET=your-jwt-secret
AUTO_START_COLLECTOR=true
```

### Pre-Deployment Steps

1. **Create GCP Service Account:**
```bash
gcloud iam service-accounts create finops-collector \
  --display-name="FinOps Data Collector"
```

2. **Grant Permissions:**
```bash
gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:finops-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/billing.viewer"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:finops-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/cloudasset.viewer"

gcloud projects add-iam-policy-binding PROJECT_ID \
  --member="serviceAccount:finops-collector@PROJECT_ID.iam.gserviceaccount.com" \
  --role="roles/bigquery.dataViewer"
```

3. **Enable APIs:**
```bash
gcloud services enable cloudbilling.googleapis.com
gcloud services enable cloudasset.googleapis.com
gcloud services enable bigquery.googleapis.com
gcloud services enable compute.googleapis.com
```

4. **Export Billing to BigQuery:**
```bash
# Via Console:
# 1. Go to Billing > Billing export
# 2. Select "BigQuery export"
# 3. Choose project and dataset
# 4. Enable "Standard usage cost data"
# 5. Enable "Detailed usage cost data" (optional)
```

5. **Create Service Account Key:**
```bash
gcloud iam service-accounts keys create finops-key.json \
  --iam-account=finops-collector@PROJECT_ID.iam.gserviceaccount.com
```

6. **Test Credentials:**
```bash
# Set environment variable
export GOOGLE_APPLICATION_CREDENTIALS=./finops-key.json

# Test BigQuery access
gcloud auth activate-service-account --key-file=finops-key.json
gcloud projects list
```

7. **Database Migration:**
```bash
npx prisma migrate dev
npx prisma generate
```

8. **Build & Test:**
```bash
# Build GCP MCP Server
cd mcp-servers/gcp-finops
npm run build

# Test locally
node dist/index.js

# Build Next.js app
cd ../..
npm run build
```

---

## 📊 Cost Comparison: GCP vs AWS vs Azure

### Similar Services Mapping

| AWS Service | Azure Service | GCP Service | Resource Type |
|-------------|---------------|-------------|---------------|
| EC2 | Virtual Machines | Compute Engine | Compute |
| EBS | Managed Disks | Persistent Disk | Storage |
| S3 | Blob Storage | Cloud Storage | Object Storage |
| RDS | SQL Database | Cloud SQL | Database |
| VPC | Virtual Network | VPC Network | Networking |
| Elastic IP | Public IP | Static IP | Networking |
| ELB | Load Balancer | Cloud Load Balancing | Networking |
| Lambda | Functions | Cloud Functions | Serverless |
| EKS | AKS | GKE | Kubernetes |

### Cost Data Structure (Identical)

All three providers use the same database schema:
```prisma
model CostData {
  provider String // 'aws', 'azure', or 'gcp'
  service String // 'Amazon EC2', 'Virtual Machines', or 'Compute Engine'
  region String // 'us-east-1', 'East US', or 'us-central1'
  totalCost Decimal
  currency String // 'USD'
  // ...
}
```

---

## 🔧 Optimization Recommendations

### GCP-Specific Recommendations

**1. Right-Sizing Compute Instances:**
- Analyze CPU/Memory utilization
- Recommend smaller machine types
- Example: "n1-standard-4 → n1-standard-2" = 50% savings

**2. Committed Use Discounts (CUDs):**
- 1-year or 3-year commitments
- Up to 57% savings for Compute Engine
- Up to 70% savings for memory-optimized
- Analyze usage patterns

**3. Sustained Use Discounts:**
- Automatic discounts for running instances
- Up to 30% off for instances running >25% of month
- No upfront commitment needed

**4. Idle Resources:**
- Stopped instances (disks still incur costs)
- Unattached persistent disks
- Unused static IPs ($0.01/hour = $7.20/month each)
- Empty Cloud Storage buckets with lifecycle costs

**5. Storage Optimization:**
- Move cold data to Nearline or Coldline storage
- Delete old snapshots
- Use Standard storage only when needed (vs SSD)

**6. Preemptible VMs:**
- Up to 80% discount
- Suitable for batch jobs, fault-tolerant workloads
- Max 24-hour runtime

---

## 📝 Code Examples

### Example: GCP Cost Collector (BigQuery)

```typescript
// mcp-servers/gcp-finops/src/collectors/cost-collector.ts
import { BigQuery } from '@google-cloud/bigquery';
import { format } from 'date-fns';

export class GCPCostCollector {
  private bigquery: BigQuery;

  constructor(projectId: string) {
    this.bigquery = new BigQuery({ projectId });
  }

  async getCostSummary(
    billingAccountId: string,
    startDate: Date,
    endDate: Date
  ) {
    const datasetId = `billing_export_v1_${billingAccountId.replace(/-/g, '_')}`;
    const tableId = `gcp_billing_export_v1_${billingAccountId.replace(/-/g, '_')}`;

    const query = `
      SELECT
        DATE(usage_start_time) as date,
        service.description as service,
        IFNULL(location.region, 'global') as region,
        SUM(cost) as total_cost,
        currency
      FROM \`${this.bigquery.projectId}.${datasetId}.${tableId}\`
      WHERE DATE(usage_start_time) BETWEEN @startDate AND @endDate
        AND cost > 0
      GROUP BY date, service, region, currency
      ORDER BY date DESC, total_cost DESC
    `;

    const options = {
      query,
      params: {
        startDate: format(startDate, 'yyyy-MM-dd'),
        endDate: format(endDate, 'yyyy-MM-dd'),
      },
    };

    const [rows] = await this.bigquery.query(options);

    return rows.map(row => ({
      date: row.date.value,
      service: row.service,
      region: row.region,
      totalCost: parseFloat(row.total_cost),
      currency: row.currency,
    }));
  }

  async getCostByService(startDate: Date, endDate: Date) {
    // Similar query grouped by service only
  }

  async getCostByRegion(startDate: Date, endDate: Date) {
    // Similar query grouped by region only
  }

  async getForecast(historicalDays: number = 30) {
    // Calculate daily average from historical data
    // Project forward to month-end
  }
}
```

### Example: GCP Resource Collector

```typescript
// mcp-servers/gcp-finops/src/collectors/resource-collector.ts
import { AssetServiceClient } from '@google-cloud/asset';
import { Compute } from '@google-cloud/compute';

export class GCPResourceCollector {
  private assetClient: AssetServiceClient;
  private computeClient: Compute;

  constructor() {
    this.assetClient = new AssetServiceClient();
    this.computeClient = new Compute();
  }

  async getAllResources(projectId: string) {
    const parent = `projects/${projectId}`;

    const [assets] = await this.assetClient.searchAllResources({
      scope: parent,
      assetTypes: [
        'compute.googleapis.com/Instance',
        'compute.googleapis.com/Disk',
        'storage.googleapis.com/Bucket',
        'sqladmin.googleapis.com/Instance',
        'container.googleapis.com/Cluster',
      ],
    });

    return assets.map(asset => ({
      id: asset.name,
      name: asset.displayName || asset.name?.split('/').pop(),
      type: asset.assetType,
      project: asset.project,
      location: asset.location,
      state: asset.state,
      labels: asset.labels || {},
      createTime: asset.createTime,
      updateTime: asset.updateTime,
    }));
  }

  async getComputeInstances(projectId: string, zone: string) {
    const [instances] = await this.computeClient.instances.list({
      project: projectId,
      zone,
    });

    return instances.map(instance => ({
      id: instance.id,
      name: instance.name,
      machineType: instance.machineType?.split('/').pop(),
      status: instance.status,
      zone: instance.zone?.split('/').pop(),
      cpuPlatform: instance.cpuPlatform,
      networkInterfaces: instance.networkInterfaces,
      disks: instance.disks,
      metadata: instance.metadata,
      labels: instance.labels,
    }));
  }

  async getDisks(projectId: string, zone: string) {
    const [disks] = await this.computeClient.disks.list({
      project: projectId,
      zone,
    });

    return disks.map(disk => ({
      id: disk.id,
      name: disk.name,
      sizeGb: disk.sizeGb,
      type: disk.type?.split('/').pop(),
      status: disk.status,
      zone: disk.zone?.split('/').pop(),
      users: disk.users, // Attached instances
      labels: disk.labels,
    }));
  }
}
```

### Example: GCP MCP Server Entry Point

```typescript
// mcp-servers/gcp-finops/src/index.ts
#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { GCPCostCollector } from "./collectors/cost-collector.js";
import { GCPResourceCollector } from "./collectors/resource-collector.js";

const server = new Server(
  {
    name: "gcp-finops-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_gcp_cost_summary",
        description: "Get GCP cost summary with breakdown by service and region",
        inputSchema: {
          type: "object",
          properties: {
            projectId: { type: "string" },
            billingAccountId: { type: "string" },
            startDate: { type: "string" },
            endDate: { type: "string" },
          },
          required: ["projectId", "billingAccountId", "startDate", "endDate"],
        },
      },
      {
        name: "get_gcp_resources",
        description: "Get all GCP resources in a project",
        inputSchema: {
          type: "object",
          properties: {
            projectId: { type: "string" },
          },
          required: ["projectId"],
        },
      },
      // ... 9 more tools
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "get_gcp_cost_summary": {
      const collector = new GCPCostCollector(args.projectId);
      const costs = await collector.getCostSummary(
        args.billingAccountId,
        new Date(args.startDate),
        new Date(args.endDate)
      );
      return { content: [{ type: "text", text: JSON.stringify(costs, null, 2) }] };
    }

    case "get_gcp_resources": {
      const collector = new GCPResourceCollector();
      const resources = await collector.getAllResources(args.projectId);
      return { content: [{ type: "text", text: JSON.stringify(resources, null, 2) }] };
    }

    // ... handle other tools
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
```

---

## 🎯 Success Criteria

### Functional Requirements
- ✅ GCP credentials can be added and encrypted
- ✅ Background collector syncs GCP data every 5 minutes
- ✅ Cost data matches GCP Cloud Console
- ✅ All GCP resources are discovered and tracked
- ✅ Multi-currency support works (USD, INR, BOTH)
- ✅ Billing period filters work correctly
- ✅ Cost forecasting is accurate
- ✅ Optimization recommendations are generated
- ✅ Multi-tenant isolation is enforced
- ✅ API endpoints return correct data

### Performance Requirements
- ✅ API responses < 2 seconds (with caching)
- ✅ Background collection completes in < 5 minutes per tenant
- ✅ BigQuery queries are optimized (cost < $0.01 per run)
- ✅ Redis caching reduces API calls

### Security Requirements
- ✅ GCP credentials are encrypted (AES-256-CBC)
- ✅ Service Account has minimal permissions
- ✅ Tenant data is isolated (no cross-tenant access)
- ✅ API authentication via JWT
- ✅ Rate limiting on API endpoints

---

## 🚧 Known Limitations & Future Enhancements

### Current Limitations
1. **BigQuery Export Required** - Must manually enable billing export to BigQuery
2. **Daily Granularity Only** - GCP billing data updates daily (not real-time)
3. **Single Project Only** - Does not support organization-level aggregation (yet)
4. **No Anomaly Detection** - Future enhancement

### Future Enhancements
- **GCP Recommender API Integration** - Built-in GCP recommendations
- **Cloud Monitoring Metrics** - Real-time performance data
- **Budget Alerts** - Proactive cost alerts
- **Carbon Footprint Tracking** - GCP's carbon data
- **Multi-Project Support** - Organization-level aggregation
- **Cloud Run Costs** - Serverless container costs
- **BigQuery Costs** - Data warehouse cost tracking

---

## 📞 Support & Troubleshooting

### Common Issues

**Issue 1: "BigQuery dataset not found"**
- **Solution:** Enable Cloud Billing export to BigQuery first
- **Check:** Go to Billing > Billing export in GCP Console

**Issue 2: "Permission denied" error**
- **Solution:** Verify Service Account has all required roles
- **Check:** `gcloud projects get-iam-policy PROJECT_ID`

**Issue 3: "No cost data returned"**
- **Solution:** GCP billing data has 1-2 day delay
- **Wait:** Check again tomorrow for today's costs

**Issue 4: "Asset API returns empty results"**
- **Solution:** Ensure Cloud Asset API is enabled
- **Check:** `gcloud services list --enabled`

**Issue 5: "Service account key file is too large for database"**
- **Solution:** Store only essential fields, not entire JSON
- **Or:** Store in encrypted file storage, save only file path

---

## 🎉 Summary

This implementation plan provides:
1. ✅ **Complete GCP MCP server** with 11 tools
2. ✅ **Multi-tenant architecture** reusing existing database schema
3. ✅ **Real-time data collection** every 5 minutes
4. ✅ **Cost tracking** via BigQuery billing export
5. ✅ **Resource inventory** via Cloud Asset API
6. ✅ **Optimization recommendations** for cost savings
7. ✅ **Multi-currency support** (USD, INR, BOTH)
8. ✅ **Billing period filters** (7 options)
9. ✅ **Production-ready** with caching, encryption, and error handling

**Estimated Implementation Time:** 8-12 hours

**Ready for both SaaS and On-Premise deployment!**

---

## 🌐 Multi-Cloud Summary

With AWS (✅ Done), Azure (📋 Planned), and GCP (📋 Planned) implemented:

| Feature | AWS | Azure | GCP |
|---------|-----|-------|-----|
| Cost Tracking | ✅ | 📋 | 📋 |
| Resource Inventory | ✅ | 📋 | 📋 |
| Multi-Tenant | ✅ | 📋 | 📋 |
| Real-Time Collection | ✅ | 📋 | 📋 |
| Optimization Recs | ✅ | 📋 | 📋 |
| Multi-Currency | ✅ | 📋 | 📋 |
| Billing Periods | ✅ | 📋 | 📋 |

**Total Implementation Time:** 24-36 hours (all three clouds)

**Let's build the complete multi-cloud FinOps platform! 🚀☁️**
