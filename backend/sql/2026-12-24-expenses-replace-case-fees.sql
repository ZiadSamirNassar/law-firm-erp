-- Replaces case_fees with the polymorphic expenses table. MySQL 8.0.16+.
-- BACK UP FIRST:
--   mysqldump -h <host> -u <user> -p --single-transaction <db> case_fees attachments > before-expenses.sql
-- Safe to re-run. Nothing is dropped: case_fees is renamed to case_fees_backup.
-- Run while no one is writing to case_fees / attachments.
-- Do NOT re-run 2026-12-23-litigation-tables.sql afterwards: it would recreate an empty case_fees.

-- PRE-CHECK (read the results before going on)
SELECT VERSION();
SHOW COLUMNS FROM attachments LIKE 'attachable_type';  -- expected: CASE, FEE, POA, CLIENT
SELECT COUNT(*) AS fee_attachments FROM attachments WHERE attachable_type = 'FEE';

-- 1) expenses
CREATE TABLE IF NOT EXISTS expenses (
  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  entity_type ENUM('CASE','COMPANY') NOT NULL,
  entity_id INT NULL,
  amount DECIMAL(12,2) NOT NULL,
  expense_date DATE NOT NULL,
  category VARCHAR(255) NULL,
  description TEXT NULL,
  created_by INT NULL,
  updated_by INT NULL,
  deleted_by INT NULL,
  deleted_at DATETIME NULL,
  created_at DATETIME NOT NULL,
  updated_at DATETIME NOT NULL,
  KEY idx_expenses_entity (entity_type, entity_id),
  KEY idx_expenses_expense_date (expense_date),
  KEY idx_expenses_deleted_at (deleted_at),
  CONSTRAINT fk_expenses_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_expenses_updated_by FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_expenses_deleted_by FOREIGN KEY (deleted_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT expenses_amount_check CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2) attachments: append EXPENSE. FEE stays as a deprecated value (backward compatibility).
ALTER TABLE attachments
  MODIFY COLUMN attachable_type ENUM('CASE','FEE','POA','CLIENT','EXPENSE') NOT NULL;

-- 3) Copy case_fees rows (same ids) and repoint their attachments.
--    Runs only if case_fees exists and expenses is still empty.
SET @has_fees := (SELECT COUNT(*) FROM information_schema.tables
                  WHERE table_schema = DATABASE() AND table_name = 'case_fees');
SET @copy := (@has_fees = 1 AND (SELECT COUNT(*) FROM expenses) = 0);

START TRANSACTION;

SET @sql := IF(@copy,
  'INSERT INTO expenses (id, entity_type, entity_id, amount, expense_date, description,
                         created_by, updated_by, deleted_by, deleted_at, created_at, updated_at)
   SELECT id, ''CASE'', case_id, fees_amount, fees_date, fees_description,
          created_by, updated_by, deleted_by, deleted_at, created_at, updated_at
   FROM case_fees',
  'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF(@copy,
  'UPDATE attachments SET attachable_type = ''EXPENSE''
   WHERE attachable_type = ''FEE'' AND attachable_id IN (SELECT id FROM case_fees)',
  'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

COMMIT;

-- 4) Keep the old table as a backup (skipped if already done).
SET @rename := (@has_fees = 1 AND (SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema = DATABASE() AND table_name = 'case_fees_backup') = 0);
-- Rename only when every old row is present in expenses.
SET @sql := IF(@rename,
  'SELECT COUNT(*) INTO @missing FROM case_fees f LEFT JOIN expenses e
     ON e.id = f.id AND e.entity_type = ''CASE'' AND e.entity_id = f.case_id AND e.amount = f.fees_amount
   WHERE e.id IS NULL',
  'SET @missing := 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

SET @sql := IF(@rename AND @missing = 0, 'RENAME TABLE case_fees TO case_fees_backup', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- POST-CHECK
SELECT @missing AS rows_not_copied;  -- must be 0 (otherwise case_fees was left in place)
SELECT COUNT(*) AS expenses_rows FROM expenses;
SELECT COUNT(*) AS fee_attachments_left FROM attachments WHERE attachable_type = 'FEE';  -- expected 0
SHOW TABLES LIKE 'case_fees%';

-- 5) LATER, only after verifying production and keeping the dump, run by hand:
-- DROP TABLE case_fees_backup;
