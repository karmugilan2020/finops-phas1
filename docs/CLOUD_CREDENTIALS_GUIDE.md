# ☁️ Cloud Credentials - Fetch Real Data Guide

## 🎯 Overview

Connect your actual AWS/Azure/GCP accounts to fetch **real cost and resource data** instead of using demo data!

---

## 🚀 Quick Start

### Step 1: Navigate to Credentials Page

After logging in, go to:
```
http://localhost:3001/settings/credentials
```

### Step 2: Add Your Cloud Credential

1. Click **"Add Credential"** button
2. Select cloud provider (AWS, Azure, GCP)
3. Enter your credentials
4. Click **"Add Credential"**

### Step 3: Collect Real Data

1. Find your newly added credential
2. Click **"Collect Data"** button
3. Wait a few minutes for collection to complete
4. Refresh your dashboard to see real data!

---

## 🔐 AWS Credentials Setup

### What You Need

To connect AWS, you need:
1. **AWS Access Key ID** (starts with `AKIA...`)
2. **AWS Secret Access Key** (long secret string)
3. **Default Region** (e.g., `us-east-1`)

### How to Get AWS Credentials

#### Option 1: Create IAM User (Recommended)

1. **Go to AWS Console** → IAM → Users
2. **Click "Create User"**
   - Username: `cloudoptima-finops`
3. **Attach Policies** (Read-only permissions):
   - `ReadOnlyAccess` (or create custom policy below)
4. **Create Access Key**
   - Use case: Application running outside AWS
   - Copy Access Key ID and Secret Access Key
5. **Use in CloudOptima**

#### Option 2: Use Existing IAM User

If you already have an IAM user:
1. IAM → Users → Select your user
2. Security credentials → Create access key
3. Copy credentials

### Required AWS Permissions

Your IAM user needs these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetCostForecast",
        "ec2:DescribeInstances",
        "ec2:DescribeVolumes",
        "ec2:DescribeSnapshots",
        "s3:ListAllMyBuckets",
        "s3:GetBucketLocation",
        "rds:DescribeDBInstances",
        "lambda:ListFunctions",
        "cloudwatch:GetMetricStatistics"
      ],
      "Resource": "*"
    }
  ]
}
```

**Policy Name**: `CloudOptimaFinOpsReadOnly`

### Security Best Practices

✅ **DO:**
- Use read-only IAM policies
- Create a dedicated IAM user for CloudOptima
- Rotate access keys regularly
- Enable MFA on your AWS account

❌ **DON'T:**
- Use your root AWS account
- Grant write permissions
- Share credentials in plain text
- Commit credentials to git

---

## 📝 Adding AWS Credentials - Step by Step

### Using the UI

1. **Open Credentials Page**
   ```
   http://localhost:3001/settings/credentials
   ```

2. **Click "Add Credential"**

3. **Fill in the Form**
   ```
   Provider: AWS
   Credential Name: Production AWS Account
   AWS Access Key ID: AKIAIOSFODNN7EXAMPLE
   AWS Secret Access Key: wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
   Default Region: us-east-1
   ```

4. **Click "Add Credential"**

5. **See Your Credential Listed**

### Using the API

```bash
curl -X POST http://localhost:3001/api/credentials \
  -H "Content-Type: application/json" \
  -H "Cookie: auth-token=YOUR_TOKEN" \
  -d '{
    "provider": "aws",
    "name": "Production AWS Account",
    "credentials": {
      "accessKeyId": "AKIA...",
      "secretAccessKey": "...",
      "region": "us-east-1"
    },
    "regions": ["us-east-1", "us-west-2"],
    "services": ["ec2", "ebs", "s3", "rds", "lambda"]
  }'
```

---

## 🔄 Collecting Real Data

### What Gets Collected

When you click "Collect Data", CloudOptima fetches:

#### 1. Cost Data (Last 30 Days)
- ✅ Daily cost breakdown
- ✅ Cost by service (EC2, S3, RDS, etc.)
- ✅ Cost by region
- ✅ Total spend

#### 2. EC2 Instances
- ✅ Instance IDs and names
- ✅ Instance types and states
- ✅ Tags and metadata
- ✅ VPC and subnet info

#### 3. EBS Volumes
- ✅ Volume IDs and sizes
- ✅ Volume types (gp2, gp3, io1, etc.)
- ✅ Attachment state
- ✅ Encryption status

#### 4. (Future) More Resources
- S3 Buckets
- RDS Instances
- Lambda Functions
- CloudFront Distributions

### How to Trigger Collection

**From UI:**
1. Go to credentials page
2. Find your credential
3. Click **"Collect Data"** button
4. Wait for confirmation

**From API:**
```bash
curl -X POST http://localhost:3001/api/collect-data \
  -H "Content-Type: application/json" \
  -H "Cookie: auth-token=YOUR_TOKEN" \
  -d '{
    "credentialId": "YOUR_CREDENTIAL_ID"
  }'
```

### Collection Progress

Collection runs in the background and typically takes:
- **Small accounts**: 1-2 minutes
- **Medium accounts**: 3-5 minutes
- **Large accounts**: 5-10 minutes

You can monitor progress:
1. Check `mcp_collection_jobs` table in Prisma Studio
2. Look for job status: `running`, `completed`, or `failed`

---

## 📊 View Your Real Data

After collection completes:

### 1. Dashboard
```
http://localhost:3001/dashboard
```
- See actual total costs
- View real resource counts
- Check your spend trends

### 2. Phase 1 Page
```
http://localhost:3001/finops/phase1
```
- Detailed resource inventory
- Region-specific costs
- Service breakdowns

### 3. API Endpoints

All API endpoints now return your real data:
```bash
# Your actual costs
curl http://localhost:3001/api/aws/costs

