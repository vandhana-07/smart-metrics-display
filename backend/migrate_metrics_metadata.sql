-- Run this once for an existing smart_metrics database.
-- Existing rows receive the migration time as created_at because their
-- original insert time was not previously recorded.

USE smart_metrics;

ALTER TABLE metrics
    ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN is_active ENUM('Y', 'N') NOT NULL DEFAULT 'Y';
