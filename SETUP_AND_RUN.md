# Multi-Cloud FinOps Platform - Setup & Run Guide

## 🎯 Overview

Complete multi-cloud FinOps platform supporting **AWS, Azure, and GCP** with:
- ✅ Real-time cost tracking from all three cloud providers
- ✅ Resource inventory discovery
- ✅ Cost optimization recommendations
- ✅ Multi-tenant architecture with encrypted credentials
- ✅ TimescaleDB for time-series optimization
- ✅ Single build & run command
- ✅ Separate files per cloud provider
- ✅ Integrated collectors (no standalone MCP servers)

---

## 📁 Project Structure

```
D:\Saas-Claude-API\
├── app/
│   ├── api/
│   │   ├── aws/                    # AWS API endpoints
│   │   │   ├── costs/route.ts
│   │   │   └── resources/route.ts
│   │   ├── azure/                  # Azure API endpoints
│   │   │   ├── costs/route.ts
│   │   │   └── resources/route.ts
│   │   ├── gcp/                    # GCP API endpoints
│   │   │   ├── costs/route.ts
│   │   │   └── resources/route.ts
│   │   └── collect-data/
│   │       └── route.ts            # Multi-provider data collection
│   ├── clouds/
│   │   ├── aws/page.tsx            # AWS dashboard UI
│   │   ├── azure/page.tsx          # Azure dashboard UI
│   │   └── gcp/page.tsx            # GCP dashboard UI
│   └── finops/
│       └── phase1/page.tsx         # Main FinOps dashboard
├── lib/
│   ├── collectors/                 # Integrated cloud collectors
│   │   ├── aws/
│   │   │   └── index.ts            # AWS data collector
│   │   ├── azure/
│   │   │   ├── cost-collector.ts
│   │   │   ├── resource-collector.ts
│   │   │   └── index.ts            # Azure data collector
│   │   └── gcp/
│   │       ├── cost-collector.ts
│   │       ├── resource-collector.ts
│   │       └── index.ts            # GCP data collector
│   ├── background-collector.ts     # Auto-sync for all providers
│   ├── encryption.ts               # AES-256-CBC encryption
│   ├── cache.ts                    # Redis caching
│   └── currency.ts                 # Multi-currency support
├── prisma/
│   ├── schema.prisma               # Multi-provider database schema
│   └── migrations/
│       └── 20251105_enable_timescaledb/
│           └── migration.sql       # TimescaleDB extension
└── components/
    ├── BillingPeriodFilter.tsx     # Shared UI component
    └── ui/                          # Shadcn UI components
```

---

## 🚀 Quick Start

### Prerequisites

1. **Node.js 18+** and **npm 8+**
2. **PostgreSQL 14+** with **TimescaleDB extension**
3. **Redis** (optional but recommended)
4. Cloud provider credentials:
   - **AWS**: Access Key ID + Secret Access Key
   - **Azure**: Service Principal (Tenant ID, Client ID, Client Secret, Subscription ID)
   - **GCP**: Service Account JSON key

### Installation Steps

#### 1. Install Dependencies

```bash
npm install
```

This single command installs all dependencies for AWS, Azure, and GCP SDKs.

#### 2. Setup Environment Variables

Create `.env` file:

```bash
# Database (PostgreSQL with TimescaleDB)
DATABASE_URL="postgresql://user:password@localhost:5432/finops?sslmode=prefer"

# Redis Cache (optional)
REDIS_URL="redis://localhost:6379"
REDIS_PASSWORD=""

# Security
ENCRYPTION_KEY="your-32-byte-encryption-key-here"  # openssl rand -base64 32
NEXTAUTH_SECRET="your-jwt-secret-here"             # openssl rand -base64 32

# Application
NODE_ENV="development"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
PORT=3000

# Background Collector
AUTO_START_COLLECTOR=true
COLLECTION_INTERVAL_MINUTES=5
```

#### 3. Setup Database

```bash
# Run Prisma migrations (includes TimescaleDB setup)
npx prisma migrate dev

# Generate Prisma client
npx prisma generate
```

#### 4. Enable TimescaleDB Extension

