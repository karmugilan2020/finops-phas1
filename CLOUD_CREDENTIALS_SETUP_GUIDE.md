# Cloud Credentials Setup Guide

Complete guide for configuring cloud provider credentials in the Multi-Cloud FinOps SaaS platform.

## Table of Contents

1. [Overview](#overview)
2. [AWS Credentials Setup](#aws-credentials-setup)
3. [Azure Credentials Setup](#azure-credentials-setup)
4. [GCP Credentials Setup](#gcp-credentials-setup)
5. [Security Best Practices](#security-best-practices)
6. [API Reference](#api-reference)
7. [Troubleshooting](#troubleshooting)

---

## Overview

The platform supports three major cloud providers:
- **AWS (Amazon Web Services)**
- **Azure (Microsoft Azure)**
- **GCP (Google Cloud Platform)**

All credentials are:
- Encrypted at rest using AES-256-GCM encryption
- Never exposed in logs or API responses
- Stored securely in the PostgreSQL database
- Decrypted only during cloud API operations

---

## AWS Credentials Setup

### Prerequisites

1. An AWS account with appropriate permissions
2. IAM user or role with programmatic access
3. Access to AWS IAM console

### Required IAM Permissions

Create an IAM policy with the following permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ec2:DescribeInstances",
        "ec2:DescribeVolumes",
        "ec2:DescribeSnapshots",
        "ec2:DescribeVpcs",
        "ec2:DescribeSecurityGroups",
        "ec2:DescribeAddresses",
        "s3:ListBuckets",
        "s3:GetBucketLocation",
        "rds:DescribeDBInstances",
        "lambda:ListFunctions"
      ],
      "Resource": "*"
    }
  ]
}
```

### Step-by-Step Setup

#### 1. Create IAM User

1. Go to AWS IAM Console → Users → Create User
2. Enter username: `finops-collector`
3. Select "Access key - Programmatic access"
4. Click "Next: Permissions"

#### 2. Attach Permissions

1. Select "Attach existing policies directly"
2. Create and attach the custom policy above, or use these AWS managed policies:
   - `ReadOnlyAccess` (broad permissions)
   - `CostExplorerReadOnlyAccess` (for cost data)
   - `AmazonEC2ReadOnlyAccess` (for EC2 resources)
   - `AmazonRDSReadOnlyAccess` (for RDS resources)
   - `AmazonS3ReadOnlyAccess` (for S3 buckets)

#### 3. Generate Access Keys

1. Complete user creation
2. Go to the user's "Security credentials" tab
3. Click "Create access key"
4. Select use case: "Third-party service"
5. Download or copy:
   - Access Key ID (e.g., `AKIAIOSFODNN7EXAMPLE`)
   - Secret Access Key (e.g., `wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY`)

#### 4. Enable Cost Explorer

1. Go to AWS Cost Explorer console
2. Click "Enable Cost Explorer" (if not already enabled)
3. Wait 24 hours for initial data population

### Add Credentials to Platform

1. Navigate to **Settings → Cloud Credentials**
2. Click **Add Credential**
3. Select **AWS** as provider
4. Fill in the form:
   - **Credential Name**: e.g., "Production AWS Account"
   - **AWS Access Key ID**: Your access key from step 3
   - **AWS Secret Access Key**: Your secret key from step 3
   - **Default Region**: Select your primary region (e.g., `us-east-1`)
5. Click **Add Credential**

### Supported AWS Regions

The platform supports all AWS regions. Common regions include:
- `us-east-1` - US East (N. Virginia)
- `us-west-2` - US West (Oregon)
- `eu-west-1` - EU West (Ireland)
- `ap-southeast-1` - Asia Pacific (Singapore)
- `ap-south-1` - Asia Pacific (Mumbai)

### AWS Resources Collected

The platform automatically collects:
- **Cost Data**: Daily costs by service and region (last 30 days)
- **EC2 Instances**: Instance ID, type, state, tags, VPC
- **EBS Volumes**: Volume ID, size, type, state, encryption
- **EBS Snapshots**: Snapshot ID, size, progress, state
- **S3 Buckets**: Bucket name, region, creation date
- **VPCs**: VPC ID, CIDR block, state
- **Security Groups**: Group ID, name, rules count
- **Elastic IPs**: Allocation ID, public IP, association
- **RDS Instances**: Instance ID, engine, size, multi-AZ

---

## Azure Credentials Setup

### Prerequisites

1. An Azure subscription
2. Azure Active Directory (Azure AD) access
3. Appropriate subscription permissions

### Required Azure Permissions

The service principal needs these roles:
- **Cost Management Reader** (for billing data)
- **Reader** (for resource inventory)

### Step-by-Step Setup

#### 1. Create App Registration

1. Go to **Azure Portal → Azure Active Directory → App registrations**
2. Click **New registration**
3. Enter name: `finops-collector`
4. Select "Accounts in this organizational directory only"
5. Click **Register**
6. Copy the following values:
   - **Application (client) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`
   - **Directory (tenant) ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

#### 2. Create Client Secret

1. In the app registration, go to **Certificates & secrets**
2. Click **New client secret**
3. Enter description: "FinOps Platform Access"
4. Select expiration period (recommendation: 24 months)
5. Click **Add**
6. Copy the **Value** (Client Secret) - this won't be shown again!

#### 3. Assign Permissions

1. Go to **Azure Portal → Subscriptions**
2. Select your subscription
3. Click **Access control (IAM)**
4. Click **Add role assignment**
5. Select role: **Cost Management Reader**
6. Select members: Search for your app registration name
7. Click **Review + assign**
8. Repeat steps 4-7 for the **Reader** role

#### 4. Get Subscription ID

1. Go to **Azure Portal → Subscriptions**
2. Copy your **Subscription ID**: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`

### Add Credentials to Platform

1. Navigate to **Settings → Cloud Credentials**
2. Click **Add Credential**
3. Select **Azure** as provider
4. Fill in the form:
   - **Credential Name**: e.g., "Production Azure Subscription"
   - **Tenant ID**: Your directory (tenant) ID from step 1
   - **Client ID (Application ID)**: Your application (client) ID from step 1
   - **Client Secret**: Your client secret from step 2
   - **Subscription ID**: Your subscription ID from step 4
5. Click **Add Credential**

### Azure Resources Collected

The platform automatically collects:
- **Cost Data**: Daily costs by service and region
- **Virtual Machines**: VM name, size, state, location
- **Disks**: Disk name, size, type, state
- **Storage Accounts**: Account name, location, SKU
- **SQL Databases**: Database name, tier, size
- **Virtual Networks**: VNet name, address space
- **Network Security Groups**: NSG name, rules count

---

## GCP Credentials Setup

### Prerequisites

1. A Google Cloud Platform project
2. Billing account access
3. Project Owner or Editor permissions

### Required GCP Permissions

Create a service account with these roles:
- **Cloud Asset Viewer** (for resource inventory)
- **Compute Viewer** (for compute resources)
- **BigQuery User** (for billing data export)
- **Billing Account Viewer** (for cost data)

### Step-by-Step Setup

#### 1. Create Service Account

1. Go to **GCP Console → IAM & Admin → Service Accounts**
2. Click **Create Service Account**
3. Enter details:
   - **Name**: `finops-collector`
   - **Description**: "Service account for FinOps platform"
4. Click **Create and Continue**

#### 2. Grant Permissions

1. Add these roles:
   - `Cloud Asset Viewer`
   - `Compute Viewer`
   - `BigQuery User`
   - `Billing Account Viewer`
2. Click **Continue**
3. Click **Done**

#### 3. Create Service Account Key

1. Click on the created service account
2. Go to the **Keys** tab
3. Click **Add Key → Create new key**
4. Select **JSON** format
5. Click **Create**
6. Save the downloaded JSON file securely

The JSON file will look like:
```json
{
  "type": "service_account",
  "project_id": "your-project-id",
  "private_key_id": "xxxxx",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n",
  "client_email": "finops-collector@your-project.iam.gserviceaccount.com",
  "client_id": "xxxxx",
  "auth_uri": "https://accounts.google.com/o/oauth2/auth",
  "token_uri": "https://oauth2.googleapis.com/token",
  "auth_provider_x509_cert_url": "https://www.googleapis.com/oauth2/v1/certs",
  "client_x509_cert_url": "https://www.googleapis.com/robot/v1/metadata/x509/..."
}
```

#### 4. Enable Required APIs

1. Go to **APIs & Services → Library**
2. Enable the following APIs:
   - Cloud Asset API
   - Compute Engine API
   - Cloud Billing API
   - BigQuery API

#### 5. Get Project ID

Your project ID is visible in:
- The GCP Console header
- The service account JSON file (`project_id` field)
- GCP Console → Home dashboard

### Add Credentials to Platform

1. Navigate to **Settings → Cloud Credentials**
2. Click **Add Credential**
3. Select **GCP** as provider
4. Fill in the form:
   - **Credential Name**: e.g., "Production GCP Project"
   - **Project ID**: Your GCP project ID
   - **Service Account Key (JSON)**: Paste the entire contents of your downloaded JSON file
5. Click **Add Credential**

### GCP Resources Collected

The platform automatically collects:
- **Cost Data**: Daily costs by service and region
- **Compute Instances**: Instance name, machine type, status
- **Persistent Disks**: Disk name, size, type
- **Cloud Storage Buckets**: Bucket name, location, storage class
- **BigQuery Datasets**: Dataset name, location
- **VPC Networks**: Network name, subnets
- **Cloud SQL Instances**: Instance name, database version, tier

---

## Security Best Practices

### Credential Storage

1. **Encryption at Rest**
   - All credentials are encrypted using AES-256-GCM
   - Encryption key is stored in environment variable `ENCRYPTION_KEY`
   - Never commit encryption keys to version control

2. **Least Privilege Access**
   - Grant only the minimum permissions required
   - Use read-only access wherever possible
   - Regularly review and rotate credentials

3. **Credential Rotation**
   - Rotate AWS access keys every 90 days
   - Rotate Azure client secrets before expiration
   - Rotate GCP service account keys every 90 days

### Platform Security

1. **Environment Variables**
   ```bash
   # .env file
   ENCRYPTION_KEY=<your-32-byte-encryption-key>
   DATABASE_URL=<your-database-connection-string>
   ```

2. **Access Control**
   - Credentials are tenant-isolated
   - Each tenant can only access their own credentials
   - JWT authentication required for all API requests

3. **Audit Logging**
   - All credential operations are logged
   - Collection jobs track success/failure
   - Errors are recorded in `mcpCollectionJob` table

### Network Security

1. **Firewall Rules**
   - Allow outbound HTTPS (443) to cloud provider APIs
   - Restrict inbound access to application ports

2. **TLS/SSL**
   - All cloud API calls use HTTPS
   - Enable SSL for database connections

---

## API Reference

### Endpoints

#### List Credentials
```http
GET /api/credentials
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "credentials": [
    {
      "id": "cred_123",
      "provider": "aws",
      "name": "Production AWS",
      "status": "active",
      "regions": ["us-east-1", "us-west-2"],
      "services": ["ec2", "s3", "rds"],
      "lastValidated": "2025-11-05T10:30:00Z",
      "createdAt": "2025-11-01T08:00:00Z"
    }
  ]
}
```

#### Add Credential
```http
POST /api/credentials
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "provider": "aws",
  "name": "Production AWS Account",
  "credentials": {
    "accessKeyId": "AKIAIOSFODNN7EXAMPLE",
    "secretAccessKey": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    "region": "us-east-1"
  },
  "regions": ["us-east-1"],
  "services": ["ec2", "s3", "rds", "lambda"]
}
```

**Response:**
```json
{
  "success": true,
  "credential": {
    "id": "cred_123",
    "provider": "aws",
    "name": "Production AWS Account",
    "status": "active"
  }
}
```

#### Delete Credential
```http
DELETE /api/credentials/:id
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "success": true
}
```

#### Start Data Collection
```http
POST /api/collect-data
Authorization: Bearer <jwt-token>
Content-Type: application/json

