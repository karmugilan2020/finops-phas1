# Multi-Tenant FinOps Architecture with PostgreSQL & Redis

## Overview

This document outlines the multi-tenant architecture for CloudOptima FinOps platform with:
- **PostgreSQL** for persistent data storage
- **Redis** for caching and real-time MCP data
- **Tenant isolation** for secure multi-organization support
- **Cloud credentials management** for AWS, Azure, GCP per tenant

---

## Database Architecture

### 1. Multi-Tenancy Model

We'll use **Row-Level Security (RLS)** with a `tenant_id` column in all tables.

**Benefits:**
- ✅ Single database, multiple tenants
- ✅ Efficient queries with proper indexing
- ✅ Easy to backup and maintain
- ✅ Scalable for thousands of tenants

---

## PostgreSQL Schema

### Core Tables

#### 1. Tenants
```sql
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(100) UNIQUE NOT NULL,
  domain VARCHAR(255),
  status VARCHAR(50) DEFAULT 'active',
  plan VARCHAR(50) DEFAULT 'free', -- free, starter, professional, enterprise

  -- Settings
  settings JSONB DEFAULT '{}',
  features JSONB DEFAULT '{}',

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_tenants_slug ON tenants(slug);
CREATE INDEX idx_tenants_status ON tenants(status);
```

