# Multi-Cloud FinOps - Quick Reference Card

Quick reference for working with AWS, Azure, and GCP credentials in your platform.

---

## 📋 Status Overview

| Feature | AWS | Azure | GCP | Status |
|---------|-----|-------|-----|--------|
| Credential Form | ✅ | ✅ | ✅ | Complete |
| Encryption | ✅ | ✅ | ✅ | Complete |
| Cost Collection | ✅ | ✅ | ✅ | Complete |
| Resource Discovery | ✅ | ✅ | ✅ | Complete |
| UI Integration | ✅ | ✅ | ✅ | Complete |
| API Endpoints | ✅ | ✅ | ✅ | Complete |
| Documentation | ✅ | ✅ | ✅ | Complete |

---

## 🔑 Credential Requirements

### AWS
```
Required:
- Access Key ID (AKIA...)
- Secret Access Key
- Region (e.g., us-east-1)

Permissions:
- ce:GetCostAndUsage
- ec2:Describe*
- s3:ListBuckets
- rds:DescribeDBInstances
```

### Azure
```
Required:
- Tenant ID (GUID)
- Client ID (GUID)
- Client Secret (string)
- Subscription ID (GUID)

Roles:
- Cost Management Reader
- Reader
```

### GCP
```
Required:
- Project ID (string)
- Service Account Key (JSON)

Roles:
- Cloud Asset Viewer
- Compute Viewer
- BigQuery User
- Billing Account Viewer

APIs:
- Cloud Asset API
- Compute Engine API
- BigQuery API (for costs)
```

---

## 🚀 Quick Start Commands

### Setup AWS
```bash
# Create IAM user
aws iam create-user --user-name finops-collector

# Attach read-only policy
aws iam attach-user-policy \
  --user-name finops-collector \
  --policy-arn arn:aws:iam::aws:policy/ReadOnlyAccess

# Create access key
aws iam create-access-key --user-name finops-collector
```

### Setup Azure
```bash
# Login
az login

# Create service principal
az ad sp create-for-rbac --name "finops-collector" --role Reader

# Assign Cost Management Reader
az role assignment create \
  --assignee <CLIENT_ID> \
  --role "Cost Management Reader" \
  --scope /subscriptions/<SUBSCRIPTION_ID>
```

### Setup GCP
```bash
# Create service account
gcloud iam service-accounts create finops-collector \
  --display-name="FinOps Collector"

# Get service account email
SA_EMAIL=$(gcloud iam service-accounts list \
  --filter="displayName:FinOps Collector" \
  --format="value(email)")

# Grant roles
gcloud projects add-iam-policy-binding <PROJECT_ID> \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/cloudasset.viewer"

gcloud projects add-iam-policy-binding <PROJECT_ID> \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/compute.viewer"

# Create key
gcloud iam service-accounts keys create key.json \
  --iam-account=$SA_EMAIL
```

---

## 🌐 UI Navigation

### Add Credentials
```
1. Navigate to: http://localhost:3000/settings/credentials
2. Click: "Add Credential"
3. Select: Provider (AWS/Azure/GCP)
4. Fill: Required fields
5. Click: "Add Credential"
```

### Collect Data
```
1. Go to credentials page
2. Find your credential
3. Click: "Collect Data"
4. Confirm: Action
5. Wait: 1-5 minutes
6. Check: Prisma Studio or Dashboard
```

### View Results
```
Dashboard:         http://localhost:3000/finops/phase1
Prisma Studio:     npm run db:studio
Check Tables:      cost_data, cloud_resources, mcp_collection_jobs
```

---

## 📊 Data Collection Timeline

| Provider | Initial Setup | Data Available | Notes |
|----------|--------------|----------------|-------|
| AWS | 24 hours | After Cost Explorer enabled | Requires Cost Explorer |
| Azure | 24-48 hours | After cost data accumulated | Uses Cost Management |
| GCP | 24-48 hours | After billing export enabled | Requires BigQuery export |

**Note:** Resource collection works immediately, cost data has delays.

---

## 🔍 API Endpoints

### List Credentials
```bash
GET /api/credentials
Authorization: Bearer <token>

Response:
{
  "credentials": [
    {
      "id": "cred_123",
      "provider": "aws",
      "name": "Production AWS",
      "status": "active"
    }
  ]
}
```

### Add Credential
```bash
POST /api/credentials
Content-Type: application/json

Body:
{
  "provider": "aws|azure|gcp",
  "name": "My Credential",
  "credentials": { ... },
  "regions": ["us-east-1"],
  "services": ["ec2", "s3"]
}
```

### Trigger Collection
```bash
POST /api/collect-data
Content-Type: application/json

Body:
{
  "credentialId": "cred_123"
}
```

### Delete Credential
```bash
DELETE /api/credentials/:id
```

---

## 🗂️ Resources Collected

### AWS Resources
- EC2 Instances
- EBS Volumes
- EBS Snapshots
- S3 Buckets
- RDS Instances
- VPCs
- Security Groups
- Elastic IPs

### Azure Resources
- Virtual Machines
- Managed Disks
- Storage Accounts
- SQL Databases
- Virtual Networks
- Public IPs
- Load Balancers

### GCP Resources
- Compute Instances
- Persistent Disks
- Storage Buckets
- Cloud SQL Instances
- VPC Networks
- Static IPs
- Load Balancers
- GKE Clusters