# Your actual resources
curl http://localhost:3001/api/aws/resources

# Your actual recommendations
curl http://localhost:3001/api/aws/recommendations
```

---

## 🔒 Security Features

### Credential Encryption

Your cloud credentials are **encrypted at rest** using AES-256-CBC:

```typescript
// Before storage
{
  "accessKeyId": "AKIA...",
  "secretAccessKey": "secret123"
}

// In database (encrypted)
"a3f8d9e2:4b7c1a9f..."
```

### What's Protected

✅ **Encrypted:**
- AWS Access Keys
- Azure Client Secrets
- GCP Service Account Keys

✅ **Secure Storage:**
- HTTP-only cookies for auth
- Encrypted credentials in PostgreSQL
- No credentials in logs or API responses

✅ **Access Control:**
- Tenant isolation (you can only see your credentials)
- Role-based access (admin only)
- JWT authentication required

---

## 🐛 Troubleshooting

### "Failed to add credential"

**Check:**
1. Are you logged in?
2. Is the credential format correct?
3. Check browser console for errors

### "Failed to collect data"

**Common Issues:**

1. **Invalid Credentials**
   - Verify Access Key ID and Secret
   - Test in AWS CLI: `aws sts get-caller-identity`

2. **Insufficient Permissions**
   - Check IAM policies
   - Ensure read access to Cost Explorer and EC2

3. **Region Not Enabled**
   - Use a region that's enabled in your AWS account
   - Common regions: us-east-1, us-west-2, eu-west-1

4. **Cost Explorer Not Enabled**
   - Go to AWS Cost Explorer console
   - Enable it (takes 24 hours to populate)

### "No data appearing"

**Wait Time:**
- Collection takes 1-10 minutes
- Refresh your dashboard after waiting

**Check Job Status:**
```bash
# Open Prisma Studio
npm run db:studio

# Navigate to: mcp_collection_jobs table
# Check status and error messages
```

### API Errors

**Error: "Unauthorized"**
- You're not logged in
- Go to `/login` and sign in

**Error: "Credential not found"**
- Credential was deleted
- Use wrong credential ID
- Create a new credential

---

## 📈 Data Freshness

### How Often to Collect

**Recommended:**
- **Daily**: For cost tracking
- **Weekly**: For resource inventory
- **Monthly**: For trend analysis

### Auto-Collection (Future)

We're planning to add:
- ✅ Scheduled daily collection
- ✅ Automatic data refresh
- ✅ Incremental updates
- ✅ Real-time cost alerts

For now, click "Collect Data" manually when you want fresh data.

---

## 🎯 What Happens to Demo Data

### Before Adding Credentials

You see **demo data**:
- Acme Corporation's sample costs
- Pre-seeded EC2 instances
- Mock recommendations

### After Collecting Real Data

Your dashboard shows:
- ✅ **Your actual AWS costs**
- ✅ **Your real EC2 instances**
- ✅ **Your EBS volumes**
- ✅ **Real optimization opportunities**

Demo data is **NOT deleted**, it's just not shown because you now have real data for your tenant!

---

## 🔄 Multiple Cloud Accounts

### Add Multiple Credentials

You can add:
- ✅ Multiple AWS accounts (dev, staging, prod)
- ✅ Different regions per account
- ✅ Different services per account

**Example:**
```
1. Production AWS (us-east-1)
2. Staging AWS (us-west-2)
3. Development AWS (eu-west-1)
```

### Collect from All

Click "Collect Data" on each credential separately.

Data is automatically:
- ✅ Aggregated by tenant
- ✅ Separated by credential
- ✅ Combined in dashboard totals

---

## 📊 Database Tables Updated

When you collect data, these tables are populated:

### `cloud_credentials`
- Your encrypted AWS/Azure/GCP credentials
- Status and last validated timestamp

### `cost_data`
- Daily cost data points
- Service and region breakdowns

### `cloud_resources`
- EC2 instances, EBS volumes
- Tags, metadata, state

### `mcp_collection_jobs`
- Collection job history
- Status, progress, errors

### `recommendations` (Future)
- Auto-generated optimization suggestions
- Based on your real resource usage

---

## ✅ Testing Checklist

Before using production credentials, test with a dev account:

- [ ] Create IAM user with read-only access
- [ ] Generate access key
- [ ] Add credential to CloudOptima
- [ ] Click "Collect Data"
- [ ] Wait 5 minutes
- [ ] Refresh dashboard
- [ ] Verify real data appears
- [ ] Check cost data matches AWS console
- [ ] Verify resources are listed correctly
- [ ] Delete test credential when done

---

## 🚀 Ready to Connect!

**Start here:**
```
http://localhost:3001/settings/credentials
```

**Steps:**
1. Login to CloudOptima
2. Go to Settings → Credentials
3. Add your AWS credentials
4. Click "Collect Data"
5. Wait a few minutes
6. View your real data in the dashboard!

---

## 🔗 Quick Links

- **Credentials Page**: `/settings/credentials`
- **Dashboard**: `/dashboard`
- **API Docs**: `/docs/API_INTEGRATION_COMPLETE.md`
- **Database**: `npm run db:studio`

---

## 📞 Need Help?

**Common Questions:**

1. **How do I get AWS credentials?**
   - See "AWS Credentials Setup" section above

2. **Is my data secure?**
   - Yes! Credentials are encrypted with AES-256
   - See "Security Features" section

3. **How long does collection take?**
   - 1-10 minutes depending on account size

4. **Can I use multiple AWS accounts?**
   - Yes! Add multiple credentials

5. **What if I have errors?**
   - Check "Troubleshooting" section
   - Check job status in Prisma Studio

---

**Happy cost optimizing! 🎉**

Your CloudOptima platform is now ready to work with **real cloud data**!
