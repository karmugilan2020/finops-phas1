# GCP Page Fixes - Real Data & Expandable Cards

## Issues Fixed

### 1. GCP Resources API Bug ✅
**Problem**: The `/api/gcp/resources` endpoint was incorrectly querying Azure resources instead of GCP resources.

**Files Changed**:
- `app/api/gcp/resources/route.ts`

**Changes Made**:
```typescript
// BEFORE (lines 26-38):
const cacheKey = `azure:resources:...`  // ❌ Wrong cache key
whereClause = {
  tenantId,
  provider: 'azure'  // ❌ Querying Azure instead of GCP
}
console.error('Failed to fetch Azure resources:', error)  // ❌ Wrong error message

// AFTER:
const cacheKey = `gcp:resources:...`  // ✅ Correct cache key
whereClause = {
  tenantId,
  provider: 'gcp'  // ✅ Correctly querying GCP
}
console.error('Failed to fetch GCP resources:', error)  // ✅ Correct error message
```

### 2. GCP Page Using Dummy Data ✅
**Problem**: The GCP page (`app/clouds/gcp/page.tsx`) was displaying hard-coded dummy data instead of real data from the database.

**Files Changed**:
- `app/clouds/gcp/page.tsx` (completely rewritten)
- `app/clouds/gcp/page_old.tsx` (backup of old version)

**Changes Made**:

#### A. Real Data Integration
**Before**: Used hard-coded arrays for regions, services, recommendations
```typescript
// Old dummy data
const gcpRegions = [
  { id: "us-central1", resources: 134, cost: 6492 },  // ❌ Fake data
  ...
]
const gcpServices = [
  { name: "Compute Engine", count: 67, cost: 4890 },  // ❌ Fake data
  ...
]
```

**After**: Fetches real data from APIs
```typescript
// New real data fetching
const [resourcesData, setResourcesData] = useState<any>(null)
const [costsData, setCostsData] = useState<any>(null)

const fetchData = async () => {
  const [resources, costs] = await Promise.all([
    fetch(`/api/gcp/resources?${params.toString()}`).then(r => r.json()),
    fetch('/api/gcp/costs?view=current_month').then(r => r.json())
  ])
  setResourcesData(resources)  // ✅ Real data from database
  setCostsData(costs)
}
```

#### B. Dynamic Service Cards
**Before**: Static service list with fake counts/costs
```typescript
const displayServices = costByService?.services?.map(...) || gcpServices  // Fallback to dummy
```

**After**: Computed from real database resources
```typescript
const gcpServicesFromData = useMemo(() => {
  if (!resourcesData?.summary?.byType) return []

  return Object.entries(resourcesData.summary.byType).map(([type, data]) => ({
    name: mapResourceTypeToServiceName(type),  // Real service name
    count: data.count,                          // Real resource count
    cost: data.cost,                            // Real cost data
    icon: gcpServiceIcons[type] || Server,     // Dynamic icon
    color: GCP_COLORS[index % GCP_COLORS.length]
  }))
}, [resourcesData])  // ✅ Recomputes when real data changes
```

### 3. Missing Expandable Resource Cards ✅
**Problem**: GCP resource cards didn't expand to show individual resource details like AWS page does.

**Solution**: Implemented expandable cards matching AWS functionality.

**New Features**:
1. **Click to expand/collapse** - Cards expand to full width when clicked
2. **Individual resource details** - Shows all resources of that service type:
   - Resource name/ID
   - Resource type
   - State (RUNNING, TERMINATED, READY, etc.)
   - Region/Location
   - Monthly cost
   - Optimization score
   - Tags (up to 2 shown, with +N more indicator)
3. **Smooth animations** - Using framer-motion for expand/collapse
4. **Chevron indicator** - Rotates when card expands
5. **Ring highlight** - Expanded card has green ring border

**Code Pattern**:
```typescript
const [expandedService, setExpandedService] = useState<string | null>(null)

// In render:
{gcpServicesFromData.map((service) => {
  const isExpanded = expandedService === service.name
  const serviceResources = resourcesData?.resources?.filter((res) =>
    mapResourceTypeToServiceName(res.resourceType) === service.name
  ) || []

  return (
    <Card
      className={isExpanded && "ring-2 ring-green-400"}
      onClick={() => setExpandedService(isExpanded ? null : service.name)}
    >
      {/* Card header with chevron */}
      <ChevronDown className={isExpanded ? "rotate-180" : ""} />

      {/* Expanded details */}
      {isExpanded && serviceResources.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {serviceResources.map((res) => (
            <div className="p-3 bg-muted/40 rounded-lg">
              <p>{res.name || res.resourceId}</p>
              <Badge>{res.state}</Badge>
              <span>{res.region}</span>
              <span>${res.monthlyCost?.toFixed(2)}/mo</span>
              {/* Tags, optimization score, etc. */}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
})}
```

## Resource Type Mapping

Updated to match actual GCP resource types in database:

