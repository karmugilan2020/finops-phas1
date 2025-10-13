# CloudOptima Multi-Tenant Setup Guide

## Quick Start Guide

This guide will help you set up the multi-tenant PostgreSQL and Redis architecture for CloudOptima FinOps.

---

## Prerequisites

✅ **PostgreSQL 14+** installed locally
✅ **Redis 6+** installed locally
✅ **Node.js 18+** installed
✅ **npm 8+** installed

---

## Step 1: Install Dependencies

```bash
npm install
```

This installs:
- `@prisma/client` - Prisma ORM client
- `prisma` - Prisma CLI (dev dependency)
- `ioredis` - Redis client
- `bcryptjs` - Password hashing
- `jsonwebtoken` - JWT authentication

---

## Step 2: PostgreSQL Setup

### Option A: Local PostgreSQL (Already Installed)

```bash
# Create database
psql -U postgres -c "CREATE DATABASE cloudoptima_finops;"

# Verify connection
psql -U postgres -d cloudoptima_finops -c "SELECT version();"
```

### Option B: Docker PostgreSQL

```bash
docker run --name cloudoptima-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=cloudoptima_finops \
  -p 5432:5432 \
  -d postgres:15
```

---

## Step 3: Redis Setup

### Option A: Local Redis

```bash
# Start Redis
redis-server

# Verify
redis-cli ping
# Should return: PONG
```

### Option B: Docker Redis

```bash
docker run --name cloudoptima-redis \
  -p 6379:6379 \
  -d redis:7
```

---

## Step 4: Environment Variables

The `.env` file has been created with default settings:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/cloudoptima_finops"
REDIS_URL="redis://localhost:6379"
ENCRYPTION_KEY="cloudoptima-encryption-key-32bytes-change-this-in-production"
```

**For Production:** Generate secure keys:
```bash
# Generate NEXTAUTH_SECRET
openssl rand -base64 32

# Generate ENCRYPTION_KEY (32 bytes in hex)
openssl rand -hex 32
```

---

## Step 5: Initialize Prisma

```bash
# Generate Prisma Client
npm run db:generate

# Create initial migration
npm run db:migrate

# This will prompt for migration name, e.g., "init"
```

---

## Step 6: Seed Database

```bash
# Create seed file first
npm run db:seed
```

This creates:
- ✅ Sample tenant: "Acme Corporation"
- ✅ Admin user: admin@acme.com / password123
- ✅ Sample AWS credentials (mock)
- ✅ Sample cost data
- ✅ Sample resources

---

## Step 7: Verify Setup

### Check Database

```bash
# Open Prisma Studio (GUI)
npm run db:studio
```

Visit: http://localhost:5555

You should see:
- 1 tenant (Acme Corporation)
- 1 user (admin@acme.com)
- Sample cost data
- Sample resources

### Check Redis

```bash
redis-cli
> KEYS tenant:*
> GET tenant:some-key
```

---

## Database Commands

```bash
# Generate Prisma Client (after schema changes)
npm run db:generate

# Create new migration
npm run db:migrate

# View database in browser
npm run db:studio

# Reset database (WARNING: deletes all data)
npm run db:reset

# Seed with sample data
npm run db:seed
```

---

## Database Schema Overview

### Core Tables Created

1. **tenants** - Organizations using the platform
2. **users** - Users belonging to tenants
3. **cloud_credentials** - AWS/Azure/GCP credentials per tenant
4. **cost_data** - Historical cost data
5. **cloud_resources** - EC2, EBS, S3, RDS resources
6. **recommendations** - AI-powered optimization suggestions
7. **mcp_collection_jobs** - Background job tracking

---

## Testing Multi-Tenancy

### 1. Create a Test Tenant

```bash
# Using psql
psql -U postgres -d cloudoptima_finops

-- Insert tenant
INSERT INTO tenants (name, slug, plan)
VALUES ('Test Company', 'test-company', 'professional');

-- Insert user
INSERT INTO users (tenant_id, email, name, role)
VALUES (
  (SELECT id FROM tenants WHERE slug = 'test-company'),
  'user@test.com',
  'Test User',
  'admin'
);
```

### 2. Test API Endpoints

```bash
# Get tenants
curl http://localhost:3001/api/tenants

# Get tenant by ID
curl http://localhost:3001/api/tenants/{tenant_id}

# Get tenant costs
curl http://localhost:3001/api/costs?tenantId={tenant_id}
```

---

## Redis Cache Structure

### Cache Keys Pattern

```
tenant:{tenant_id}:cost:summary:{date}
tenant:{tenant_id}:resources:aws
tenant:{tenant_id}:recommendations
tenant:{tenant_id}:forecast
```

### Example Cache Operations

```javascript
// Store cost summary
await redis.set(
  'tenant:uuid:cost:summary:2025-01-31',
  JSON.stringify(costData),
  'EX',
  3600 // TTL: 1 hour
);

