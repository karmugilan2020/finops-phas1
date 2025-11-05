# Deployment Readiness Checklist - SaaS & On-Premise

## Overview

Comprehensive checklist to ensure your multi-cloud FinOps platform is production-ready for both **SaaS** and **On-Premise** deployments.

---

## 🎯 Deployment Models

### 1. **SaaS Model**
- Multi-tenant hosted solution
- Centralized infrastructure
- Managed by you for multiple customers
- Examples: Heroku, Vercel, AWS/Azure/GCP hosting

### 2. **On-Premise Model**
- Single-tenant deployment
- Customer's own infrastructure
- Self-managed by customer
- Examples: Customer's private cloud, data center

---

## ✅ Current Status Review

### What's Already Working (AWS)

✅ **Multi-Tenant Architecture**
- Database isolation with `tenantId` in all tables
- Encrypted credential storage (AES-256-CBC)
- User authentication with JWT
- Role-based access control

✅ **AWS MCP Server**
- 11 tools for cost and resource data
- Cost Explorer API integration
- EC2, EBS, S3, RDS resource discovery
- Optimization recommendations

✅ **Real-Time Data Collection**
- Background collector runs every 5 minutes
- Auto-syncs data for all active tenants
- Job status tracking with `McpCollectionJob`

✅ **API Endpoints**
- `/api/aws/costs` - Cost data with filters
- `/api/aws/resources` - Resource inventory
- `/api/collect-data` - Manual collection trigger

✅ **Frontend**
- AWS dashboard with real data
- Billing period filters
- Multi-currency support (USD, INR, BOTH)
- Cost charts and forecasts

✅ **Security**
- Credential encryption
- JWT authentication
- Multi-tenant isolation
- Environment variable configuration

### What Needs Implementation

📋 **Azure Support** (see `AZURE_FINOPS_MCP_IMPLEMENTATION.md`)
- Azure MCP server
- Azure API endpoints
- Azure credential management

📋 **GCP Support** (see `GCP_FINOPS_MCP_IMPLEMENTATION.md`)
- GCP MCP server
- GCP API endpoints
- GCP credential management

---

## 🔐 Security Checklist

### Environment Variables

**Required for Production:**

```bash
# Database
DATABASE_URL="postgresql://user:pass@host:5432/dbname?sslmode=require"

# Redis Cache
REDIS_URL="redis://host:6379"
REDIS_PASSWORD="strong-password-here"

# Encryption
ENCRYPTION_KEY="generate-32-byte-key-using-crypto"  # openssl rand -base64 32
NEXTAUTH_SECRET="generate-jwt-secret"               # openssl rand -base64 32

# Application
NODE_ENV="production"
NEXT_PUBLIC_APP_URL="https://yourdomain.com"
PORT=3000

# Background Collector
AUTO_START_COLLECTOR=true
COLLECTION_INTERVAL_MINUTES=5

# Optional: Default Cloud Credentials (for testing)
AWS_ACCESS_KEY_ID=""
AWS_SECRET_ACCESS_KEY=""
AWS_REGION="us-east-1"

AZURE_TENANT_ID=""
AZURE_CLIENT_ID=""
AZURE_CLIENT_SECRET=""
AZURE_SUBSCRIPTION_ID=""

GCP_PROJECT_ID=""
GCP_SERVICE_ACCOUNT_KEY_PATH=""
```

### Security Best Practices

- [ ] **Strong Encryption Keys**
  ```bash
  # Generate 32-byte encryption key
  openssl rand -base64 32

  # Generate JWT secret
  openssl rand -base64 32
  ```