```sql
-- Connect to PostgreSQL
psql -U postgres -d finops

-- Enable TimescaleDB
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Convert cost_data to hypertable (already in migration)
SELECT create_hypertable('cost_data', 'created_at', if_not_exists => TRUE);
```

#### 5. Run the Application

**Development mode:**
```bash
npm run dev
```

**Production mode:**
```bash
npm run build
npm start
```

**That's it!** 🎉 The application runs on http://localhost:3000

---

## 📊 How It Works

### Single Build & Run

All cloud provider integrations are built together:

```bash
npm run dev    # Compiles TypeScript for AWS, Azure, GCP collectors
               # Starts Next.js dev server
               # Automatically starts background collector
```

### Data Collection Flow

```
User adds credentials → Encrypted in database → Background collector runs every 5min
                                                         ↓
                              AWS Collector ←→ Azure Collector ←→ GCP Collector
                                   ↓                ↓                  ↓
                              Cost Data      +  Cost Data       +  Cost Data
                              Resources         Resources          Resources
                                   ↓                ↓                  ↓
                                   └────────────────┴──────────────────┘
                                                    ↓
                                            PostgreSQL + TimescaleDB
                                                    ↓
                                            Redis Cache (5-10min TTL)
                                                    ↓
                                      API Endpoints (/api/aws, /api/azure, /api/gcp)
                                                    ↓
                                            React UI Dashboards
```

### Separate Files Per Provider

**AWS Collector:** `lib/collectors/aws/index.ts` (955 lines)
- AWS SDK: CostExplorer, EC2, S3, RDS
- Collects costs and resources
- Stores in database with `provider='aws'`

**Azure Collector:** `lib/collectors/azure/index.ts`
- Azure SDK: CostManagement, ResourceGraph, Compute, Storage, SQL, Network
- Collects costs and resources
- Stores in database with `provider='azure'`

**GCP Collector:** `lib/collectors/gcp/index.ts`
- Google Cloud SDK: BigQuery, Cloud Asset API
- Collects costs from BigQuery billing export
- Stores in database with `provider='gcp'`

**Main API Route:** `app/api/collect-data/route.ts` (100 lines)
- Receives credentialId
- Identifies provider (aws/azure/gcp)
- Dynamically imports the correct collector
- Runs collection in background

---

## 🔧 Configuration

### Adding Cloud Credentials

#### AWS Credentials

```json
{
  "accessKeyId": "AKIAIOSFODNN7EXAMPLE",
  "secretAccessKey": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
  "region": "us-east-1"
}
```

Store via: POST `/api/credentials` with `provider: "aws"`

#### Azure Credentials

```json
{
  "tenantId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "clientId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx",
  "clientSecret": "your-client-secret",
  "subscriptionId": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
}
```

Store via: POST `/api/credentials` with `provider: "azure"`

#### GCP Credentials

```json
{
  "projectId": "your-project-id",
  "clientEmail": "service-account@project.iam.gserviceaccount.com",
  "privateKey": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "billingAccountId": "01XXXX-XXXXXX-XXXXXX"
}
```

Store via: POST `/api/credentials` with `provider: "gcp"`

All credentials are **encrypted with AES-256-CBC** before storage.

---

## 📦 Dependencies

### Core Framework
- `next@14.0.4` - React framework
- `react@18.2.0` - UI library
- `@prisma/client@5.22.0` - Database ORM
- `ioredis@5.8.1` - Redis caching

### AWS SDK
- `@aws-sdk/client-cost-explorer`
- `@aws-sdk/client-ec2`
- `@aws-sdk/client-s3`
- `@aws-sdk/client-rds`

### Azure SDK
- `@azure/arm-costmanagement`
- `@azure/arm-resourcegraph`
- `@azure/arm-compute`
- `@azure/arm-storage`
- `@azure/arm-sql`
- `@azure/arm-network`
- `@azure/identity`

### GCP SDK
- `@google-cloud/bigquery`
- `@google-cloud/asset`
- `@google-cloud/compute`
- `@google-cloud/storage`
- `@google-cloud/billing`

