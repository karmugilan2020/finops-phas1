# Fix Azure Permissions - Action Required

## 🔴 Problem Identified

Your Azure service principal is **missing required permissions**:

❌ **Cost Management Reader** role - NOT assigned
❌ **Reader** role - NOT assigned

This is why you're seeing:
- ✅ Authentication works (credentials are valid)
- ❌ Cost collection fails (no Cost Management Reader permission)
- ❌ Resource discovery fails (no Reader permission)

---

## ✅ Solution: Assign Required Roles

You need to assign TWO roles to your service principal.

### Your Service Principal Details:
```
Client ID: c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa
Subscription ID: 2c2b9bcf-e2f3-4169-a507-6c51d0aae35e
```

---

## Method 1: Using Azure Portal (Easiest)

### Step 1: Assign "Cost Management Reader" Role

1. **Open Azure Portal**: https://portal.azure.com

2. **Navigate to Subscriptions**
   - Search for "Subscriptions" in the top search bar
   - Click on "Subscriptions"

3. **Select Your Subscription**
   - Click on subscription `2c2b9bcf-e2f3-4169-a507-6c51d0aae35e`

4. **Go to Access Control (IAM)**
   - Click "Access control (IAM)" in the left sidebar

5. **Add Role Assignment**
   - Click "+ Add" button at the top
   - Select "Add role assignment"

6. **Select Role**
   - Search for: **Cost Management Reader**
   - Select it
   - Click "Next"

7. **Select Members**
   - Click "+ Select members"
   - Search for: `c62f5bf8` (your service principal ID)
   - Or search by name: **Azure-yozy** or **finops-collector-test**
   - Click "Select"

8. **Review and Assign**
   - Click "Review + assign"
   - Click "Review + assign" again (confirmation)

9. **Wait for Confirmation**
   - You'll see a green notification "Role assignment added"

### Step 2: Assign "Reader" Role

Repeat the same process but select **"Reader"** role instead:

1. Still in **Access control (IAM)**
2. Click "+ Add" → "Add role assignment"
3. Select role: **Reader**
4. Click "Next"
5. Click "+ Select members"
6. Search for: `c62f5bf8` (same service principal)
7. Click "Select"
8. Click "Review + assign" twice

---

## Method 2: Using Azure CLI (Faster)

Open PowerShell or Command Prompt and run:

```bash
# Login to Azure
az login

# Assign Cost Management Reader role
az role assignment create \
  --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa \
  --role "Cost Management Reader" \
  --scope /subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e

# Assign Reader role
az role assignment create \
  --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa \
  --role "Reader" \
  --scope /subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e
```

### Expected Output:

```json
{
  "id": "/subscriptions/.../roleAssignments/...",
  "name": "...",
  "properties": {
    "principalId": "cf6caa30-1f1a-4027-9a8c-5b0be0397f46",
    "roleDefinitionId": ".../Cost Management Reader",
    "scope": "/subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e"
  },
  "type": "Microsoft.Authorization/roleAssignments"
}
```

---

## Method 3: Using Azure PowerShell

```powershell
# Login to Azure
Connect-AzAccount

# Assign Cost Management Reader role
New-AzRoleAssignment `
  -ObjectId cf6caa30-1f1a-4027-9a8c-5b0be0397f46 `
  -RoleDefinitionName "Cost Management Reader" `
  -Scope "/subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e"

# Assign Reader role
New-AzRoleAssignment `
  -ObjectId cf6caa30-1f1a-4027-9a8c-5b0be0397f46 `
  -RoleDefinitionName "Reader" `
  -Scope "/subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e"
```

---

## ⏱️ Wait Time

After assigning roles:
- **Wait 5-10 minutes** for permissions to propagate through Azure
- Azure role assignments take time to become active globally

---

## ✅ Verify Permissions Were Assigned

### Using Azure Portal:

1. Go to **Subscriptions**
2. Select your subscription
3. Click **Access control (IAM)**
4. Click **Role assignments** tab
5. Search for your service principal ID: `c62f5bf8`
6. You should see TWO entries:
   - ✅ Cost Management Reader
   - ✅ Reader

### Using Azure CLI:

```bash
# Check role assignments
az role assignment list \
  --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa \
  --all \
  --output table
```

Expected output:
```
Principal                             Role                      Scope
------------------------------------  ------------------------  ------------------------------------------
c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa  Cost Management Reader    /subscriptions/2c2b9bcf-e2f3-4169-a507...
c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa  Reader                    /subscriptions/2c2b9bcf-e2f3-4169-a507...
```

---

## 🧪 Test After Assigning Roles

After waiting 5-10 minutes, run the test script again:

```bash
cd /d/Saas-Claude-API
npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/test-azure-credentials.ts
```

You should now see:
- ✅ Test 1: Authentication successful
- ✅ Test 2: Cost Management API access successful
- ✅ Test 3: Resource Graph API access successful

---

## 🔄 Collect Data Again

Once permissions are verified:

1. **Go to credentials page**
   ```
   http://localhost:3000/settings/credentials
   ```

2. **Find your Azure credential** (Azure-yozy)

3. **Click "Collect Data"** button

4. **Wait 2-3 minutes**

5. **Check results:**
   ```bash
   npx ts-node --compiler-options '{"module":"CommonJS"}' scripts/check-azure-status.ts
   ```

6. **View dashboard:**
   ```
   http://localhost:3000/finops/phase1
   ```

---

## 📊 Expected Results After Fix

After fixing permissions and collecting data, you should see:

### If you have Azure resources:
- ✅ Cost data in `cost_data` table
- ✅ Resources in `cloud_resources` table
- ✅ Azure VMs, disks, storage accounts in dashboard
- ✅ Cost charts showing Azure spend

### If your subscription is empty:
- ⚠️  No resources found (this is normal!)
- ⚠️  No/minimal cost data
- ℹ️  Create a test VM to see resources appear

---

## 🆘 Still Having Issues?

### Issue: "Role assignment already exists"

This means the role was already assigned. Check:
```bash
az role assignment list --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa --all
```

### Issue: "Insufficient privileges to assign role"

You need **Owner** or **User Access Administrator** role on the subscription to assign roles.

Ask your Azure subscription owner to:
1. Give you Owner role temporarily
2. Or ask them to assign the roles for you

### Issue: Still getting "Access Denied" after 10 minutes

1. Try signing out and back in to Azure Portal
2. Verify service principal exists:
   ```bash
   az ad sp show --id c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa
   ```
3. Try deleting and re-creating the service principal

---

## 📝 Summary

**What you need to do:**

1. ✅ Assign **Cost Management Reader** role
2. ✅ Assign **Reader** role
3. ⏱️ Wait 5-10 minutes
4. 🧪 Test credentials
5. 🔄 Collect data again

**Commands (Azure CLI):**

```bash
az login

az role assignment create \
  --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa \
  --role "Cost Management Reader" \
  --scope /subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e

az role assignment create \
  --assignee c62f5bf8-9c7e-48bc-a42e-d12f75ce96fa \
  --role "Reader" \
  --scope /subscriptions/2c2b9bcf-e2f3-4169-a507-6c51d0aae35e
```

---

**Last Updated:** November 5, 2025