// Retrieve from cache
const cached = await redis.get('tenant:uuid:cost:summary:2025-01-31');
const data = JSON.parse(cached);
```

---

## Troubleshooting

### Issue: Cannot connect to PostgreSQL

```bash
# Check if PostgreSQL is running
pg_isready

# Check connection string
psql "postgresql://postgres:postgres@localhost:5432/cloudoptima_finops"
```

### Issue: Prisma migration fails

```bash
# Reset and start fresh
npm run db:reset

# Generate client again
npm run db:generate

# Create migration
npm run db:migrate
```

### Issue: Redis connection refused

```bash
# Check if Redis is running
redis-cli ping

# Start Redis
redis-server
```

### Issue: Port already in use

```bash
# PostgreSQL (change port in DATABASE_URL)
DATABASE_URL="postgresql://postgres:postgres@localhost:5433/cloudoptima_finops"

# Redis (change port in REDIS_URL)
REDIS_URL="redis://localhost:6380"
```

---

## Development Workflow

### Making Schema Changes

1. Update `prisma/schema.prisma`
2. Create migration:
   ```bash
   npm run db:migrate
   ```
3. Prisma Client is automatically regenerated

### Adding New Tables

```prisma
model NewTable {
  id        String   @id @default(uuid())
  tenantId  String   @map("tenant_id")
  tenant    Tenant   @relation(fields: [tenantId], references: [id])

  createdAt DateTime @default(now()) @map("created_at")

  @@index([tenantId])
  @@map("new_table")
}
```

Then run:
```bash
npm run db:migrate
```

---

## Production Deployment

### 1. Use Connection Pooling

```env
DATABASE_URL="postgresql://user:pass@host:5432/db?connection_limit=10&pool_timeout=20"
```

### 2. Enable SSL

```env
DATABASE_URL="postgresql://user:pass@host:5432/db?sslmode=require"
```

### 3. Use Managed Services

- **Database**: AWS RDS, Azure PostgreSQL, Google Cloud SQL
- **Cache**: AWS ElastiCache, Azure Redis, Google Memorystore

### 4. Environment-Specific Configs

```bash
# Development
DATABASE_URL="postgresql://localhost:5432/cloudoptima_dev"

# Staging
DATABASE_URL="postgresql://staging-db:5432/cloudoptima_staging"

# Production
DATABASE_URL="postgresql://prod-db:5432/cloudoptima_prod"
```

---

## Performance Tips

### 1. Use Indexes

All foreign keys and frequently queried columns have indexes:
- `tenant_id` on all tables
- `created_at` for time-series queries
- `status`, `provider`, `type` for filtering

### 2. Use Prepared Statements

Prisma automatically uses prepared statements for security and performance.

### 3. Connection Pooling

```typescript
// lib/db.ts
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const db = globalForPrisma.prisma || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
});

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
```

### 4. Redis Caching Strategy

```typescript
// Cache expensive queries for 1 hour
const cacheKey = `tenant:${tenantId}:costs:${date}`;
const cached = await redis.get(cacheKey);

if (cached) return JSON.parse(cached);

const data = await db.costData.findMany({ where: { tenantId } });
await redis.set(cacheKey, JSON.stringify(data), 'EX', 3600);
```

---

## Security Checklist

✅ **Credentials Encryption**: Cloud credentials encrypted with AES-256
✅ **Password Hashing**: bcrypt for user passwords
✅ **Row-Level Security**: All queries filtered by `tenant_id`
✅ **API Authentication**: JWT tokens for API access
✅ **HTTPS Only**: Force SSL in production
✅ **Input Validation**: Zod schemas for all inputs

---

## Monitoring

### Prisma Metrics

```bash
# Enable query logging
DATABASE_URL="postgresql://...?log=query"
```

### Redis Monitoring

```bash
redis-cli INFO stats
redis-cli INFO memory
redis-cli MONITOR
```

### Application Metrics

Track:
- Tenant count
- Active users per tenant
- API request rate
- Cache hit rate
- Query performance

---

## Next Steps

1. ✅ Install dependencies
2. ✅ Set up PostgreSQL and Redis
3. ✅ Run migrations
4. ✅ Seed database
5. ⏭️ Create tenant management UI
6. ⏭️ Implement authentication
7. ⏭️ Build credential management
8. ⏭️ Update MCP server integration

---

## Support

- **Documentation**: `MULTI_TENANT_ARCHITECTURE.md`
- **Prisma Docs**: https://www.prisma.io/docs
- **Redis Docs**: https://redis.io/docs

For issues, check:
- PostgreSQL logs: `tail -f /var/log/postgresql/postgresql-*.log`
- Redis logs: `tail -f /var/log/redis/redis-server.log`
- Application logs: Check Next.js console

---

**Database setup complete!** 🎉

You now have:
- ✅ Multi-tenant PostgreSQL schema
- ✅ Redis caching ready
- ✅ Sample data seeded
- ✅ Ready for tenant onboarding
