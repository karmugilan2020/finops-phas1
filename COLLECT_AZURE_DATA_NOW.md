# 🚀 Collect Azure Data - Step by Step Guide

## ✅ Your Permissions Are Fixed!

All Azure permissions are now working. Time to collect data!

---

## 🎯 Quick Instructions

### Step 1: Go to Credentials Page

Open your browser and navigate to:
```
http://localhost:3000/settings/credentials
```

### Step 2: Find Your Azure Credential

Look for the credential card named: **"Azure-yozy"**

It should show:
- Provider: Azure
- Status: Active
- Last validated timestamp

### Step 3: Click "Collect Data" Button

On the Azure-yozy credential card, click the blue **"Collect Data"** button

### Step 4: Confirm

A confirmation dialog will appear. Click **"OK"** or **"Confirm"**

### Step 5: Wait 2-3 Minutes

The collection runs in the background. You'll see:
- A success message
- Or you can refresh the page to see updated status

### Step 6: Check Dashboard

After 2-3 minutes, go to:
```
http://localhost:3000/finops/phase1
```

---

## 🔍 What to Expect

### Scenario 1: Your Subscription Has Azure Resources

✅ **You will see:**
- Resources listed in the dashboard
- Cost data (if available, 24-48h delay)
- "No Azure Data Available" message disappears
- Azure VMs, disks, storage accounts, etc.

### Scenario 2: Your Subscription Is Empty (Current Situation)

⚠️ **You will see:**
- Collection completes successfully (no errors!)
- But still "No Azure Data Available"
- This is **NORMAL and EXPECTED**
- **Why:** Because you have 0 resources in Azure

**Solution:** Create a test resource (see below)

---

## 🧪 Test: Create a Sample Azure Resource

To verify everything works, create a test resource:

### Option 1: Create a Test Storage Account (Cheapest)

1. **Go to Azure Portal:** https://portal.azure.com
2. **Click** "+ Create a resource"
3. **Search for** "Storage account"
4. **Click** "Create"

**Settings:**
```
Resource group: Create new → "test-finops"
Storage account name: finopstest[random numbers]
Region: East US
Performance: Standard
Redundancy: LRS (locally redundant)
```

5. **Click** "Review + create"
6. **Click** "Create"
7. **Wait 2 minutes** for creation

**Cost:** ~$0.02 per GB per month (almost free!)

### After Creating Storage Account

1. **Go back to** http://localhost:3000/settings/credentials
2. **Click "Collect Data"** again on Azure-yozy
3. **Wait 2-3 minutes**
4. **Refresh** http://localhost:3000/finops/phase1
5. **You should now see:**
   - ✅ Azure Storage Account listed!
   - ✅ "No Azure Data Available" gone!
   - ✅ Resource count: 1

---

## 📊 Verification Commands

### Check Collection Job Status

Run this in your terminal:
```bash
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/check-azure-status.ts
```

Look for:
- ✅ Status: "completed" (not "completed_with_errors")
- ✅ Errors: 0 (not 2)
- ℹ️ Resources Found: (count of your actual resources)

### Test API Permissions

```bash
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-azure-credentials.ts
```

Should show:
- ✅ Test 1: Authentication successful
- ✅ Test 2: Cost Management API access successful
- ✅ Test 3: Resource Graph API access successful

---

## 🎯 Expected Timeline

| Action | Timeline | Result |
|--------|----------|--------|
| Fix permissions | ✅ Done | APIs now accessible |
| Collect data | 2-3 minutes | Job completes |
| Resources appear | Immediate | If resources exist |
| Cost data | 24-48 hours | Azure delay |

---

## ❓ FAQ

### Q: I clicked "Collect Data" but still see "No Azure Data Available"

**A:** This means your Azure subscription is empty. Create a test resource!

### Q: How long does collection take?

**A:** 2-3 minutes for data collection to complete.

### Q: When will I see cost data?

**A:** Azure cost data has a 24-48 hour delay. Resources appear immediately, costs take time.

### Q: How do I know if collection succeeded?

**A:** Run the status check script:
```bash
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/check-azure-status.ts
```

Look for:
- Status: "completed" (good!)
- Errors: 0 (good!)
- Resources Found: number (0 if subscription is empty)

### Q: The old job shows "completed_with_errors"

**A:** That was the OLD job before fixing permissions. Click "Collect Data" again to create a NEW job.

### Q: Still shows errors after new collection

**A:** Check the error message. If permissions are fixed, you might need to:
1. Wait 10 minutes for Azure to fully propagate permissions
2. Verify roles are assigned: `az role assignment list --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa`

---

## 🎉 Success Indicators

You'll know it worked when:

### Without Resources (Empty Subscription):
- ✅ Collection status: "completed"
- ✅ Errors: 0
- ✅ Resources found: 0
- ⚠️ Dashboard: Still shows "No Azure Data Available" (because subscription is empty!)

### With Resources:
- ✅ Collection status: "completed"
- ✅ Errors: 0
- ✅ Resources found: 1+
- ✅ Dashboard: Shows Azure resources!
- ✅ "No Azure Data Available" message gone!

---

## 🚀 Quick Start Checklist

- [x] Azure permissions fixed
- [x] Test credentials (all passing)
- [ ] **→ Go to http://localhost:3000/settings/credentials**
- [ ] **→ Click "Collect Data" on Azure-yozy**
- [ ] **→ Wait 2-3 minutes**
- [ ] **→ Check http://localhost:3000/finops/phase1**
- [ ] (If still "No Data") Create test Azure resource
- [ ] Click "Collect Data" again
- [ ] Verify resources appear in dashboard

---

## 📞 Still Need Help?

If after following these steps you still see issues:

1. **Check job status:**
   ```bash
   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/check-azure-status.ts
   ```

2. **Check latest job details in database:**
   ```bash
   npm run db:studio
   ```
   Navigate to `mcp_collection_jobs` table and check the latest Azure job

3. **Look for error messages** in the job record

---

**Remember:** "No Azure Data Available" is CORRECT if your subscription is empty!

Create a test resource to see data appear! 🎯
