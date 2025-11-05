# Fix GCP Permissions - Cloud Asset API Not Enabled

## 🔴 GCP Issue Found

Your GCP service account needs the **Cloud Asset API enabled**:

❌ **Cloud Asset API** - NOT enabled
✅ **BigQuery API** - Working

**Error:** "Cloud Asset API has not been used in project... or it is disabled"

---

## ✅ Quick Fix (2 methods)

### Method 1: Using GCP Console (Easiest)

#### Step 1: Enable Cloud Asset API

1. **Go to this URL** (opens in your browser):
   ```
   https://console.developers.google.com/apis/api/cloudasset.googleapis.com/overview?project=533096710170
   ```

2. **Click "ENABLE"** button

3. **Wait 2-3 minutes** for API to activate

#### Step 2: Verify Service Account Roles

1. **Go to IAM**: https://console.cloud.google.com/iam-admin/iam?project=fresh-almanac-445207-q9

2. **Find your service account:**
   ```
   finops-collector-test@fresh-almanac-445207-q9.iam.gserviceaccount.com
   ```

3. **Verify it has these roles:**
   - ✅ Cloud Asset Viewer
   - ✅ Compute Viewer
   - ✅ BigQuery User
   - ✅ Billing Account Viewer (optional for costs)

4. **If missing, click "Edit" and add the roles**

---

### Method 2: Using gcloud CLI (Faster)

Open terminal and run:

```bash
# Login to GCP
gcloud auth login

# Set your project
gcloud config set project fresh-almanac-445207-q9

# Enable Cloud Asset API
gcloud services enable cloudasset.googleapis.com

# Enable other required APIs
gcloud services enable compute.googleapis.com
gcloud services enable storage.googleapis.com

# Verify service account roles
gcloud projects get-iam-policy fresh-almanac-445207-q9 \
  --flatten="bindings[].members" \
  --filter="bindings.members:finops-collector-test@fresh-almanac-445207-q9.iam.gserviceaccount.com"

# If Cloud Asset Viewer role is missing, add it:
gcloud projects add-iam-policy-binding fresh-almanac-445207-q9 \
  --member="serviceAccount:finops-collector-test@fresh-almanac-445207-q9.iam.gserviceaccount.com" \
  --role="roles/cloudasset.viewer"

# If Compute Viewer role is missing:
gcloud projects add-iam-policy-binding fresh-almanac-445207-q9 \
  --member="serviceAccount:finops-collector-test@fresh-almanac-445207-q9.iam.gserviceaccount.com" \
  --role="roles/compute.viewer"
```

---

## ⏱️ Wait Time

After enabling API and assigning roles:
- **Wait 5 minutes** for changes to propagate through GCP

---

## ✅ Test After Fixing

After waiting 5 minutes, run:

```bash
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-gcp-credentials.ts
```

**Expected output:**
```
✅ Cloud Asset API access successful!
Resources found: 0 (or more if you have VMs)
✅ BigQuery API access successful!
```

---

## 🔄 Collect GCP Data Again

Once tests pass:

1. **Go to:** http://localhost:3000/settings/credentials
2. **Find:** GCP-Yozy credential
3. **Click:** "Collect Data" button
4. **Wait:** 2-3 minutes
5. **Check:** Dashboard should update

---

## 🧪 Create Test GCP Resources

To see actual data, create a test resource:

### Option 1: Create Storage Bucket (Free Tier)

```bash
# Using gcloud CLI
gsutil mb -p fresh-almanac-445207-q9 -l us-central1 gs://finops-test-bucket-12345/

# Or via Console:
1. GCP Console → Cloud Storage → Create Bucket
2. Name: finops-test-bucket-12345
3. Location: us-central1
4. Create
```

### Option 2: Create VM Instance

1. **Go to:** Compute Engine → VM instances
2. **Click:** Create Instance
3. **Settings:**
   - Name: test-vm
   - Region: us-central1
   - Machine type: e2-micro (free tier)
4. **Create**
5. **Wait 2 minutes**
6. **Collect data in app**

