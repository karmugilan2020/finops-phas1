-- This script fixes the tenant IDs for EC2 and EBS resources
-- so they show up in your dashboard

-- First, let's see what we have
SELECT
  id,
  tenant_id,
  resource_type,
  resource_id,
  name,
  region
FROM cloud_resources
ORDER BY resource_type, tenant_id;

-- Get your actual tenant ID (should be the one used by S3 buckets)
SELECT DISTINCT tenant_id
FROM cloud_resources
WHERE resource_type = 's3_bucket'
LIMIT 1;

-- Now let's update EC2 and EBS to use your correct tenant ID
-- Replace 'YOUR_TENANT_ID' with the actual tenant ID from above query

-- UPDATE cloud_resources
-- SET tenant_id = 'YOUR_TENANT_ID'
-- WHERE resource_type IN ('ec2_instance', 'ebs_volume')
-- AND tenant_id != 'YOUR_TENANT_ID';

-- Verify the update
SELECT
  tenant_id,
  resource_type,
  COUNT(*) as count
FROM cloud_resources
GROUP BY tenant_id, resource_type
ORDER BY tenant_id, resource_type;
