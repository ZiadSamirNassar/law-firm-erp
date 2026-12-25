-- Rollback of 2026-12-24-expenses-replace-case-fees.sql. Works only while case_fees_backup exists.
-- CAUTION: expenses created or edited AFTER the migration are not written back to case_fees.
-- Dump expenses and attachments first.

-- Must succeed before anything else changes (fails if case_fees already exists).
RENAME TABLE case_fees_backup TO case_fees;

UPDATE attachments SET attachable_type = 'FEE'
WHERE attachable_type = 'EXPENSE' AND attachable_id IN (SELECT id FROM case_fees);

-- These would be left without a parent in the old schema. Review them.
SELECT id, attachable_id FROM attachments WHERE attachable_type = 'EXPENSE';

-- The EXPENSE enum value is left in place (harmless).
-- Only after exporting the rows you need, run by hand:
-- DROP TABLE expenses;
