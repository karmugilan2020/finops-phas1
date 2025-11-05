-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- Convert cost_data table to hypertable for time-series optimization
-- This improves query performance for time-based queries
SELECT create_hypertable(
  'cost_data',
  'created_at',
  chunk_time_interval => INTERVAL '7 days',
  if_not_exists => TRUE
);

-- Create additional indexes for time-series queries
CREATE INDEX IF NOT EXISTS cost_data_date_idx ON cost_data (date DESC);
CREATE INDEX IF NOT EXISTS cost_data_tenant_date_idx ON cost_data (tenant_id, date DESC);
CREATE INDEX IF NOT EXISTS cost_data_provider_date_idx ON cost_data (provider, date DESC);

-- Add compression policy (compress data older than 30 days)
SELECT add_compression_policy('cost_data', INTERVAL '30 days', if_not_exists => TRUE);

-- Add retention policy (optional - keep data for 2 years)
-- SELECT add_retention_policy('cost_data', INTERVAL '2 years', if_not_exists => TRUE);
