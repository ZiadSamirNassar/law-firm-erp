-- Permanently drops the old case_fees data. Run AFTER 2026-12-24-expenses-replace-case-fees.sql.
-- IRREVERSIBLE: the rollback script stops working after this. BACK UP FIRST:
--   mysqldump -h <host> -u <user> -p --single-transaction <db> case_fees_backup > case_fees_backup.sql
-- Safe to re-run.

-- 1) case_fees_backup: dropped only if every row of it exists in expenses.
SET @backup := (SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema = DATABASE() AND table_name = 'case_fees_backup');
SET @sql := IF(@backup = 1,
  'SELECT COUNT(*) INTO @missing FROM case_fees_backup f LEFT JOIN expenses e
     ON e.id = f.id AND e.entity_type = ''CASE'' AND e.entity_id = f.case_id
   WHERE e.id IS NULL',
  'SET @missing := 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
SET @sql := IF(@backup = 1 AND @missing = 0, 'DROP TABLE case_fees_backup', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- 2) A leftover case_fees table is dropped only if it is empty.
SET @old := (SELECT COUNT(*) FROM information_schema.tables
             WHERE table_schema = DATABASE() AND table_name = 'case_fees');
SET @sql := IF(@old = 1, 'SELECT COUNT(*) INTO @old_rows FROM case_fees', 'SET @old_rows := 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;
SET @sql := IF(@old = 1 AND @old_rows = 0, 'DROP TABLE case_fees', 'DO 0');
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

-- RESULT: both counts must be 0 and no case_fees table should be listed.
SELECT @missing AS backup_rows_not_in_expenses, @old_rows AS rows_left_in_case_fees;
SHOW TABLES LIKE 'case_fees%';