---

## 📊 Expected Results

### After Enabling API (Project Still Empty):
```
Cloud Asset API: ✅ Working
Resources Found: 0 (project is empty)
BigQuery Access: ✅ Working
Datasets: 0 (no billing export)
```

### After Creating Resources:
```
Cloud Asset API: ✅ Working
Resources Found: 1+ (your VMs, buckets, etc.)
Dashboard: Shows GCP resources!
```

---

## 🎯 Required GCP APIs

Make sure these are enabled:

```bash
# Check enabled APIs
gcloud services list --enabled --project=fresh-almanac-445207-q9

# Should include:
# - cloudasset.googleapis.com (REQUIRED for resources)
# - compute.googleapis.com (for VMs)
# - storage.googleapis.com (for buckets)
# - bigquery.googleapis.com (for costs - optional)

# Enable all at once:
gcloud services enable \
  cloudasset.googleapis.com \
  compute.googleapis.com \
  storage.googleapis.com \
  bigquery.googleapis.com \
  --project=fresh-almanac-445207-q9
```

---

## 🔍 Verify Service Account Roles

Required roles for the service account:

| Role | Purpose | Required |
|------|---------|----------|
| Cloud Asset Viewer | Discover resources | ✅ Yes |
| Compute Viewer | View VMs, disks | ✅ Yes |
| BigQuery User | Read billing data | Optional |
| Billing Account Viewer | Access costs | Optional |

Check assigned roles:
```bash
gcloud projects get-iam-policy fresh-almanac-445207-q9 \
  --flatten="bindings[].members" \
  --filter="bindings.members:finops-collector-test@fresh-almanac-445207-q9.iam.gserviceaccount.com" \
  --format="table(bindings.role)"
```

---

## 💡 About BigQuery Billing Export

**Current Status:** No billing datasets found

**What this means:**
- ✅ Resource collection will work
- ⚠️ Cost data won't be available
- 💡 This is optional - resources are more important!

**To enable (optional):**
1. Go to: Billing → Billing export
2. Enable "BigQuery export"
3. Select project: fresh-almanac-445207-q9
4. Create dataset: billing_export
5. Wait 24-48 hours for data

**Note:** You can skip this for now and just collect resources!

---

## ❓ FAQ

### Q: How long after enabling API can I collect data?

**A:** Wait 5 minutes for API to fully activate, then collect data.

### Q: Do I need BigQuery billing export?

**A:** No, it's optional. You'll still see resources, just not costs.

### Q: Will this fix the "Failed to load cloud data" error?

**A:** Not immediately. You need to:
1. Enable APIs
2. Collect data again
3. Have actual resources in GCP (or create test resources)

### Q: My project is empty, will collection still work?

**A:** Yes! Collection will complete successfully with 0 resources. That's correct behavior.

---

## 🎯 Summary

**Your GCP Issues:**
1. ❌ Cloud Asset API not enabled → Enable it!
2. ⚠️ Project appears empty → Normal if new
3. ⚠️ No billing export → Optional for costs

**Fix Steps:**
1. Enable Cloud Asset API (Method 1 or 2 above)
2. Wait 5 minutes
3. Test credentials
4. Collect data again
5. (Optional) Create test resource

**Expected Timeline:**
- Enable API: 2 minutes
- Wait for propagation: 5 minutes
- Collect data: 2-3 minutes
- **Total: ~10 minutes**

---

## 🚀 Quick Commands

```bash
# 1. Enable APIs
gcloud services enable cloudasset.googleapis.com compute.googleapis.com --project=fresh-almanac-445207-q9

# 2. Wait 5 minutes...

# 3. Test credentials
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-gcp-credentials.ts

# 4. If tests pass, collect via UI:
# http://localhost:3000/settings/credentials → Click "Collect Data" on GCP-Yozy
```

---

**Last Updated:** November 5, 2025

**Your GCP Project:** fresh-almanac-445207-q9
**Service Account:** finops-collector-test@fresh-almanac-445207-q9.iam.gserviceaccount.com