#### 2. Users
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,

  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  name VARCHAR(255),
  role VARCHAR(50) DEFAULT 'viewer', -- admin, cfo, devops, cto, viewer

  -- Profile
  avatar_url VARCHAR(500),
  preferences JSONB DEFAULT '{}',

  -- Authentication
  email_verified BOOLEAN DEFAULT false,
  last_login TIMESTAMP,

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_users_tenant ON users(tenant_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
```

#### 3. Cloud Credentials
```sql
CREATE TABLE cloud_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,

  provider VARCHAR(50) NOT NULL, -- aws, azure, gcp
  name VARCHAR(255) NOT NULL,

  -- Encrypted credentials (use encryption at application level)
  credentials JSONB NOT NULL,

  -- Configuration
  regions TEXT[], -- List of enabled regions
  services TEXT[], -- List of enabled services

  -- Status
  status VARCHAR(50) DEFAULT 'active', -- active, invalid, expired
  last_validated TIMESTAMP,

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_credentials_tenant ON cloud_credentials(tenant_id);
CREATE INDEX idx_credentials_provider ON cloud_credentials(provider);
```

#### 4. Cost Data (Historical)
```sql
CREATE TABLE cost_data (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  credential_id UUID REFERENCES cloud_credentials(id) ON DELETE CASCADE,

  provider VARCHAR(50) NOT NULL,
  date DATE NOT NULL,
  granularity VARCHAR(20) DEFAULT 'DAILY', -- HOURLY, DAILY, MONTHLY

  -- Cost breakdown
  service VARCHAR(100),
  region VARCHAR(100),
  total_cost DECIMAL(15, 2),
  currency VARCHAR(10) DEFAULT 'USD',

  -- Raw data
  raw_data JSONB,

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_cost_tenant ON cost_data(tenant_id);
CREATE INDEX idx_cost_date ON cost_data(date);
CREATE INDEX idx_cost_provider ON cost_data(provider);
CREATE INDEX idx_cost_service ON cost_data(service);
CREATE UNIQUE INDEX idx_cost_unique ON cost_data(tenant_id, credential_id, date, service, region);
```

#### 5. Resources (Cloud Resources)
```sql
CREATE TABLE cloud_resources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  credential_id UUID REFERENCES cloud_credentials(id) ON DELETE CASCADE,

  provider VARCHAR(50) NOT NULL,
  resource_type VARCHAR(100) NOT NULL, -- ec2_instance, ebs_volume, s3_bucket, etc.
  resource_id VARCHAR(255) NOT NULL,

  -- Resource details
  name VARCHAR(255),
  region VARCHAR(100),
  state VARCHAR(50),

  -- Metrics
  monthly_cost DECIMAL(10, 2),
  optimization_score INTEGER,

  -- Metadata
  tags JSONB DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  metrics JSONB DEFAULT '{}',

  -- Timestamps
  discovered_at TIMESTAMP DEFAULT NOW(),
  last_seen TIMESTAMP DEFAULT NOW(),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_resources_tenant ON cloud_resources(tenant_id);
CREATE INDEX idx_resources_type ON cloud_resources(resource_type);
CREATE INDEX idx_resources_provider ON cloud_resources(provider);
CREATE UNIQUE INDEX idx_resources_unique ON cloud_resources(tenant_id, provider, resource_id);
```

#### 6. Recommendations
```sql
CREATE TABLE recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  resource_id UUID REFERENCES cloud_resources(id) ON DELETE SET NULL,

  type VARCHAR(50) NOT NULL, -- rightsizing, unused, storage-optimization, etc.
  provider VARCHAR(50) NOT NULL,
  service VARCHAR(100),

  -- Recommendation details
  title VARCHAR(500) NOT NULL,
  description TEXT,
  reason TEXT,

  -- Financial impact
  current_cost DECIMAL(10, 2),
  projected_cost DECIMAL(10, 2),
  savings DECIMAL(10, 2),
  savings_percentage DECIMAL(5, 2),

  -- Priority
  impact VARCHAR(20), -- high, medium, low
  effort VARCHAR(20), -- high, medium, low
  confidence INTEGER, -- 0-100

  -- Status
  status VARCHAR(50) DEFAULT 'open', -- open, accepted, rejected, implemented

  -- Action steps
  action_steps JSONB,

  -- Timestamps
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  resolved_at TIMESTAMP
);

CREATE INDEX idx_recommendations_tenant ON recommendations(tenant_id);
CREATE INDEX idx_recommendations_status ON recommendations(status);
CREATE INDEX idx_recommendations_type ON recommendations(type);
```

#### 7. MCP Collection Jobs
```sql
CREATE TABLE mcp_collection_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  credential_id UUID REFERENCES cloud_credentials(id) ON DELETE CASCADE,

  provider VARCHAR(50) NOT NULL,
  job_type VARCHAR(50) NOT NULL, -- cost_collection, resource_discovery, recommendations

  -- Status
  status VARCHAR(50) DEFAULT 'pending', -- pending, running, completed, failed
  progress INTEGER DEFAULT 0, -- 0-100

  -- Results
  resources_found INTEGER DEFAULT 0,
  errors_count INTEGER DEFAULT 0,
  error_message TEXT,

  -- Timing
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  duration_seconds INTEGER,

  -- Metadata
  metadata JSONB DEFAULT '{}',

  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_jobs_tenant ON mcp_collection_jobs(tenant_id);
CREATE INDEX idx_jobs_status ON mcp_collection_jobs(status);
CREATE INDEX idx_jobs_created ON mcp_collection_jobs(created_at);
```

---

## Redis Schema

### Cache Keys Pattern

```
tenant:{tenant_id}:cost:summary:{date}
tenant:{tenant_id}:cost:forecast
tenant:{tenant_id}:cost:trends
tenant:{tenant_id}:resources:all
tenant:{tenant_id}:resources:{provider}
tenant:{tenant_id}:recommendations
tenant:{tenant_id}:credentials:{provider}
```

### Cache Structure

#### 1. Cost Summary Cache
```json
{
  "key": "tenant:uuid:cost:summary:2025-01-31",
  "ttl": 3600,
  "data": {
    "totalCost": 47912.45,
    "currency": "USD",
    "dataPoints": [...]
  }
}
```

#### 2. Resource Cache
```json
{
  "key": "tenant:uuid:resources:aws",
  "ttl": 1800,
  "data": {
    "compute": [...],
    "storage": [...],
    "summary": {...}
  }
}
```

#### 3. Recommendations Cache
```json
{
  "key": "tenant:uuid:recommendations",
  "ttl": 7200,
  "data": [
    {
      "id": "rec-001",
      "type": "rightsizing",
      "savings": 140
    }
  ]
}
```

---

## Implementation Plan

### Phase 1: Database Setup (Week 1)

**Tasks:**
1. ✅ Install Prisma ORM
2. ✅ Create database schema
3. ✅ Set up migrations
4. ✅ Create seed data for testing
5. ✅ Test database connections

**Files to Create:**
- `prisma/schema.prisma` - Database schema
- `prisma/migrations/` - Migration files
- `prisma/seed.ts` - Seed data
- `lib/db.ts` - Database connection utility

---

### Phase 2: Tenant Management (Week 1-2)

**Tasks:**
1. ✅ Create tenant CRUD API routes
2. ✅ Implement tenant authentication
3. ✅ Build tenant onboarding flow
4. ✅ Create tenant dashboard

**API Routes:**
- `POST /api/tenants` - Create tenant
- `GET /api/tenants/:id` - Get tenant details
- `PUT /api/tenants/:id` - Update tenant
- `DELETE /api/tenants/:id` - Delete tenant
- `GET /api/tenants/:id/users` - Get tenant users

---

### Phase 3: Cloud Credentials (Week 2)

**Tasks:**
1. ✅ Implement credential encryption
2. ✅ Create credential management UI
3. ✅ Build credential validation
4. ✅ Test multi-cloud connections

**API Routes:**
- `POST /api/credentials` - Add cloud credentials
- `GET /api/credentials` - List credentials
- `PUT /api/credentials/:id` - Update credentials
- `DELETE /api/credentials/:id` - Remove credentials
- `POST /api/credentials/:id/validate` - Validate credentials

---

### Phase 4: Redis Integration (Week 2-3)

**Tasks:**
1. ✅ Set up Redis connection
2. ✅ Implement caching layer
3. ✅ Create cache invalidation logic
4. ✅ Add cache monitoring

**Files:**
- `lib/redis.ts` - Redis client
- `lib/cache.ts` - Caching utilities
- `middleware/cache.ts` - Cache middleware

---

### Phase 5: MCP Server Integration (Week 3)

**Tasks:**
1. ✅ Update MCP server to use PostgreSQL
2. ✅ Implement tenant-aware data collection
3. ✅ Add Redis caching to MCP tools
4. ✅ Create background jobs for data collection

**Updated Files:**
- `mcp-servers/aws-finops/src/db.ts` - Database integration
- `mcp-servers/aws-finops/src/cache.ts` - Redis integration
- `mcp-servers/aws-finops/src/index.ts` - Updated tools

---

### Phase 6: Background Jobs (Week 3-4)

**Tasks:**
1. ✅ Set up job queue (BullMQ)
2. ✅ Create scheduled collection jobs
3. ✅ Implement retry logic
4. ✅ Add job monitoring dashboard

**Jobs:**
- Daily cost collection (all tenants)
- Hourly resource discovery
- Daily recommendations generation
- Weekly cleanup of old data

---

## Security Considerations

### 1. Credential Encryption

```typescript
// Use crypto for encryption
import crypto from 'crypto';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY; // 32 bytes
const IV_LENGTH = 16;

function encrypt(text: string): string {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  return iv.toString('hex') + ':' + encrypted.toString('hex');
}

function decrypt(text: string): string {
  const textParts = text.split(':');
  const iv = Buffer.from(textParts.shift()!, 'hex');
  const encryptedText = Buffer.from(textParts.join(':'), 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(ENCRYPTION_KEY), iv);
  let decrypted = decipher.update(encryptedText);
  decrypted = Buffer.concat([decrypted, decipher.final()]);
  return decrypted.toString();
}
```

### 2. Row-Level Security

```typescript
// Middleware to ensure tenant isolation
export async function getTenantId(req: Request): Promise<string> {
  const user = await getCurrentUser(req);
  return user.tenant_id;
}

// All queries include tenant_id
const resources = await db.cloudResources.findMany({
  where: {
    tenant_id: tenantId,
    provider: 'aws'
  }
});
```

### 3. API Key Management

```sql
CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,

  name VARCHAR(255) NOT NULL,
  key_hash VARCHAR(255) NOT NULL,
  key_prefix VARCHAR(20) NOT NULL,

  scopes TEXT[], -- ['read:costs', 'write:credentials', etc.]

  last_used TIMESTAMP,
  expires_at TIMESTAMP,

  created_at TIMESTAMP DEFAULT NOW(),
  revoked_at TIMESTAMP
);
```

---

## Performance Optimizations

### 1. Database Indexes

All tables have indexes on:
- `tenant_id` for fast filtering
- `created_at` for time-series queries
- Foreign keys for joins
- Unique constraints where applicable

### 2. Redis Caching Strategy

**Cache Hierarchy:**
1. **Level 1** (TTL: 5 min) - Cost summaries, current metrics
2. **Level 2** (TTL: 30 min) - Resource inventory
3. **Level 3** (TTL: 2 hours) - Recommendations, analytics

**Cache Invalidation:**
- On new data collection
- On manual refresh
- On credential update

### 3. Database Connection Pooling

```typescript
// Prisma connection pool
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  pool_timeout = 20
  connection_limit = 10
}
```

---

## Environment Variables

```env
# PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/cloudoptima_finops"

