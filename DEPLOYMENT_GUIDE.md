# 🚀 Multi-Cloud FinOps Platform - Fresh Deployment Guide

## 📋 Table of Contents

1. [System Requirements](#system-requirements)
2. [Pre-Installation Checklist](#pre-installation-checklist)
3. [Database Setup](#database-setup)
4. [Application Installation](#application-installation)
5. [MCP Server Configuration](#mcp-server-configuration)
6. [Environment Configuration](#environment-configuration)
7. [Cloud Provider Setup](#cloud-provider-setup)
8. [Starting the Application](#starting-the-application)
9. [Verification & Testing](#verification--testing)
10. [Troubleshooting](#troubleshooting)
11. [Production Deployment](#production-deployment)

---

## 🖥️ System Requirements

### Minimum Requirements
- **OS**: Linux (Ubuntu 20.04+), macOS (10.15+), Windows (10/11 with WSL2)
- **Node.js**: v18.17.0 or higher (LTS recommended)
- **npm**: v9.0.0 or higher
- **RAM**: 4GB minimum, 8GB recommended
- **Disk Space**: 10GB free space
- **PostgreSQL**: 14.0 or higher
- **Git**: 2.30.0 or higher

### Recommended for Production
- **OS**: Ubuntu Server 22.04 LTS
- **Node.js**: v20.x LTS
- **RAM**: 16GB
- **CPU**: 4 cores
- **Disk**: SSD with 50GB+ free space
- **PostgreSQL**: 15.x with dedicated server
- **SSL Certificate**: For HTTPS (Let's Encrypt or commercial)
- **Reverse Proxy**: Nginx or Apache
- **Process Manager**: PM2 or systemd

---

## ✅ Pre-Installation Checklist

### Step 1: Install Node.js
```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version   # Should show 10.x.x

# macOS (using Homebrew)
brew install node@20

# Windows (download from nodejs.org or use nvm-windows)
# Download from: https://nodejs.org/en/download/
```

### Step 2: Install PostgreSQL
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib -y

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify installation
psql --version  # Should show PostgreSQL 14+

# macOS (using Homebrew)
brew install postgresql@15
brew services start postgresql@15

# Windows
# Download from: https://www.postgresql.org/download/windows/
# Or use Docker: docker run -d -p 5432:5432 -e POSTGRES_PASSWORD=your_password postgres:15
```

### Step 3: Install Git
```bash
# Ubuntu/Debian
sudo apt install git -y

# Verify
git --version

# Configure Git (first time)
git config --global user.name "Your Name"
git config --global user.email "your.email@example.com"
```

---

## 🗄️ Database Setup

### 1. Create Database and User

```bash
# Login to PostgreSQL
sudo -u postgres psql

# Or on Windows/macOS
psql -U postgres
```

```sql
-- Create database
CREATE DATABASE cloudoptima_db;

-- Create user with strong password
CREATE USER cloudoptima_user WITH ENCRYPTED PASSWORD 'YOUR_STRONG_PASSWORD_HERE';

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE cloudoptima_db TO cloudoptima_user;

-- Grant schema permissions (PostgreSQL 15+)
\c cloudoptima_db
GRANT ALL ON SCHEMA public TO cloudoptima_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO cloudoptima_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO cloudoptima_user;

-- Exit psql
\q
```

### 2. Configure PostgreSQL for Network Access

Edit PostgreSQL configuration:
```bash
# Ubuntu/Debian
sudo nano /etc/postgresql/15/main/postgresql.conf

# Change listen_addresses
listen_addresses = 'localhost'  # For local access
# Or for remote access:
# listen_addresses = '*'

# Restart PostgreSQL
sudo systemctl restart postgresql
```

### 3. Test Database Connection
```bash
# Test connection
psql -h localhost -U cloudoptima_user -d cloudoptima_db

# If successful, you'll see:
# cloudoptima_db=>

# Exit
\q
```

---

## 📦 Application Installation

### 1. Clone Repository (if using Git)

```bash
# Clone from your repository
git clone https://github.com/your-org/cloudoptima-platform.git
cd cloudoptima-platform

# Or if you have the source code as ZIP
unzip cloudoptima-platform.zip
cd cloudoptima-platform
```

### 2. Install Dependencies

```bash
# Install all npm dependencies
npm install

# This will install:
# - Next.js 14
# - React 18
# - Prisma ORM
# - PostgreSQL client
# - AWS SDK
# - Azure SDK
# - GCP SDK
# - All UI libraries and dependencies

# Expected output: "added XXX packages" (takes 2-5 minutes)
```

### 3. Verify Installation
```bash
# Check for node_modules directory
ls -la node_modules | wc -l  # Should show 1000+ packages

# Check package.json
cat package.json

# Verify Prisma CLI
npx prisma --version
```

---

## 🔧 Environment Configuration

### 1. Create Environment File

```bash
# Copy example environment file
cp .env.example .env

# Or create new .env file
touch .env
```

### 2. Configure .env File

Open `.env` in your editor and configure:

```env
# ============================================
# DATABASE CONFIGURATION
# ============================================
DATABASE_URL="postgresql://cloudoptima_user:YOUR_STRONG_PASSWORD_HERE@localhost:5432/cloudoptima_db?schema=public"

# ============================================
# APPLICATION CONFIGURATION
# ============================================
# Development
NODE_ENV=development
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Production (update for deployment)
# NODE_ENV=production
# NEXT_PUBLIC_APP_URL=https://your-domain.com

# ============================================
# ENCRYPTION & SECURITY
# ============================================
# Generate strong random keys:
# node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

ENCRYPTION_KEY=YOUR_32_BYTE_BASE64_KEY_HERE
JWT_SECRET=YOUR_JWT_SECRET_KEY_HERE

# Session configuration
SESSION_SECRET=YOUR_SESSION_SECRET_HERE
NEXTAUTH_SECRET=YOUR_NEXTAUTH_SECRET_HERE
NEXTAUTH_URL=http://localhost:3000

# ============================================
# CLOUD PROVIDER APIS (Optional - for testing)
# ============================================
# AWS (leave empty if using per-tenant credentials)
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
AWS_DEFAULT_REGION=us-east-1

# Azure (leave empty if using per-tenant credentials)
AZURE_TENANT_ID=
AZURE_CLIENT_ID=
AZURE_CLIENT_SECRET=
AZURE_SUBSCRIPTION_ID=

# GCP (leave empty if using per-tenant credentials)
GCP_PROJECT_ID=
GCP_SERVICE_ACCOUNT_KEY=

# ============================================
# MCP (Model Context Protocol) CONFIGURATION
# ============================================
MCP_ENABLED=true
MCP_SERVER_URL=http://localhost:3100

# ============================================
# FEATURE FLAGS
# ============================================
ENABLE_TELEMETRY=true
ENABLE_ANALYTICS=true
ENABLE_COST_ALERTS=true
ENABLE_RECOMMENDATIONS=true

# ============================================
# EMAIL CONFIGURATION (Optional)
# ============================================
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=CloudOptima <noreply@cloudoptima.com>

# ============================================
# LOGGING & MONITORING
# ============================================
LOG_LEVEL=info  # debug, info, warn, error
LOG_FORMAT=json  # json or pretty

# ============================================
# RATE LIMITING
# ============================================
RATE_LIMIT_ENABLED=true
RATE_LIMIT_MAX_REQUESTS=100
RATE_LIMIT_WINDOW_MS=60000
```

### 3. Generate Encryption Keys

```bash
# Generate ENCRYPTION_KEY (32 bytes, base64)
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"

# Generate JWT_SECRET
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Generate SESSION_SECRET
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Copy these to your .env file
```

---

## 🗃️ Database Migration

### 1. Initialize Prisma

```bash
# Generate Prisma Client
npx prisma generate

# This creates the Prisma client based on your schema
```

### 2. Run Database Migrations

```bash
# Run all migrations to create tables
npx prisma migrate deploy

# Or for development (includes migration creation)
npx prisma migrate dev

# Expected output:
# "Applying migration..."
# "The following migration(s) have been applied:"
```

### 3. Verify Database Schema

```bash
# Check database tables
psql -h localhost -U cloudoptima_user -d cloudoptima_db -c "\dt"

# Should show tables:
# - User
# - Tenant
# - CloudCredential
# - CloudResource
# - CostData
# - Recommendation
# - Alert
# - etc.
```

### 4. Seed Initial Data (Optional)

```bash
# Run seed script if available
npx prisma db seed

# Or manually create admin user
npm run seed:admin
```

---

## 🔌 MCP Server Configuration

### What is MCP?
Model Context Protocol (MCP) is used for cloud data collection agents running in background.

### 1. Start MCP Server

```bash
# Option 1: Start MCP server manually
npm run mcp:start

# Option 2: Start as background service
npm run mcp:start &

# Option 3: Use PM2 (recommended for production)
pm2 start npm --name "mcp-server" -- run mcp:start
```

### 2. Verify MCP Server

```bash
# Check if MCP server is running
curl http://localhost:3100/health

# Expected response:
# {"status":"ok","timestamp":"2025-11-05T..."}
```

### 3. MCP Configuration File

Create `mcp.config.json`:
```json
{
  "server": {
    "port": 3100,
    "host": "localhost"
  },
  "collectors": {
    "aws": {
      "enabled": true,
      "interval": 3600000,
      "regions": ["us-east-1", "us-west-2", "eu-west-1"]
    },
    "azure": {
      "enabled": true,
      "interval": 3600000
    },
    "gcp": {
      "enabled": true,
      "interval": 3600000
    }
  },
  "database": {
    "url": "${DATABASE_URL}"
  }
}
```

---

## ☁️ Cloud Provider Setup

### AWS Configuration

#### 1. Create IAM User
```bash
# In AWS Console:
# 1. Go to IAM → Users → Add User
# 2. Username: cloudoptima-collector
# 3. Access type: Programmatic access
# 4. Attach policies:
#    - ReadOnlyAccess (AWS managed)
#    - ViewOnlyAccess (AWS managed)
#    - Custom policy for Cost Explorer

# Custom policy for Cost Explorer:
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ce:*",
        "cur:*",
        "pricing:*"
      ],
      "Resource": "*"
    }
  ]
}
```

#### 2. Save AWS Credentials
- Access Key ID: `AKIA...`
- Secret Access Key: `...`
- Add via UI at: `http://localhost:3000/settings/credentials`

### Azure Configuration

#### 1. Create Service Principal
```bash
# Login to Azure CLI
az login

# Create service principal
az ad sp create-for-rbac \
  --name cloudoptima-collector \
  --role Reader \
  --scopes /subscriptions/YOUR_SUBSCRIPTION_ID

# Output will show:
# {
#   "appId": "...",  # This is Client ID
#   "displayName": "cloudoptima-collector",
#   "password": "...",  # This is Client Secret
#   "tenant": "..."  # This is Tenant ID
# }
```

#### 2. Assign Additional Roles
```bash
# Cost Management Reader
az role assignment create \
  --assignee YOUR_APP_ID \
  --role "Cost Management Reader" \
  --scope /subscriptions/YOUR_SUBSCRIPTION_ID

# Reader role (if not already assigned)
az role assignment create \
  --assignee YOUR_APP_ID \
  --role "Reader" \
  --scope /subscriptions/YOUR_SUBSCRIPTION_ID
```

### GCP Configuration

#### 1. Create Service Account
```bash
# In GCP Console:
# 1. IAM & Admin → Service Accounts → Create Service Account
# 2. Name: cloudoptima-collector
# 3. Grant roles:
#    - Cloud Asset Viewer
#    - Compute Viewer
#    - BigQuery User (optional, for costs)
```

#### 2. Enable Required APIs
```bash
# Enable APIs using gcloud CLI
gcloud services enable cloudasset.googleapis.com
gcloud services enable compute.googleapis.com
gcloud services enable storage.googleapis.com
gcloud services enable bigquery.googleapis.com

# Or enable via Console:
# APIs & Services → Enable APIs and Services → Search and enable
```

#### 3. Create and Download Key
```bash
# In GCP Console:
# Service Account → Keys → Add Key → Create new key → JSON

# This downloads a JSON file like:
# cloudoptima-sa-key.json

# Store securely and upload via UI
```

---

## 🚀 Starting the Application

### Development Mode

#### Option 1: Manual Start
```bash
# Terminal 1: Start database (if not running)
sudo systemctl start postgresql

# Terminal 2: Start MCP server
npm run mcp:start

# Terminal 3: Start Next.js app
npm run dev

# Application will be available at:
# http://localhost:3000

# Prisma Studio (database viewer):
npm run db:studio
# Available at: http://localhost:5555
```

#### Option 2: Start All Services
```bash
# Start everything at once
npm run start:all

# Or use the convenience script
./scripts/start-dev.sh
```

### Production Mode

#### 1. Build Application
```bash
# Build Next.js application
npm run build

# This creates optimized production build in .next/ folder
# Takes 2-5 minutes
```

#### 2. Start Production Server
```bash
# Start with Node.js
npm run start

# Or use PM2 (recommended)
pm2 start npm --name "cloudoptima" -- run start
pm2 save
pm2 startup  # Enable auto-start on boot
```

#### 3. Setup Reverse Proxy (Nginx)

Create `/etc/nginx/sites-available/cloudoptima`:
```nginx
server {
    listen 80;
    server_name your-domain.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

    # SSL configuration
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Enable site:
```bash
sudo ln -s /etc/nginx/sites-available/cloudoptima /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## ✅ Verification & Testing

### 1. Health Checks

```bash
# Check application health
curl http://localhost:3000/api/health

# Check database connection
curl http://localhost:3000/api/health/db

# Check MCP server
curl http://localhost:3100/health
```

### 2. Create Test User

```bash
# Via API
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@example.com",
    "password": "SecurePassword123!",
    "name": "Admin User",
    "organizationName": "Test Organization"
  }'

# Or use the UI:
# 1. Go to http://localhost:3000/register
# 2. Fill in the form
# 3. Complete registration
```

### 3. Test Cloud Credentials

```bash
# Test AWS credentials
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-aws-credentials.ts

# Test Azure credentials
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-azure-credentials.ts

# Test GCP credentials
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-gcp-credentials.ts
```

### 4. Trigger Data Collection

```bash
# Via UI:
# 1. Go to http://localhost:3000/settings/credentials
# 2. Add cloud credentials
# 3. Click "Collect Data" button

# Via API:
curl -X POST http://localhost:3000/api/collect-data \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"credentialId": "cred_xxx"}'
```

### 5. Verify Data Collection

```bash
# Check collected resources
node scripts/check-real-data.js

# Expected output:
# ✅ AWS Resources: X
# ✅ Azure Resources: X
# ✅ GCP Resources: X
# 💰 Cost Data: X records
```

---

## 🔧 Troubleshooting

### Application Won't Start

#### Problem: Port 3000 already in use
```bash
# Find process using port 3000
lsof -i :3000  # macOS/Linux
netstat -ano | findstr :3000  # Windows

# Kill the process
kill -9 PID  # macOS/Linux
taskkill /PID PID /F  # Windows

# Or use different port
PORT=3001 npm run dev
```

#### Problem: Database connection error
```bash
# Check PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -h localhost -U cloudoptima_user -d cloudoptima_db

# Check DATABASE_URL in .env
cat .env | grep DATABASE_URL

# Reset database (CAUTION: Deletes all data)
npx prisma migrate reset
```

#### Problem: Module not found errors
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear Next.js cache
rm -rf .next

# Rebuild
npm run build
```

### Data Collection Failing

#### Problem: AWS credentials invalid
```bash
# Verify IAM user has correct permissions
# Check access key is not expired
# Ensure region is correct

# Test with AWS CLI
aws sts get-caller-identity --profile YOUR_PROFILE
```

#### Problem: GCP API not enabled
```bash
# Enable required APIs
gcloud services enable cloudasset.googleapis.com
gcloud services enable compute.googleapis.com

# Wait 5 minutes for propagation
```

#### Problem: Azure permissions missing
```bash
# Assign required roles
az role assignment create \
  --assignee YOUR_APP_ID \
  --role "Cost Management Reader" \
  --scope /subscriptions/YOUR_SUBSCRIPTION_ID
```

### Performance Issues

#### Problem: Slow page loads
```bash
# Enable production mode
NODE_ENV=production npm run build
NODE_ENV=production npm run start

# Check database indexes
npm run db:optimize

# Monitor with PM2
pm2 monit
```

#### Problem: High memory usage
```bash
# Increase Node.js memory
NODE_OPTIONS="--max-old-space-size=4096" npm run start

# Monitor memory
pm2 monit
```

---

## 🚀 Production Deployment Checklist

### Pre-Deployment

- [ ] Environment variables configured in `.env.production`
- [ ] Strong encryption keys generated
- [ ] Database backups configured
- [ ] SSL certificate installed
- [ ] Reverse proxy (Nginx/Apache) configured
- [ ] Firewall rules configured
- [ ] Domain DNS configured

### Security

- [ ] Change all default passwords
- [ ] Enable rate limiting
- [ ] Configure CORS properly
- [ ] Enable HTTPS only
- [ ] Set secure session cookies
- [ ] Implement IP whitelisting (if needed)
- [ ] Enable audit logging
- [ ] Configure security headers

### Monitoring

- [ ] PM2 configured with auto-restart
- [ ] Log rotation configured
- [ ] Error tracking setup (Sentry/Bugsnag)
- [ ] Performance monitoring (New Relic/DataDog)
- [ ] Uptime monitoring (UptimeRobot/Pingdom)
- [ ] Database monitoring
- [ ] Disk space alerts

### Backup

- [ ] Database backup script
- [ ] Automated daily backups
- [ ] Backup restoration tested
- [ ] Off-site backup storage
- [ ] Backup retention policy

### Performance

- [ ] CDN configured for static assets
- [ ] Database connection pooling
- [ ] Redis caching configured
- [ ] Image optimization enabled
- [ ] Gzip compression enabled
- [ ] HTTP/2 enabled

---

## 📊 Quick Start Scripts

### Start Everything (Development)
```bash
#!/bin/bash
# scripts/start-dev.sh

echo "🚀 Starting CloudOptima Development Environment..."

# Start PostgreSQL
sudo systemctl start postgresql

# Start MCP server
npm run mcp:start &
MCP_PID=$!

# Wait for MCP to be ready
sleep 5

# Start Next.js
npm run dev

# Cleanup on exit
trap "kill $MCP_PID" EXIT
```

### Stop Everything
```bash
#!/bin/bash
# scripts/stop-all.sh

echo "🛑 Stopping CloudOptima Services..."

# Stop Next.js (find by port)
lsof -ti:3000 | xargs kill -9

# Stop MCP server
lsof -ti:3100 | xargs kill -9

# Stop Prisma Studio
lsof -ti:5555 | xargs kill -9

echo "✅ All services stopped"
```

### Restart Application
```bash
#!/bin/bash
# scripts/restart.sh

echo "🔄 Restarting CloudOptima..."

# Production with PM2
pm2 restart cloudoptima
pm2 restart mcp-server

# Or Development
pkill -f "next dev"
pkill -f "mcp:start"
npm run start:all

echo "✅ Restart complete"
```

---

## 📞 Support & Resources

### Documentation
- **Full Docs**: See `docs/` folder
- **API Reference**: `/docs/api/README.md`
- **Cloud Setup**: `CLOUD_CREDENTIALS_SETUP_GUIDE.md`
- **GCP Fixes**: `GCP_PAGE_FIXES.md`
- **Dashboard Guide**: `DASHBOARD_USER_GUIDE.md`

### Testing Scripts
- `scripts/test-aws-credentials.ts` - Test AWS access
- `scripts/test-azure-credentials.ts` - Test Azure access
- `scripts/test-gcp-credentials.ts` - Test GCP access
- `scripts/check-real-data.js` - Verify data collection

### Common Commands
```bash
# Development
npm run dev              # Start development server
npm run db:studio        # Open Prisma Studio
npm run lint             # Run linter
npm run test             # Run tests

# Production
npm run build            # Build for production
npm run start            # Start production server

# Database
npx prisma migrate dev   # Create migration
npx prisma migrate deploy # Apply migrations
npx prisma db seed       # Seed database
npx prisma studio        # Database viewer

# MCP
npm run mcp:start        # Start MCP server
npm run mcp:stop         # Stop MCP server

# Maintenance
npm run logs             # View logs
npm run cleanup          # Clean cache
npm run backup           # Backup database
```

---

## 📝 Notes

### Multi-Tenant Architecture
- Each organization is isolated by `tenantId`
- Users can only access their organization's data
- Cloud credentials are encrypted per tenant
- Data collection runs per tenant

### Data Collection
- Runs every hour by default (configurable)
- Can be triggered manually via UI
- Uses background workers (MCP)
- Retries failed collections

### Cost Allocation
- AWS: Real-time via Cost Explorer API
- Azure: 24-48 hour delay (Azure limitation)
- GCP: Requires BigQuery billing export (optional)

### On-Premises Deployment
- No internet connection required after initial setup
- Can work with private cloud endpoints
- Database can be on-premises
- All data stays within your infrastructure

---

**Version**: 1.0.0
**Last Updated**: November 5, 2025
**Application Name**: CloudOptima Multi-Cloud FinOps Platform

**For issues or questions, check the troubleshooting section or review the documentation in the `docs/` folder.**
