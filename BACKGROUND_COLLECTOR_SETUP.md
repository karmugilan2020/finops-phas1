# Background Data Collector - Real-Time Multi-Tenant Sync

## Overview
The system now has **automatic, real-time data collection** that runs continuously in the background for all tenants.

## Features

### 1. **Automatic Collection**
- Runs every **5 minutes** by default
- Collects data from ALL active cloud credentials
- No manual triggering required
- Multi-tenant isolated

### 2. **Dynamic & Real-Time**
- Automatically discovers new tenants and credentials
- Updates existing resources
- Marks stale resources as deleted
- Runs independently per tenant

### 3. **Resource Types Collected**
- ✅ EC2 Instances
- ✅ EBS Volumes
- ✅ EBS Snapshots
- ✅ S3 Buckets
- ✅ RDS Instances
- ✅ VPCs
- ✅ Security Groups
- ✅ Elastic IPs

### 4. **Incremental Sync**
- Uses `upsert` to update existing resources
- Doesn't delete data on each run
- Tracks `lastSeen` timestamps
- Maintains historical data

## Architecture

```
┌─────────────────────────────────────────────────┐
│          Background Collector Service           │
│                                                 │
│  ┌──────────────────────────────────────────┐  │
│  │   Every 5 minutes (configurable)         │  │
│  └──────────────────────────────────────────┘  │
│                      │                          │
│                      ▼                          │
│  ┌──────────────────────────────────────────┐  │
│  │  Get All Active Credentials              │  │
│  │  (Multi-tenant query)                    │  │
│  └──────────────────────────────────────────┘  │
│                      │                          │
│                      ▼                          │
│  ┌──────────────────────────────────────────┐  │
│  │  For Each Tenant's Credential:           │  │
│  │                                          │  │
│  │  1. Decrypt AWS credentials              │  │
│  │  2. Scan all configured regions          │  │
│  │  3. Collect all resource types           │  │
│  │  4. Upsert to database (tenant-isolated) │  │
│  │  5. Update lastSeen timestamps           │  │
│  └──────────────────────────────────────────┘  │
│                      │                          │
│                      ▼                          │
│  ┌──────────────────────────────────────────┐  │
│  │  Collection Complete                     │  │
│  │  Wait for next cycle                     │  │
│  └──────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

## API Endpoints

### Get Collector Status
```bash
GET /api/collector/status
```

Response:
```json
{
  "status": "ok",
  "collector": {
    "isRunning": false,
    "intervalMs": 300000,
    "intervalSeconds": 300,
    "active": true
  },
  "message": "Auto-collecting every 300 seconds"
}
```

### Control the Collector

**Start:**
```bash
POST /api/collector/status
Content-Type: application/json

{
  "action": "start"
}
```

**Stop:**
```bash
POST /api/collector/status
Content-Type: application/json

{
  "action": "stop"
}
```

**Change Interval:**
```bash
POST /api/collector/status
Content-Type: application/json

{
  "action": "setInterval",
  "intervalSeconds": 600
}
```

## Configuration

### Environment Variables

Add to `.env.local`:

```env
# Auto-start background collector
AUTO_START_COLLECTOR=true

# Collection interval in seconds (default: 300 = 5 minutes)
COLLECTION_INTERVAL_SECONDS=300
```

### Programmatic Configuration

```typescript
import { backgroundCollector } from '@/lib/background-collector';

// Start collector
backgroundCollector.start();

// Stop collector
backgroundCollector.stop();

// Set interval (in milliseconds)
backgroundCollector.setInterval(10 * 60 * 1000); // 10 minutes

// Get status
const status = backgroundCollector.getStatus();
```

## How It Works

### 1. Server Startup
- Next.js calls `instrumentation.ts` on server start
- This initializes and starts the background collector
- Collector begins running immediately

### 2. Collection Cycle
Every 5 minutes:
1. Query database for all active credentials
2. For each credential:
   - Fetch tenant's AWS resources
   - Update database with latest state
   - Track collection metrics
3. Log summary of successful/failed collections

### 3. Multi-Tenant Isolation
- Each tenant's data is isolated by `tenantId`
- Credentials are decrypted per-tenant
- Database queries are tenant-scoped
- No data leakage between tenants

### 4. Error Handling
- Individual credential failures don't stop other collections
- Errors are logged but don't crash the service
- Failed collections are retried in next cycle
- Collection status tracked per credential

## Monitoring

### Logs
The collector logs to console:

```
🚀 Starting background data collector...
   Interval: 300 seconds
✅ Background collector started

🔄 Starting scheduled data collection...
   Found 3 active credential(s)
   📥 Collecting for: Yozy-FINOPS (aws)
   ✅ Yozy-FINOPS: 15 resources
   📥 Collecting for: Production AWS (aws)
   ✅ Production AWS: 234 resources

   📊 Collection Summary:
      ✅ Successful: 2
      ❌ Failed: 0
      Total: 2
✅ Scheduled collection completed
```

### Database Tracking
Collection jobs are tracked in `mcp_collection_jobs`:
- `startTime` - When collection started
- `completedAt` - When collection finished
- `resourcesFound` - Total resources collected
- `errorsCount` - Number of errors
- `status` - 'pending', 'running', 'completed', 'failed'

## Benefits

### For Users
- **Always up-to-date data** - No need to manually refresh
- **Real-time dashboards** - Resources appear automatically
- **Multi-region support** - All regions scanned continuously
- **Background operation** - No UI blocking or waiting

### For Developers
- **Simple architecture** - Single background service
- **Scalable** - Parallel collection per tenant
- **Maintainable** - Clean separation of concerns
- **Extensible** - Easy to add new resource types

## Next Steps

1. **Customize Interval**: Adjust `COLLECTION_INTERVAL_SECONDS` based on your needs
2. **Add Alerts**: Set up notifications for failed collections
3. **Monitor Performance**: Track collection duration and optimize slow queries
4. **Add More Resources**: Extend collection to include Lambda, CloudFront, etc.

## Troubleshooting

### Collector not starting?
- Check `instrumentation.ts` is in root directory
- Verify `next.config.js` has `instrumentationHook: true`
- Restart Next.js dev server

### Collections failing?
- Check AWS credentials are valid
- Verify IAM permissions
- Review error logs in console
- Check `mcp_collection_jobs` table for details

### Data not updating?
- Verify collector is running: `GET /api/collector/status`
- Check last collection timestamp in `mcp_collection_jobs`
- Look for errors in server logs
- Ensure credentials are active in database

## Migration from Manual Collection

The old manual collection still works via the UI button, but now:
- Background collector runs automatically
- No need to manually trigger collection
- Data stays fresh without user intervention
- Manual trigger is only for immediate updates