- [ ] **SSL/TLS Configuration**
  - PostgreSQL: Use `?sslmode=require` in connection string
  - Redis: Use TLS connection (rediss://)
  - HTTPS: Configure reverse proxy (Nginx, Caddy, or cloud LB)

- [ ] **Credential Storage**
  - All cloud credentials encrypted before saving
  - Never log decrypted credentials
  - Rotate encryption keys periodically

- [ ] **API Rate Limiting**
  ```typescript
  // Already implemented in some routes
  // Add to all public endpoints:
  import rateLimit from 'express-rate-limit'

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
  })
  ```

- [ ] **Input Validation**
  - Use Zod schemas for all API inputs
  - Sanitize user inputs
  - Validate file uploads (service account keys)

- [ ] **CORS Configuration**
  ```typescript
  // next.config.js
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: process.env.ALLOWED_ORIGINS || 'https://yourdomain.com' },
        ],
      },
    ]
  }
  ```

- [ ] **Helmet.js for Security Headers**
  ```bash
  npm install helmet
  ```

---

## 🗄️ Database Checklist

### PostgreSQL Setup

- [ ] **Production Database**
  - Create dedicated PostgreSQL instance
  - Recommended: PostgreSQL 14+ with PostGIS
  - Storage: Start with 20GB, auto-scale enabled
  - Backups: Daily automated backups with 7-day retention

- [ ] **Connection Pooling**
  ```bash
  # Use PgBouncer or built-in Prisma connection pool
  DATABASE_URL="postgresql://user:pass@host:5432/dbname?connection_limit=10"
  ```

- [ ] **Run Migrations**
  ```bash
  npx prisma migrate deploy  # Production migrations
  npx prisma generate         # Generate Prisma client
  ```

- [ ] **Database Indexes** (Already in schema.prisma)
  - `tenants`: slug, status
  - `users`: tenantId, email, role
  - `cloud_credentials`: tenantId, provider, status
  - `cost_data`: tenantId, date, provider, service
  - `cloud_resources`: tenantId, resourceType, provider
  - `recommendations`: tenantId, status, type

- [ ] **Database Performance**
  - Enable query logging for slow queries (>1s)
  - Monitor connection pool usage
  - Set up database monitoring (DataDog, New Relic, or CloudWatch)

### Redis Setup

- [ ] **Production Redis**
  - Redis 7.0+ recommended
  - Persistence: AOF (Append-Only File) or RDB snapshots
  - Memory: Start with 1GB, scale as needed

- [ ] **Redis Configuration**
  ```redis
  # redis.conf
  maxmemory 1gb
  maxmemory-policy allkeys-lru
  appendonly yes
  ```

- [ ] **Cache Keys Pattern**
  ```
  tenant:{tenantId}:costs:summary:{view}:{currency}:{dates}
  tenant:{tenantId}:resources:list:{filters}
  system:exchange_rate:USD_INR
  ```

- [ ] **Cache TTLs**
  - Cost data: 5 minutes (300 seconds)
  - Resource data: 10 minutes (600 seconds)
  - Exchange rates: 24 hours (86400 seconds)

---

## 🚀 Application Build & Deployment

### Build Process

- [ ] **Install Dependencies**
  ```bash
  npm ci  # Use ci for production (faster, more reliable)
  ```

- [ ] **Build MCP Servers**
  ```bash
  cd mcp-servers/aws-finops && npm run build
  cd ../azure-finops && npm run build    # After implementation
  cd ../gcp-finops && npm run build      # After implementation
  ```

- [ ] **Build Next.js Application**
  ```bash
  npm run build
  ```

- [ ] **Test Build**
  ```bash
  npm start  # Test production build locally
  ```

### Production Server

- [ ] **Process Manager** (PM2 recommended)
  ```bash
  npm install -g pm2

  # Start application
  pm2 start npm --name "finops-app" -- start

  # Auto-restart on reboot
  pm2 startup
  pm2 save

  # Monitor
  pm2 monit
  ```

- [ ] **Reverse Proxy** (Nginx or Caddy)
  ```nginx
  # /etc/nginx/sites-available/finops
  server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
  }

  server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
      proxy_pass http://localhost:3000;
      proxy_http_version 1.1;
      proxy_set_header Upgrade $http_upgrade;
      proxy_set_header Connection 'upgrade';
      proxy_set_header Host $host;
      proxy_cache_bypass $http_upgrade;
    }
  }
  ```

- [ ] **SSL Certificate** (Let's Encrypt)
  ```bash
  sudo apt install certbot python3-certbot-nginx
  sudo certbot --nginx -d yourdomain.com
  ```

---

## 🌐 SaaS Deployment Checklist

### Hosting Options

**Option 1: Vercel (Easiest)**
- [ ] Connect GitHub repository
- [ ] Set environment variables in Vercel dashboard
- [ ] Deploy: `vercel --prod`
- [ ] Limitations: Background collector may need separate worker

**Option 2: AWS (Recommended for SaaS)**
- [ ] **Compute:** ECS Fargate or EC2 with Auto Scaling
- [ ] **Database:** RDS PostgreSQL (Multi-AZ)
- [ ] **Cache:** ElastiCache Redis (Multi-AZ)
- [ ] **Load Balancer:** Application Load Balancer
- [ ] **CDN:** CloudFront for static assets
- [ ] **Storage:** S3 for backups and logs
- [ ] **Monitoring:** CloudWatch + X-Ray

**Option 3: Azure**
- [ ] **Compute:** Azure App Service or Container Instances
- [ ] **Database:** Azure Database for PostgreSQL (Flexible Server)
- [ ] **Cache:** Azure Cache for Redis
- [ ] **Load Balancer:** Azure Application Gateway
- [ ] **CDN:** Azure Front Door
- [ ] **Monitoring:** Application Insights

**Option 4: GCP**
- [ ] **Compute:** Cloud Run or GKE
- [ ] **Database:** Cloud SQL for PostgreSQL
- [ ] **Cache:** Memorystore for Redis
- [ ] **Load Balancer:** Cloud Load Balancing
- [ ] **CDN:** Cloud CDN
- [ ] **Monitoring:** Cloud Monitoring + Cloud Trace

### Multi-Tenant SaaS Features

- [ ] **Tenant Onboarding**
  - Self-service signup flow
  - Email verification
  - Initial tenant setup wizard
  - Default plan assignment

- [ ] **Billing Integration** (Optional)
  - Stripe or Paddle integration
  - Usage-based billing (resources tracked, API calls)
  - Plan limits enforcement (free, starter, pro, enterprise)

- [ ] **Tenant Management**
  - Admin panel for managing tenants
  - Tenant suspension/deletion
  - Usage analytics per tenant

- [ ] **Monitoring & Alerting**
  - Application monitoring (Datadog, New Relic, Sentry)
  - Error tracking and alerts
  - Performance monitoring (API response times)
  - Cost anomaly detection

---

## 🏢 On-Premise Deployment Checklist

### Docker Deployment (Recommended)

- [ ] **Create Dockerfiles**

**Main Application Dockerfile:**
```dockerfile
# Dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Build the application
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Production image
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

- [ ] **Docker Compose** (for easy on-premise setup)

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:14-alpine
    environment:
      POSTGRES_USER: finops
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: finops
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    command: redis-server --requirepass ${REDIS_PASSWORD}
    volumes:
      - redis_data:/data
    ports:
      - "6379:6379"

  app:
    build: .
    depends_on:
      - postgres
      - redis
    environment:
      DATABASE_URL: postgresql://finops:${DB_PASSWORD}@postgres:5432/finops
      REDIS_URL: redis://:${REDIS_PASSWORD}@redis:6379
      ENCRYPTION_KEY: ${ENCRYPTION_KEY}
      NEXTAUTH_SECRET: ${NEXTAUTH_SECRET}
      NODE_ENV: production
      AUTO_START_COLLECTOR: true
    ports:
      - "3000:3000"
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

- [ ] **Start Services**
```bash
# Create .env file
cp .env.example .env
# Edit .env with production values

# Start all services
docker-compose up -d

# Run migrations
docker-compose exec app npx prisma migrate deploy

# Check logs
docker-compose logs -f app
```

### Kubernetes Deployment (Advanced)

- [ ] **Create Kubernetes Manifests**

**Deployment:**
```yaml
# k8s/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: finops-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: finops-app
  template:
    metadata:
      labels:
        app: finops-app
    spec:
      containers:
      - name: finops-app
        image: yourregistry/finops-app:latest
        ports:
        - containerPort: 3000
        env:
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: finops-secrets
              key: database-url
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: finops-secrets
              key: redis-url
        resources:
          requests:
            memory: "512Mi"
            cpu: "500m"
          limits:
            memory: "1Gi"
            cpu: "1000m"
```

**Service:**
```yaml
# k8s/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: finops-app
spec:
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 3000
  selector:
    app: finops-app
```

**Secrets:**
```bash
kubectl create secret generic finops-secrets \
  --from-literal=database-url='postgresql://...' \
  --from-literal=redis-url='redis://...' \
  --from-literal=encryption-key='...' \
  --from-literal=nextauth-secret='...'
```

### On-Premise Installation Script

- [ ] **Create install.sh**

```bash
#!/bin/bash
# install.sh - On-Premise Installation Script

set -e

echo "🚀 FinOps Platform Installation"
echo "================================"

# Check prerequisites
command -v docker >/dev/null 2>&1 || { echo "❌ Docker is required but not installed. Aborting." >&2; exit 1; }
command -v docker-compose >/dev/null 2>&1 || { echo "❌ Docker Compose is required but not installed. Aborting." >&2; exit 1; }

# Generate secrets
echo "🔐 Generating secrets..."
ENCRYPTION_KEY=$(openssl rand -base64 32)
NEXTAUTH_SECRET=$(openssl rand -base64 32)
DB_PASSWORD=$(openssl rand -base64 16)
REDIS_PASSWORD=$(openssl rand -base64 16)

# Create .env file
cat > .env <<EOF
DATABASE_URL=postgresql://finops:${DB_PASSWORD}@postgres:5432/finops
REDIS_URL=redis://:${REDIS_PASSWORD}@redis:6379
REDIS_PASSWORD=${REDIS_PASSWORD}
ENCRYPTION_KEY=${ENCRYPTION_KEY}
NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
NODE_ENV=production
NEXT_PUBLIC_APP_URL=http://localhost:3000
AUTO_START_COLLECTOR=true
DB_PASSWORD=${DB_PASSWORD}
EOF

echo "✅ .env file created"

# Start services
echo "🐳 Starting Docker services..."
docker-compose up -d

# Wait for database
echo "⏳ Waiting for database..."
sleep 10

# Run migrations
echo "📊 Running database migrations..."
docker-compose exec -T app npx prisma migrate deploy

echo ""
echo "✅ Installation complete!"
echo ""
echo "🌐 Application URL: http://localhost:3000"
echo "📝 Admin credentials will be created on first login"
echo ""
echo "📋 Next steps:"
echo "  1. Open http://localhost:3000 in your browser"
echo "  2. Create your admin account"
echo "  3. Add your cloud credentials (AWS/Azure/GCP)"
echo ""
echo "🔧 Useful commands:"
echo "  - View logs: docker-compose logs -f app"
echo "  - Stop services: docker-compose down"
echo "  - Restart: docker-compose restart app"
echo ""
```

---

## 📊 Monitoring & Logging

### Application Monitoring

- [ ] **Error Tracking** (Sentry)
  ```bash
  npm install @sentry/nextjs

  # Configure Sentry
  npx @sentry/wizard@latest -i nextjs
  ```

- [ ] **Performance Monitoring** (New Relic or Datadog)
  ```bash
  npm install newrelic

  # Add to server startup
  require('newrelic');
  ```

- [ ] **Health Check Endpoint**
  ```typescript
  // app/api/health/route.ts
  export async function GET() {
    const dbHealthy = await checkDatabase();
    const redisHealthy = await checkRedis();

    return Response.json({
      status: dbHealthy && redisHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      services: {
        database: dbHealthy ? 'up' : 'down',
        redis: redisHealthy ? 'up' : 'down',
      },
    });
  }
  ```

### Logging

- [ ] **Structured Logging** (Winston or Pino)
  ```bash
  npm install pino pino-pretty
  ```

  ```typescript
  // lib/logger.ts
  import pino from 'pino';

  export const logger = pino({
    level: process.env.LOG_LEVEL || 'info',
    formatters: {
      level: (label) => ({ level: label }),
    },
  });
  ```

- [ ] **Log Aggregation**
  - SaaS: Use cloud provider logs (CloudWatch, Azure Monitor, Cloud Logging)
  - On-Premise: ELK Stack or Graylog

---

## 🧪 Testing Checklist

### Pre-Deployment Testing

- [ ] **Unit Tests**
  ```bash
  npm test
  ```

- [ ] **Integration Tests**
  ```bash
  npm run test:e2e
  ```

- [ ] **Load Testing** (k6 or Artillery)
  ```bash
  npm install -g k6

  # Test API endpoints
  k6 run load-test.js
  ```

- [ ] **Security Testing**
  ```bash
  # Check for vulnerabilities
  npm audit
  npm audit fix

  # OWASP dependency check
  npm install -g snyk
  snyk test
  ```

---

## 📦 Backup & Disaster Recovery

### Database Backups

- [ ] **Automated Backups**
  - SaaS: Use cloud provider managed backups (RDS, Azure SQL, Cloud SQL)
  - On-Premise: Setup pg_dump cron jobs

  ```bash
  # Backup script
  #!/bin/bash
  BACKUP_DIR="/backups"
  DATE=$(date +%Y%m%d_%H%M%S)

  docker-compose exec -T postgres pg_dump -U finops finops > \
    ${BACKUP_DIR}/finops_${DATE}.sql

  # Keep only last 7 days
  find ${BACKUP_DIR} -name "finops_*.sql" -mtime +7 -delete
  ```

- [ ] **Backup Verification**
  - Test restore monthly
  - Document restore procedures

### Application Backups

- [ ] **Configuration Backup**
  - Store `.env` files securely (encrypted)
  - Version control for code (Git)

- [ ] **Disaster Recovery Plan**
  - RTO (Recovery Time Objective): Target < 1 hour
  - RPO (Recovery Point Objective): Target < 15 minutes
  - Document step-by-step recovery process

---

## 🎯 Performance Optimization

### Application Performance

- [ ] **Enable Caching**
  - API responses cached in Redis
  - Static assets cached by CDN
  - Database query results cached

- [ ] **Database Optimization**
  - All indexes created (already in schema)
  - Query optimization for slow queries
  - Connection pooling configured

- [ ] **CDN Configuration**
  - Static assets served via CDN
  - Gzip/Brotli compression enabled
  - Cache headers configured

- [ ] **Image Optimization**
  - Next.js Image component used
  - WebP format with fallbacks

### Background Collector Performance

- [ ] **Parallel Collection**
  - Multiple tenants collected in parallel
  - Rate limiting to avoid API throttling

- [ ] **Error Handling**
  - Retry logic for failed collections
  - Circuit breaker for repeated failures

- [ ] **Resource Limits**
  - Prevent memory leaks
  - Timeout for long-running collections

---

## 📋 Documentation

### Required Documentation

- [ ] **User Guide**
  - Getting started guide
  - Adding cloud credentials
  - Understanding cost dashboards
  - Optimization recommendations

- [ ] **API Documentation**
  - OpenAPI/Swagger spec
  - Authentication guide
  - Rate limits
  - Error codes

- [ ] **Deployment Guide**
  - SaaS deployment steps
  - On-premise installation
  - Configuration options
  - Troubleshooting

- [ ] **Architecture Documentation**
  - System architecture diagram
  - Database schema
  - API flow diagrams
  - Security architecture

---

## ✅ Final Pre-Launch Checklist

### SaaS Deployment

- [ ] All environment variables configured
- [ ] Database migrated and indexed
- [ ] Redis cache configured
- [ ] SSL certificates installed
- [ ] Domain DNS configured
- [ ] Monitoring and alerting setup
- [ ] Backup strategy implemented
- [ ] Load testing passed
- [ ] Security audit completed
- [ ] Terms of Service and Privacy Policy published
- [ ] Support system ready (email, chat, or tickets)

### On-Premise Deployment

- [ ] Docker images built and tested
- [ ] Installation script tested
- [ ] Documentation complete
- [ ] Sample configuration files provided
- [ ] System requirements documented
- [ ] Support contact established
- [ ] License agreement (if applicable)

---

## 🚀 Launch Day Checklist

- [ ] **Pre-Launch**
  - All tests passing
  - Monitoring dashboards open
  - Support team briefed
  - Rollback plan ready

- [ ] **Launch**
  - Deploy to production
  - Smoke tests on production
  - Monitor error rates
  - Monitor performance metrics

- [ ] **Post-Launch**
  - Send announcement emails
  - Monitor user feedback
  - Track system metrics
  - Schedule post-mortem meeting

---

## 📞 Support & Maintenance

### Ongoing Maintenance

- [ ] **Weekly**
  - Review error logs
  - Check system performance
  - Monitor costs (cloud provider bills)

- [ ] **Monthly**
  - Security updates (npm audit)
  - Database maintenance (vacuum, analyze)
  - Backup verification
  - Review and optimize slow queries

- [ ] **Quarterly**
  - Dependency updates
  - Security audit
  - Disaster recovery test
  - Architecture review

---

## 🎉 Summary

### Current State
- ✅ AWS fully implemented and working
- ✅ Multi-tenant architecture ready
- ✅ Security best practices in place
- ✅ Real-time data collection functional

### Next Steps
1. **Implement Azure support** (8-12 hours)
2. **Implement GCP support** (8-12 hours)
3. **Complete deployment preparation** (4-8 hours)
4. **Testing and validation** (4-8 hours)
5. **Documentation** (4-8 hours)

**Total Time to Production:** 28-48 hours of development

**You're very close to launch! 🚀**

The foundation is solid, and with Azure + GCP implementation, you'll have a complete multi-cloud FinOps platform ready for both SaaS and on-premise deployment.