{
  "credentialId": "cred_123"
}
```

**Response:**
```json
{
  "success": true,
  "jobId": "job_456",
  "message": "Data collection started"
}
```

### Database Schema

#### CloudCredential Table
```prisma
model CloudCredential {
  id            String   @id @default(cuid())
  tenantId      String
  provider      String   // 'aws' | 'azure' | 'gcp'
  name          String
  credentials   Json     // Encrypted credentials
  regions       String[]
  services      String[]
  status        String   @default("active")
  lastValidated DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

#### CloudResource Table
```prisma
model CloudResource {
  id           String   @id @default(cuid())
  tenantId     String
  credentialId String
  provider     String
  resourceType String
  resourceId   String
  name         String
  region       String
  state        String
  monthlyCost  Float    @default(0)
  tags         Json
  metadata     Json
  lastSeen     DateTime @default(now())
  createdAt    DateTime @default(now())
}
```

#### CostData Table
```prisma
model CostData {
  id           String   @id @default(cuid())
  tenantId     String
  credentialId String
  provider     String
  date         DateTime
  granularity  String   // 'DAILY' | 'MONTHLY'
  service      String
  region       String
  totalCost    Float
  currency     String   @default("USD")
  createdAt    DateTime @default(now())
}
```

---

## Troubleshooting

### AWS Issues

#### Error: "AccessDeniedException" for Cost Explorer
**Problem:** IAM user lacks Cost Explorer permissions

**Solution:**
1. Ensure Cost Explorer is enabled in AWS account
2. Attach `ce:GetCostAndUsage` permission
3. Wait 24 hours for Cost Explorer data to populate

#### Error: "UnauthorizedOperation" for EC2
**Problem:** IAM user lacks EC2 permissions

**Solution:**
1. Attach `ec2:Describe*` permissions
2. Check region restrictions in IAM policy

#### No Resources Found
**Problem:** Resources exist but aren't being collected

**Solution:**
1. Verify regions array includes resource regions
2. Check IAM permissions for specific services
3. Review collection job logs in database

### Azure Issues

#### Error: "AuthenticationFailed"
**Problem:** Invalid client credentials

**Solution:**
1. Verify Tenant ID, Client ID, and Client Secret
2. Check if client secret has expired
3. Ensure service principal is assigned to subscription

#### Error: "AuthorizationFailed"
**Problem:** Service principal lacks permissions

**Solution:**
1. Verify "Cost Management Reader" role is assigned
2. Verify "Reader" role is assigned
3. Check subscription ID is correct

### GCP Issues

#### Error: "Permission denied"
**Problem:** Service account lacks required roles

**Solution:**
1. Verify all required APIs are enabled
2. Check service account has correct roles
3. Verify billing account is linked to project

#### Error: "Invalid JSON"
**Problem:** Service account key format is incorrect

**Solution:**
1. Ensure entire JSON file content is pasted
2. Check for extra characters or truncation
3. Re-download service account key if needed

### General Issues

#### Credentials Not Saving
**Problem:** Database or encryption error

**Solution:**
1. Check `ENCRYPTION_KEY` environment variable is set
2. Verify database connection is working
3. Check server logs for detailed error messages

#### Data Collection Timeout
**Problem:** Large number of resources

**Solution:**
1. Check network connectivity to cloud APIs
2. Reduce number of regions being scanned
3. Review rate limits for cloud provider APIs

#### Cost Data Not Showing
**Problem:** Cost data not yet available

**Solution:**
1. AWS: Wait 24 hours after enabling Cost Explorer
2. Azure: Ensure Cost Management is enabled
3. GCP: Verify BigQuery billing export is configured

---

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review server logs: Check console output and MCP job records
3. Verify cloud provider IAM/permissions in cloud console
4. Test credentials using cloud provider's CLI tools

### Useful Commands

**AWS CLI Test:**
```bash
aws sts get-caller-identity --profile finops
aws ce get-cost-and-usage --time-period Start=2025-11-01,End=2025-11-05 --granularity DAILY --metrics UnblendedCost
```

**Azure CLI Test:**
```bash
az login --service-principal -u <client-id> -p <client-secret> --tenant <tenant-id>
az account show
```

**GCP CLI Test:**
```bash
gcloud auth activate-service-account --key-file=service-account.json
gcloud projects list
gcloud compute instances list
```

---

## Appendix

### Cost Calculation Method

Resources are assigned costs using this approach:

1. **Collect Total Costs**: Get daily costs from Cost Explorer/Cost Management by service and region
2. **Count Resources**: Count resources of each type in each region
3. **Distribute Costs**: Divide total cost by resource count for that service/region
4. **Assign to Resources**: Each resource gets its proportional share

Example:
- Total EC2 cost in us-east-1: $300/month
- EC2 instances in us-east-1: 10
- Each instance: $30/month

### Supported Resource Types

| Provider | Resource Types |
|----------|---------------|
| AWS      | ec2_instance, ebs_volume, ebs_snapshot, s3_bucket, rds_instance, vpc, security_group, elastic_ip |
| Azure    | virtual_machine, disk, storage_account, sql_database, virtual_network, network_security_group |
| GCP      | compute_instance, persistent_disk, storage_bucket, bigquery_dataset, vpc_network, cloud_sql_instance |

### Collection Job States

- `pending`: Job created, waiting to start
- `running`: Currently collecting data
- `completed`: Successfully finished with no errors
- `completed_with_errors`: Finished but some resources failed
- `failed`: Job failed completely

---

**Last Updated:** November 5, 2025
**Version:** 1.0.0