---

## 🛠️ Troubleshooting Quick Fixes

### Problem: Authentication Failed
```bash
# AWS
aws sts get-caller-identity --profile <profile>

# Azure
az login --service-principal \
  -u <CLIENT_ID> -p <CLIENT_SECRET> --tenant <TENANT_ID>

# GCP
gcloud auth activate-service-account --key-file=key.json
```

### Problem: No Permissions
```bash
# AWS - Check attached policies
aws iam list-attached-user-policies --user-name finops-collector

# Azure - Check role assignments
az role assignment list --assignee <CLIENT_ID>

# GCP - Check IAM policies
gcloud projects get-iam-policy <PROJECT_ID> \
  --flatten="bindings[].members" \
  --filter="bindings.members:<SA_EMAIL>"
```

### Problem: No Cost Data
```
AWS:   Enable Cost Explorer (wait 24h)
Azure: Ensure Cost Management access (wait 24-48h)
GCP:   Enable BigQuery billing export (wait 24-48h)
```

### Problem: Collection Failed
```bash
# Check job status
npm run db:studio
# Navigate to: mcp_collection_jobs table
# Look for: errorMessage field

# Check server logs
# Look for: ❌ icons or error messages
```

---

## 📁 Important Files

### Backend
```
lib/collectors/aws/index.ts           - AWS collector
lib/collectors/azure/index.ts         - Azure collector
lib/collectors/gcp/index.ts           - GCP collector
app/api/credentials/route.ts          - Credential CRUD
app/api/collect-data/route.ts         - Collection trigger
lib/encryption.ts                     - Credential encryption
```

### Frontend
```
app/settings/credentials/page.tsx     - Credentials UI
app/finops/phase1/page.tsx           - Dashboard
components/UserHeader.tsx             - Navigation
```

### Documentation
```
CLOUD_CREDENTIALS_SETUP_GUIDE.md           - Complete setup guide
AZURE_GCP_CREDENTIALS_TESTING_GUIDE.md     - Testing guide
docs/CLOUD_CREDENTIALS_GUIDE.md            - User guide
AZURE_FINOPS_MCP_IMPLEMENTATION.md         - Azure details
GCP_FINOPS_MCP_IMPLEMENTATION.md           - GCP details
```

---

## 🔐 Security Checklist

- [ ] `ENCRYPTION_KEY` set in `.env` (32+ characters)
- [ ] Use read-only cloud permissions
- [ ] Rotate credentials every 90 days
- [ ] Enable audit logging
- [ ] Use HTTPS in production
- [ ] Restrict database access
- [ ] Don't commit `.env` files
- [ ] Use environment-specific credentials

---

## 📈 Database Schema Quick Reference

### cloud_credentials
```sql
id, tenantId, provider, name, credentials (encrypted),
regions[], services[], status, lastValidated, createdAt
```

### cost_data
```sql
id, tenantId, credentialId, provider, date, service,
region, totalCost, currency, granularity, createdAt
```

### cloud_resources
```sql
id, tenantId, credentialId, provider, resourceType,
resourceId, name, region, state, monthlyCost, tags,
metadata, lastSeen, createdAt
```

### mcp_collection_jobs
```sql
id, tenantId, credentialId, provider, jobType, status,
progress, resourcesFound, errorsCount, startedAt,
completedAt, durationSeconds, errorMessage, metadata
```

---

## 🎯 Testing Workflow

### 1. Add Test Credential
```
UI → Settings → Credentials → Add Credential
```

### 2. Trigger Collection
```
Click "Collect Data" on credential card
```

### 3. Monitor Progress
```
Browser Console (F12) → Check logs
Prisma Studio → mcp_collection_jobs table
```

### 4. Verify Data
```
Prisma Studio → cost_data + cloud_resources tables
Dashboard → http://localhost:3000/finops/phase1
```

### 5. Clean Up
```
Click "Delete" on credential card
Confirm deletion
```

---

## 📞 Support Resources

### Documentation
- Main Setup Guide: `CLOUD_CREDENTIALS_SETUP_GUIDE.md`
- Testing Guide: `AZURE_GCP_CREDENTIALS_TESTING_GUIDE.md`
- API Reference: Check setup guide Section 6

### Commands
```bash
# Start app
npm run dev

# Database
npm run db:studio
npm run db:migrate
npm run db:seed

# Check logs
# Console output when running npm run dev
```

### Cloud CLIs
```bash
# Install
brew install awscli azure-cli google-cloud-sdk  # macOS
# or use package manager for your OS

# Configure
aws configure
az login
gcloud init
```

---

## 🎉 Quick Win Test

**5-Minute Test (AWS Example)**

```bash
# 1. Get AWS credentials (use existing IAM user or create one)
aws iam create-access-key --user-name <your-user>

# 2. Start app
npm run dev

# 3. Add credential via UI
# Navigate to: http://localhost:3000/settings/credentials
# Click: Add Credential → AWS
# Fill: Access Key, Secret, Region
# Submit

# 4. Collect data
# Click: "Collect Data" button
# Wait: 2 minutes

# 5. View results
# Open: http://localhost:3000/finops/phase1
# Or: npm run db:studio → Check tables
```

**Done! You should see your AWS resources and costs.**

---

**Last Updated:** November 5, 2025
**Version:** 1.0.0