### UI Components
- `@radix-ui/*` - Accessible UI primitives
- `recharts@2.8.0` - Data visualization
- `lucide-react@0.294.0` - Icons
- `tailwindcss@3.3.5` - Styling

---

## 🎯 API Endpoints

### AWS
- `GET /api/aws/costs?view=current_month&currency=USD`
- `GET /api/aws/resources?resourceType=ec2_instance`

### Azure
- `GET /api/azure/costs?view=current_month&currency=USD`
- `GET /api/azure/resources?resourceType=azure_vm`

### GCP
- `GET /api/gcp/costs?view=current_month&currency=USD`
- `GET /api/gcp/resources?resourceType=gcp_compute_instance`

### Multi-Provider
- `POST /api/collect-data` - Trigger data collection
  ```json
  {
    "credentialId": "uuid-of-credential"
  }
  ```

---

## 🔍 Testing

### 1. Test Database Connection

```bash
npx prisma studio  # Opens database GUI at http://localhost:5555
```

### 2. Test Background Collector

```bash
# Check logs in console
npm run dev

# Should see:
# 🚀 Starting background data collector...
# ✅ Background collector started
```

### 3. Test Data Collection

```bash
# Via API
curl -X POST http://localhost:3000/api/collect-data \
  -H "Content-Type: application/json" \
  -d '{"credentialId": "your-credential-id"}'

# Via UI
# 1. Go to http://localhost:3000/settings/credentials
# 2. Add AWS/Azure/GCP credentials
# 3. Click "Collect Data" button
# 4. Monitor job status in console logs
```

### 4. Test Cost API

```bash
# AWS
curl "http://localhost:3000/api/aws/costs?view=current_month&currency=USD"

# Azure
curl "http://localhost:3000/api/azure/costs?view=current_month&currency=USD"

# GCP
curl "http://localhost:3000/api/gcp/costs?view=current_month&currency=USD"
```

---

## 🐛 Troubleshooting

### Issue: "TimescaleDB extension not found"

**Solution:**
```bash
# Install TimescaleDB
# Ubuntu/Debian:
sudo apt install timescaledb-postgresql-14

# macOS:
brew install timescaledb

# Then enable in PostgreSQL:
psql -U postgres -d finops -c "CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;"
```

### Issue: "AWS/Azure/GCP authentication failed"

**Solution:**
- Check credential format matches examples above
- Verify IAM permissions (see AZURE_FINOPS_MCP_IMPLEMENTATION.md and GCP_FINOPS_MCP_IMPLEMENTATION.md)
- Test credentials using cloud provider CLI first

### Issue: "Redis connection failed"

**Solution:**
- Redis is optional; app works without it (slower)
- Install Redis: `brew install redis` or `sudo apt install redis-server`
- Or disable Redis by commenting out REDIS_URL in `.env`

---

## 📚 Additional Documentation

- `AZURE_FINOPS_MCP_IMPLEMENTATION.md` - Azure setup guide
- `GCP_FINOPS_MCP_IMPLEMENTATION.md` - GCP setup guide
- `DEPLOYMENT_READINESS_CHECKLIST.md` - Production deployment
- `FINOPS_BILLING_IMPLEMENTATION.md` - Billing features

---

## 🎉 Summary

### What You Get

✅ **Single Command**: `npm run dev` runs everything
✅ **Three Cloud Providers**: AWS, Azure, GCP fully integrated
✅ **Separate Files**: Clean code organization per provider
✅ **Real-Time Data**: Background collector syncs every 5 minutes
✅ **Multi-Tenant**: Secure credential isolation
✅ **Time-Series Optimized**: TimescaleDB for fast queries
✅ **Multi-Currency**: USD, INR, or both
✅ **Production Ready**: Encryption, caching, error handling

### Next Steps

1. ✅ Run `npm install`
2. ✅ Setup `.env` file
3. ✅ Run `npx prisma migrate dev`
4. ✅ Run `npm run dev`
5. ✅ Add cloud credentials via UI
6. ✅ Watch data flow in!

**Your multi-cloud FinOps platform is ready! 🚀☁️**
