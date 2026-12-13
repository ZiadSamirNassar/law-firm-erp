ALTER TABLE attendances
  ADD COLUMN status ENUM('PRESENT','ABSENT') NOT NULL DEFAULT 'PRESENT' AFTER date,
  ADD COLUMN check_out_time TIME NULL AFTER check_in_time,
  MODIFY COLUMN check_in_time TIME NULL,
  MODIFY COLUMN latitude DECIMAL(10,8) NULL,
  MODIFY COLUMN longitude DECIMAL(11,8) NULL;

-- Optional safety net (MySQL 8.0.16+): the DB itself rejects inconsistent rows.
ALTER TABLE attendances
  ADD CONSTRAINT chk_attendances_status_fields CHECK (
    (status = 'PRESENT' AND check_in_time IS NOT NULL AND latitude IS NOT NULL AND longitude IS NOT NULL)
    OR
    (status = 'ABSENT' AND check_in_time IS NULL AND check_out_time IS NULL AND latitude IS NULL AND longitude IS NULL)
  );