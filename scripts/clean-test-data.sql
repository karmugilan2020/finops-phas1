-- Clean up old test data that has incorrect tenant IDs
-- This script removes EC2 and EBS resources that belong to tenant '00000...'
-- which are conflicting with your real tenant data

-- Delete old EC2 instances with wrong tenant
DELETE FROM cloud_resources
WHERE resource_type = 'ec2_instance'
AND tenant_id LIKE '00000%';

-- Delete old EBS volumes with wrong tenant
DELETE FROM cloud_resources
WHERE resource_type = 'ebs_volume'
AND tenant_id LIKE '00000%';

-- Show remaining resources grouped by type and tenant
SELECT
  tenant_id,
  provider,
  resource_type,
  COUNT(*) as count
FROM cloud_resources
GROUP BY tenant_id, provider, resource_type
ORDER BY tenant_id, resource_type;