```typescript
const gcpServiceIcons: Record<string, any> = {
  'gcp_compute_instance': Server,      // ✅ Compute Engine VMs
  'gcp_disk': HardDrive,               // ✅ Persistent Disks
  'gcp_vpc': Network,                   // ✅ VPC Networks
  'gcp_static_ip': Globe,              // ✅ Static IP Addresses
  'gcp_storage_bucket': Database,      // Storage Buckets
  'gcp_sql_instance': Database,        // Cloud SQL
  'gcp_kubernetes_cluster': Container, // GKE Clusters
  'gcp_function': Zap,                 // Cloud Functions
  'gcp_cloud_run': Code,               // Cloud Run
}

const mapResourceTypeToServiceName = (resourceType: string): string => {
  const mapping: Record<string, string> = {
    'gcp_compute_instance': 'Compute Instance',
    'gcp_disk': 'Disk',
    'gcp_vpc': 'VPC Network',
    'gcp_static_ip': 'Static IP',
    // ... etc
  }
  return mapping[resourceType] || resourceType
}
```

## Current Database State

Your GCP project has **9 real resources**:

| Type | Name | Region | State |
|------|------|--------|-------|
| Compute Instance | devozylite | us-central1-a | TERMINATED |
| Compute Instance | devozylite-jenkins-server | us-central1-c | TERMINATED |
| Compute Instance | cliqvenus | us-central1-c | TERMINATED |
| Disk | devozylite | us-central1-a | READY |
| Disk | jenkins | us-central1-c | READY |
| Disk | cliqvenus | us-central1-c | READY |
| Static IP | devozylite | us-central1 | IN_USE |
| Static IP | devozylitejenkins | us-central1 | IN_USE |
| VPC Network | default | global | unknown |

## Testing the Changes

### 1. Open GCP Page
```
http://localhost:3000/clouds/gcp
```

### 2. Verify Real Data Display
- **Total Resources**: Should show 9
- **Service Cards**: Should show 4 service types:
  - Compute Instance (3 resources)
  - Disk (3 resources)
  - Static IP (2 resources)
  - VPC Network (1 resource)
- **Regional Overview**: Should show us-central1 regions

### 3. Test Expandable Cards
1. Go to **Resources** tab
2. Click any service card (e.g., "Compute Instance")
3. Card should expand to full width
4. Should display all 3 compute instances with details:
   - devozylite (TERMINATED, us-central1-a)
   - devozylite-jenkins-server (TERMINATED, us-central1-c)
   - cliqvenus (TERMINATED, us-central1-c)
5. Click card again to collapse

### 4. Test Filters
- Select region filter → Should filter resources
- Select service filter → Should filter to specific service type
- All filters working with real data

## Pages Comparison

| Feature | AWS Page | GCP Page (OLD) | GCP Page (NEW) | Azure Page |
|---------|----------|----------------|----------------|------------|
| Real resource data | ✅ | ❌ Dummy | ✅ Real | ❌ Costs only |
| Expandable cards | ✅ | ❌ | ✅ | ❌ |
| Individual resource details | ✅ | ❌ | ✅ | ❌ |
| Region filtering | ✅ | ✅ | ✅ | ✅ |
| Service filtering | ✅ | ✅ | ✅ | ✅ |
| Loading states | ✅ | ✅ | ✅ | ✅ |
| Empty states | ✅ | ❌ | ✅ | ✅ |
| Error handling | ✅ | ❌ | ✅ | ❌ |

## Next Steps (Optional)

### For Azure Page
Azure page has the same issue - it's not fetching resource data, only cost data. To fix:

1. Update Azure page to fetch from `/api/azure/resources`
2. Add `resourcesData` state and `fetchData` logic
3. Create `azureServicesFromData` computed from real data
4. Implement expandable cards like AWS/GCP

**Note**: Azure subscription currently has 0 resources, so the page will show "No Azure Data Yet" empty state, which is correct.

### Cost Data (Optional)
GCP costs are currently $0 because:
- BigQuery billing export is not enabled
- This is optional - resources show regardless of cost data

To enable GCP cost data:
1. See `FIX_GCP_PERMISSIONS.md`
2. Enable BigQuery billing export
3. Wait 24-48 hours for data to populate

## Summary

✅ **Fixed 2 critical bugs**:
1. GCP resources API querying wrong provider
2. GCP page showing dummy data instead of real data

✅ **Added expandable resource cards**:
- Click any service card to expand
- Shows all individual resources with full details
- Matches AWS page functionality

✅ **Verified real data flow**:
```
Database (9 GCP resources)
   ↓
API: /api/gcp/resources
   ↓
React State: resourcesData
   ↓
useMemo: gcpServicesFromData
   ↓
UI: Service cards with expandable details
```

**Your GCP page now displays real data from your database with expandable cards showing all resource details!** 🎉

---

**Files Changed**:
1. `app/api/gcp/resources/route.ts` - Fixed provider filter
2. `app/clouds/gcp/page.tsx` - Complete rewrite with real data
3. `app/clouds/gcp/page_old.tsx` - Backup of old version

**Total Resources in Database**: 50 (9 GCP + 41 AWS + 0 Azure)

**Last Updated**: November 5, 2025
