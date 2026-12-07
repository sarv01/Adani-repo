-- Rollback: removes only the audit table. Waste entries and categories are unaffected.
DROP TABLE IF EXISTS ai_classification_audit;
