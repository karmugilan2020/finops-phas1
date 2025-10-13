-- Check the status of data collection jobs
SELECT
  id,
  provider,
  job_type,
  status,
  progress,
  resources_found,
  errors_count,
  started_at,
  completed_at,
  duration_seconds
FROM mcp_collection_jobs
ORDER BY started_at DESC
LIMIT 10;

-- Check what resources were collected
SELECT
  cr.tenant_id,
  cr.provider,
  cr.resource_type,
  COUNT(*) as count,
  MAX(cr.last_seen) as last_seen
FROM cloud_resources cr
GROUP BY cr.tenant_id, cr.provider, cr.resource_type
ORDER BY cr.tenant_id, cr.resource_type;