# Redis
REDIS_URL="redis://localhost:6379"
REDIS_PASSWORD=""

# Encryption
ENCRYPTION_KEY="your-32-byte-encryption-key-here"

# MCP
MCP_COLLECTION_INTERVAL_HOURS=24
MCP_CACHE_TTL_SECONDS=3600
```

---

## Migration Strategy

### From Mock Data to PostgreSQL

1. **Create initial migration**
   ```bash
   npx prisma migrate dev --name init
   ```

2. **Seed with sample tenant**
   ```bash
   npx prisma db seed
   ```

3. **Update API routes** to use Prisma
4. **Test with one tenant**
5. **Migrate existing data** (if any)

---

## Monitoring & Observability

### 1. Database Metrics
- Query performance (slow query log)
- Connection pool usage
- Table sizes and growth
- Index usage statistics

### 2. Redis Metrics
- Cache hit rate
- Memory usage
- Key expiration rate
- Connection count

### 3. Application Metrics
- Tenant count
- Active users per tenant
- API request rate per tenant
- Cost collection job status

---

## API Examples

### Create Tenant
```bash
POST /api/tenants
{
  "name": "Acme Corporation",
  "slug": "acme-corp",
  "domain": "acme.com",
  "plan": "professional"
}
```

### Add AWS Credentials
```bash
POST /api/credentials
{
  "provider": "aws",
  "name": "Production AWS Account",
  "credentials": {
    "accessKeyId": "AKIA...",
    "secretAccessKey": "...",
    "region": "us-east-1"
  },
  "regions": ["us-east-1", "us-west-2"],
  "services": ["ec2", "ebs", "s3", "rds"]
}
```

### Get Tenant Costs
```bash
GET /api/costs?startDate=2025-01-01&endDate=2025-01-31
Authorization: Bearer {tenant_api_key}
```

---

## Next Steps

1. **Week 1**: Database schema + Prisma setup
2. **Week 2**: Tenant management + Authentication
3. **Week 3**: Cloud credentials + Redis caching
4. **Week 4**: MCP integration + Background jobs
5. **Week 5**: Testing + Documentation
6. **Week 6**: Production deployment

---

**Total Implementation Time:** 6 weeks

**Priority Order:**
1. PostgreSQL + Prisma setup
2. Tenant authentication
3. Cloud credentials management
4. Redis caching
5. MCP server integration
6. Background jobs

This architecture supports:
- ✅ Multi-tenant isolation
- ✅ Secure credential storage
- ✅ Fast data access with caching
- ✅ Scalable to thousands of tenants
- ✅ Real-time cost optimization
