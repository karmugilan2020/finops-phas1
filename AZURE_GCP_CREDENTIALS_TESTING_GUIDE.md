# Azure & GCP Credentials - Testing & Usage Guide

Complete guide for testing and using Azure and GCP credential collection in your Multi-Cloud FinOps platform.

## Table of Contents

1. [Quick Start](#quick-start)
2. [Azure Credentials Testing](#azure-credentials-testing)
3. [GCP Credentials Testing](#gcp-credentials-testing)
4. [Testing Checklist](#testing-checklist)
5. [Troubleshooting](#troubleshooting)
6. [Production Deployment](#production-deployment)

---

## Quick Start

### What's Already Implemented

✅ **Azure Integration**
- Cost collection via Azure Cost Management API
- Resource discovery via Azure Resource Graph
- Support for VMs, Disks, Storage, SQL, VNets, Public IPs, Load Balancers
- Automatic encryption of credentials

✅ **GCP Integration**
- Cost collection via BigQuery billing export
- Resource discovery via Cloud Asset API
- Support for Compute, Disks, Storage, Cloud SQL, VPCs, Static IPs, Load Balancers, GKE
- Automatic encryption of credentials

✅ **UI Integration**
- Add/Delete/View credentials via web interface
- One-click data collection
- Real-time collection status tracking

---

## Azure Credentials Testing

### Prerequisites

Before testing Azure integration, ensure you have:
- An active Azure subscription
- Access to Azure Portal
- Owner or Contributor role on the subscription

### Step 1: Create Azure Service Principal

#### Using Azure Portal

1. **Navigate to Azure Active Directory**
   ```
   Azure Portal → Azure Active Directory → App registrations
   ```

2. **Create New Registration**
   - Click **"New registration"**
   - Name: `finops-collector-test`
   - Supported account types: **"Accounts in this organizational directory only"**
   - Click **"Register"**

3. **Copy Application Details**
   After registration, copy these values:
   ```
   Application (client) ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   Directory (tenant) ID:   xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```

4. **Create Client Secret**
   - Go to **"Certificates & secrets"**
   - Click **"New client secret"**
   - Description: `finops-test-secret`
   - Expires: **6 months** (for testing)
   - Click **"Add"**
   - **Copy the Value immediately** (won't be shown again!)
   ```
   Client Secret: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   ```

5. **Get Subscription ID**
   - Go to **"Subscriptions"**
   - Copy your subscription ID
   ```
   Subscription ID: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
   ```

#### Using Azure CLI

```bash
# Login to Azure
az login

# Create service principal
az ad sp create-for-rbac --name "finops-collector-test" --role Reader

# Output will contain:
# {
#   "appId": "xxxx",           # This is your CLIENT_ID
#   "displayName": "...",
#   "password": "xxxx",         # This is your CLIENT_SECRET
#   "tenant": "xxxx"            # This is your TENANT_ID
# }

# Get subscription ID
az account show --query id --output tsv
```

### Step 2: Assign Required Permissions

The service principal needs two roles:

#### Cost Management Reader (for billing data)

```bash
# Get subscription ID
SUBSCRIPTION_ID=$(az account show --query id --output tsv)

# Get service principal object ID
SP_OBJECT_ID=$(az ad sp list --display-name "finops-collector-test" --query [0].id --output tsv)

# Assign Cost Management Reader role
az role assignment create \
  --assignee $SP_OBJECT_ID \
  --role "Cost Management Reader" \
  --scope /subscriptions/$SUBSCRIPTION_ID
```

Or via Azure Portal:
1. Go to **Subscriptions → Access control (IAM)**
2. Click **"Add role assignment"**
3. Select **"Cost Management Reader"**
4. Search for `finops-collector-test`
5. Click **"Review + assign"**

#### Reader Role (for resource inventory)

```bash
az role assignment create \
  --assignee $SP_OBJECT_ID \
  --role "Reader" \
  --scope /subscriptions/$SUBSCRIPTION_ID
```

Or via Azure Portal:
1. Go to **Subscriptions → Access control (IAM)**
2. Click **"Add role assignment"**
3. Select **"Reader"**
4. Search for `finops-collector-test`
5. Click **"Review + assign"**

### Step 3: Add Azure Credentials to Platform

1. **Start the application**
   ```bash
   npm run dev
   ```

2. **Navigate to credentials page**
   ```
   http://localhost:3000/settings/credentials
   ```

3. **Click "Add Credential"**

4. **Select "Azure" as provider**

5. **Fill in the form:**
   ```
   Credential Name:   Test Azure Subscription
   Tenant ID:         [YOUR_TENANT_ID from Step 1]
   Client ID:         [YOUR_CLIENT_ID from Step 1]
   Client Secret:     [YOUR_CLIENT_SECRET from Step 1]
   Subscription ID:   [YOUR_SUBSCRIPTION_ID from Step 1]
   ```

6. **Click "Add Credential"**

### Step 4: Test Data Collection

1. **Find your newly added credential** in the list

2. **Click "Collect Data"** button

3. **Confirm the action** when prompted

4. **Monitor collection progress:**
   - Open browser console (F12)
   - Check for console logs
   - Collection typically takes 1-3 minutes

5. **Verify in database:**
   ```bash
   npm run db:studio
   ```

   Check these tables:
   - `McpCollectionJob` - Should show job status
   - `CostData` - Should have Azure cost records
   - `CloudResource` - Should have Azure resources

### Step 5: View Collected Data

1. **Go to Phase 1 Dashboard**
   ```
   http://localhost:3000/finops/phase1
   ```

2. **Verify data is displayed:**
   - Cost charts should show Azure costs
   - Resource tables should show Azure VMs, disks, etc.
   - Region filter should include Azure regions

### Expected Azure Resources

After successful collection, you should see:

| Resource Type | Azure Resource |
|--------------|----------------|
| `azure_vm` | Virtual Machines |
| `azure_disk` | Managed Disks |
| `azure_storage_account` | Storage Accounts |
| `azure_sql_database` | SQL Databases |
| `azure_vnet` | Virtual Networks |
| `azure_public_ip` | Public IP Addresses |
| `azure_load_balancer` | Load Balancers |

---

## GCP Credentials Testing

### Prerequisites

Before testing GCP integration, ensure you have:
- An active GCP project with billing enabled
- Owner or Editor role on the project
- Access to GCP Console

### Step 1: Create GCP Service Account

#### Using GCP Console

1. **Navigate to Service Accounts**
   ```
   GCP Console → IAM & Admin → Service Accounts
   ```

2. **Create Service Account**
   - Click **"Create Service Account"**
   - Name: `finops-collector-test`
   - Description: `Service account for FinOps platform testing`
   - Click **"Create and Continue"**

3. **Grant Roles**
   Add these four roles:
   - ✅ **Cloud Asset Viewer**
   - ✅ **Compute Viewer**
   - ✅ **BigQuery User**
   - ✅ **Billing Account Viewer**

   Click **"Continue"** → **"Done"**

4. **Create Service Account Key**
   - Click on the created service account
   - Go to **"Keys"** tab
   - Click **"Add Key"** → **"Create new key"**
   - Select **"JSON"** format
   - Click **"Create"**
   - Save the downloaded file (e.g., `finops-collector-key.json`)

5. **Copy Project ID**
   - Visible in GCP Console header
   - Or in the JSON key file: `project_id` field

#### Using gcloud CLI

```bash
# Set your project
gcloud config set project YOUR_PROJECT_ID

# Create service account
gcloud iam service-accounts create finops-collector-test \
  --display-name="FinOps Collector Test"

# Get service account email
SA_EMAIL=$(gcloud iam service-accounts list \
  --filter="displayName:FinOps Collector Test" \
  --format="value(email)")

# Grant required roles
gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/cloudasset.viewer"

gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/compute.viewer"

gcloud projects add-iam-policy-binding YOUR_PROJECT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/bigquery.user"

# For billing viewer, you need billing account ID
BILLING_ACCOUNT_ID=$(gcloud billing accounts list --format="value(name)")

gcloud billing accounts add-iam-policy-binding $BILLING_ACCOUNT_ID \
  --member="serviceAccount:$SA_EMAIL" \
  --role="roles/billing.viewer"

# Create and download key
gcloud iam service-accounts keys create finops-collector-key.json \
  --iam-account=$SA_EMAIL
```

### Step 2: Enable Required APIs

```bash
# Enable APIs
gcloud services enable cloudresourcemanager.googleapis.com
gcloud services enable cloudasset.googleapis.com
gcloud services enable compute.googleapis.com
gcloud services enable bigquery.googleapis.com
gcloud services enable cloudbilling.googleapis.com
```

Or via GCP Console:
1. Go to **APIs & Services → Library**
2. Search and enable:
   - Cloud Resource Manager API
   - Cloud Asset API
   - Compute Engine API
   - BigQuery API
   - Cloud Billing API

### Step 3: (Optional) Setup BigQuery Billing Export

For cost data collection, BigQuery billing export must be enabled:

1. **Go to Billing Console**
   ```
   GCP Console → Billing → Billing export
   ```

2. **Configure BigQuery Export**
   - Click **"Edit Settings"** under "BigQuery export"
   - Project: Select your project
   - Dataset: Create new dataset `billing_export`
   - Click **"Save"**

3. **Wait for Data Population**
   - Initial data takes 24-48 hours
   - Cost collection will work after this delay

**Note:** If billing export is not enabled, resource collection will still work, but cost data will be empty.

### Step 4: Add GCP Credentials to Platform

1. **Start the application**
   ```bash
   npm run dev
   ```

2. **Navigate to credentials page**
   ```
   http://localhost:3000/settings/credentials
   ```

3. **Click "Add Credential"**

4. **Select "GCP" as provider**

5. **Fill in the form:**
   ```
   Credential Name:   Test GCP Project
   Project ID:        [YOUR_PROJECT_ID]
   Service Account Key (JSON):   [Paste entire contents of the JSON file]
   ```

   Example JSON format:
   ```json
   {
     "type": "service_account",
     "project_id": "my-project-123",
     "private_key_id": "xxxxx",
     "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
     "client_email": "finops-collector-test@my-project-123.iam.gserviceaccount.com",
     "client_id": "123456789",
     "auth_uri": "https://accounts.google.com/o/oauth2/auth",
     "token_uri": "https://oauth2.googleapis.com/token"
   }
   ```

6. **Click "Add Credential"**

### Step 5: Test Data Collection

1. **Find your newly added credential** in the list

2. **Click "Collect Data"** button

3. **Confirm the action** when prompted

4. **Monitor collection progress:**
   - Open browser console (F12)
   - Check for console logs
   - Collection typically takes 2-4 minutes

5. **Verify in database:**
   ```bash
   npm run db:studio
   ```

   Check these tables:
   - `McpCollectionJob` - Should show job status
   - `CostData` - Should have GCP cost records (if billing export enabled)
   - `CloudResource` - Should have GCP resources

### Step 6: View Collected Data

1. **Go to Phase 1 Dashboard**
   ```
   http://localhost:3000/finops/phase1
   ```

2. **Verify data is displayed:**
   - Cost charts should show GCP costs (if billing export enabled)
   - Resource tables should show GCP instances, disks, etc.
   - Region filter should include GCP regions

### Expected GCP Resources

After successful collection, you should see:

| Resource Type | GCP Resource |
|--------------|--------------|
| `gcp_compute_instance` | Compute Engine Instances |
| `gcp_disk` | Persistent Disks |
| `gcp_storage_bucket` | Cloud Storage Buckets |
| `gcp_sql_instance` | Cloud SQL Instances |
| `gcp_vpc` | VPC Networks |
| `gcp_static_ip` | Static IP Addresses |
| `gcp_load_balancer` | Load Balancers |
| `gcp_gke_cluster` | GKE Clusters |

---

## Testing Checklist

### Pre-Testing

- [ ] Application is running (`npm run dev`)
- [ ] Database is set up and migrations applied
- [ ] Environment variables configured (ENCRYPTION_KEY, DATABASE_URL)
- [ ] User account created and logged in

### Azure Testing

- [ ] Service principal created with correct permissions
- [ ] Copied Tenant ID, Client ID, Client Secret, Subscription ID
- [ ] Added credential via UI successfully
- [ ] Clicked "Collect Data" button
- [ ] Collection job created in database
- [ ] Job status changed to "completed"
- [ ] Cost data appears in `CostData` table
- [ ] Resources appear in `CloudResource` table
- [ ] Data displayed correctly in Phase 1 dashboard
- [ ] Can delete credential successfully

### GCP Testing

- [ ] Service account created with correct roles
- [ ] Required APIs enabled
- [ ] BigQuery billing export configured (optional for costs)
- [ ] Service account key JSON downloaded
- [ ] Added credential via UI successfully
- [ ] Clicked "Collect Data" button
- [ ] Collection job created in database
- [ ] Job status changed to "completed"
- [ ] Cost data appears in `CostData` table (if billing export enabled)
- [ ] Resources appear in `CloudResource` table
- [ ] Data displayed correctly in Phase 1 dashboard
- [ ] Can delete credential successfully

### Multi-Cloud Testing

- [ ] Added both AWS and Azure credentials
- [ ] Added both AWS and GCP credentials
- [ ] Added all three cloud credentials (AWS, Azure, GCP)
- [ ] Collected data from all credentials
- [ ] Dashboard shows combined data from all clouds
- [ ] Can filter by provider
- [ ] Can filter by region
- [ ] Cost totals are accurate across clouds

---

## Troubleshooting

### Azure Issues

#### Issue: "Authentication Failed"

**Symptoms:**
- Error in console: `ClientAuthError` or `AADSTS` error codes
- Collection job status: `failed`

**Solutions:**
1. Verify Tenant ID, Client ID, Client Secret are correct
2. Check if client secret has expired
3. Ensure service principal exists in Azure AD
4. Try creating a new client secret

**Test Credentials:**
```bash
# Test Azure credentials using Azure CLI
az login --service-principal \
  -u YOUR_CLIENT_ID \
  -p YOUR_CLIENT_SECRET \
  --tenant YOUR_TENANT_ID

# If successful, credentials are valid
az account show
```

#### Issue: "Authorization Failed"

**Symptoms:**
- Error: `AuthorizationFailed` or `Insufficient permissions`
- Resources not collected

**Solutions:**
1. Verify **Cost Management Reader** role assigned at subscription level
2. Verify **Reader** role assigned at subscription level
3. Wait 5-10 minutes for role assignments to propagate
4. Check role assignments:
   ```bash
   az role assignment list --assignee YOUR_CLIENT_ID --all
   ```

#### Issue: "No Cost Data"

**Symptoms:**
- Resources collected successfully
- No entries in `CostData` table

**Solutions:**
1. Azure Cost Management data has 24-48 hour delay
2. Verify **Cost Management Reader** role is assigned
3. Check if subscription has any spend
4. Try adjusting date range in cost collection

#### Issue: "No Resources Found"

**Symptoms:**
- Collection completes but `CloudResource` table is empty
- You know resources exist in Azure

**Solutions:**
1. Verify **Reader** role is assigned
2. Check if resources are in the subscription you're using
3. Resource Graph API might be throttling - wait and retry
4. Check resource types are supported (see Expected Resources section)

### GCP Issues

#### Issue: "Permission Denied"

**Symptoms:**
- Error: `PERMISSION_DENIED` or `403 Forbidden`
- Collection job fails

**Solutions:**
1. Verify all four roles are assigned to service account:
   - Cloud Asset Viewer
   - Compute Viewer
   - BigQuery User
   - Billing Account Viewer
2. Ensure APIs are enabled
3. Wait 5 minutes for permissions to propagate
4. Re-download service account key

**Test Credentials:**
```bash
# Test GCP credentials using gcloud
gcloud auth activate-service-account --key-file=finops-collector-key.json

# If successful, test API access
gcloud compute instances list
gcloud asset search-all-resources --scope=projects/YOUR_PROJECT_ID
```

#### Issue: "API Not Enabled"

**Symptoms:**
- Error: `API [xxx] is not enabled for project`
- Collection fails on resource discovery

**Solutions:**
```bash
# Enable all required APIs
gcloud services enable cloudresourcemanager.googleapis.com
gcloud services enable cloudasset.googleapis.com
gcloud services enable compute.googleapis.com
gcloud services enable bigquery.googleapis.com
gcloud services enable cloudbilling.googleapis.com

# Verify APIs are enabled
gcloud services list --enabled
```

#### Issue: "No Cost Data (BigQuery)"

**Symptoms:**
- Resources collected successfully
- Warning: "BigQuery billing export not configured"
- No cost data in database

**Solutions:**
1. **BigQuery billing export is optional but required for costs**
2. Enable billing export in GCP Console → Billing → Billing export
3. Wait 24-48 hours for data to populate
4. Cost collection will work after billing export is set up

**Alternative:** Use GCP Cloud Billing API (requires different implementation)

#### Issue: "Invalid JSON"

**Symptoms:**
- Error: "Invalid service account JSON"
- Credential fails to save

**Solutions:**
1. Ensure you paste the **entire** JSON file contents
2. Check for extra characters or spaces
3. Verify JSON is valid:
   ```bash
   cat finops-collector-key.json | jq .
   ```
4. Re-download service account key if corrupted

### General Issues

#### Issue: "Collection Timeout"

**Symptoms:**
- Collection takes more than 10 minutes
- Browser shows "still running"

**Solutions:**
1. Large accounts with many resources take longer
2. Check server logs for progress
3. Verify network connectivity to cloud APIs
4. Check for rate limiting errors in logs

#### Issue: "Credentials Not Encrypted"

**Symptoms:**
- Error: "Encryption key not found"
- Credentials fail to save

**Solutions:**
1. Ensure `ENCRYPTION_KEY` is set in `.env` file:
   ```bash
   ENCRYPTION_KEY=your-32-character-encryption-key-here
   ```
2. Generate a new key if needed:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
3. Restart the application after updating `.env`

#### Issue: "Database Connection Error"

**Symptoms:**
- Error: "Can't reach database server"
- Collection fails to start

**Solutions:**
1. Verify PostgreSQL is running:
   ```bash
   docker ps  # If using Docker
   ```
2. Check `DATABASE_URL` in `.env`
3. Test database connection:
   ```bash
   npm run db:studio
   ```

---

## Production Deployment

### Security Checklist

Before deploying to production:

- [ ] Change `ENCRYPTION_KEY` to a strong, unique value
- [ ] Use environment variables for all secrets
- [ ] Enable HTTPS/TLS for all connections
- [ ] Rotate service account keys/secrets every 90 days
- [ ] Enable audit logging for credential access
- [ ] Restrict database access to application only
- [ ] Use read-only cloud permissions
- [ ] Implement credential rotation schedule
- [ ] Set up monitoring for collection failures
- [ ] Configure alerts for permission errors

### Monitoring Setup

1. **Collection Job Monitoring**
   ```sql
   -- Check recent collection jobs
   SELECT
     provider,
     status,
     "resourcesFound",
     "errorsCount",
     "createdAt"
   FROM mcp_collection_jobs
   ORDER BY "createdAt" DESC
   LIMIT 10;
   ```

2. **Failed Collections Alert**
   Set up alerts for:
   - Jobs with status = 'failed'
   - Jobs with errorsCount > 0
   - Jobs taking longer than 10 minutes

3. **Cost Data Freshness**
   ```sql
   -- Check latest cost data per provider
   SELECT
     provider,
     MAX(date) as latest_date,
     COUNT(*) as records
   FROM cost_data
   GROUP BY provider;
   ```

### Automated Collection (Future)

For production, consider implementing:
- Scheduled daily collection (cron job or cloud scheduler)
- Automatic retry on failure
- Incremental updates instead of full collection
- Webhook notifications on completion

---

## API Testing

### Using cURL

#### Add Azure Credential
```bash
curl -X POST http://localhost:3000/api/credentials \
  -H "Content-Type: application/json" \
  -H "Cookie: auth-token=YOUR_JWT_TOKEN" \
  -d '{
    "provider": "azure",
    "name": "Test Azure",
    "credentials": {
      "tenantId": "YOUR_TENANT_ID",
      "clientId": "YOUR_CLIENT_ID",
      "clientSecret": "YOUR_CLIENT_SECRET",
      "subscriptionId": "YOUR_SUBSCRIPTION_ID"
    },
    "regions": ["eastus"],
    "services": ["compute", "storage", "sql", "network"]
  }'
```

#### Add GCP Credential
```bash
curl -X POST http://localhost:3000/api/credentials \
  -H "Content-Type: application/json" \
  -H "Cookie: auth-token=YOUR_JWT_TOKEN" \
  -d '{
    "provider": "gcp",
    "name": "Test GCP",
    "credentials": {
      "projectId": "YOUR_PROJECT_ID",
      "clientEmail": "YOUR_SA_EMAIL",
      "privateKey": "YOUR_PRIVATE_KEY",
      "billingAccountId": "YOUR_BILLING_ACCOUNT_ID"
    },
    "regions": ["us-central1"],
    "services": ["compute", "storage", "bigquery"]
  }'
```

#### Trigger Data Collection
```bash
curl -X POST http://localhost:3000/api/collect-data \
  -H "Content-Type: application/json" \
  -H "Cookie: auth-token=YOUR_JWT_TOKEN" \
  -d '{
    "credentialId": "YOUR_CREDENTIAL_ID"
  }'
```

#### List Credentials
```bash
curl http://localhost:3000/api/credentials \
  -H "Cookie: auth-token=YOUR_JWT_TOKEN"
```

---

## Summary

You now have complete Azure and GCP credential integration! 🎉

**What Works:**
✅ Add Azure credentials via UI
✅ Add GCP credentials via UI
✅ One-click data collection
✅ Cost data collection (Azure Cost Management, GCP BigQuery)
✅ Resource discovery (Azure Resource Graph, GCP Cloud Asset)
✅ Automatic encryption
✅ Multi-cloud support
✅ Real-time status tracking

**Next Steps:**
1. Test with your own Azure subscription
2. Test with your own GCP project
3. Configure BigQuery billing export for GCP costs
4. Set up automated daily collection
5. Deploy to production

---

**Need Help?**

Check the main documentation:
- `CLOUD_CREDENTIALS_SETUP_GUIDE.md` - Detailed setup instructions
- `docs/CLOUD_CREDENTIALS_GUIDE.md` - User-friendly guide
- `AZURE_FINOPS_MCP_IMPLEMENTATION.md` - Azure technical details
- `GCP_FINOPS_MCP_IMPLEMENTATION.md` - GCP technical details

**Last Updated:** November 5, 2025
**Version:** 1.0.0
