-- Additive, backward-compatible: a NEW table only. waste_entry, waste_category,
-- entry_photo, collection_batch, entry_correction, sync_receipt and sync_sequence
-- are not altered. No row of the 34 waste_category records is touched.
--
-- One row per waste entry that carried an `ai_classification` audit on sync.
-- The entry's official category stays waste_entry.category_id (operator-confirmed).
-- RDF_REJECTED is a classification STATUS and can never appear as a category code.
--
-- Requires MySQL 8.0.16+ for CHECK constraints to be enforced (older versions parse
-- and ignore them; ai_audit.py enforces the same rules in the application).

CREATE TABLE IF NOT EXISTS ai_classification_audit (
  id                       BIGINT UNSIGNED  NOT NULL AUTO_INCREMENT,
  client_entry_uuid        VARCHAR(64)      NOT NULL,
  waste_entry_id           BIGINT UNSIGNED  NULL      COMMENT 'waste_entry primary key at sync time',
  classification_status    VARCHAR(20)      NOT NULL,
  source_class             VARCHAR(64)      NULL      COMMENT 'CircularNet label behind the suggestion',
  source_class_index       SMALLINT UNSIGNED NULL,
  suggested_category_code  VARCHAR(40)      NULL      COMMENT 'one of the 20 AI-supported codes, or NULL',
  ai_confidence            DECIMAL(5,4)     NULL,
  mapping_status           VARCHAR(10)      NULL,
  rejection_reason         VARCHAR(40)      NULL,
  unavailable_reason       VARCHAR(40)      NULL,
  model_version            VARCHAR(64)      NULL,
  mapping_version          VARCHAR(64)      NOT NULL,
  confirmed_category_code  VARCHAR(40)      NOT NULL  COMMENT 'equals the entry category the operator committed',
  operator_decision        VARCHAR(24)      NOT NULL,
  operator_overrode        TINYINT(1)       NOT NULL DEFAULT 0,
  detection_count          SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  detections_json          JSON             NULL,
  processing_time_ms       INT UNSIGNED     NULL,
  classified_at            DATETIME         NULL      COMMENT 'Asia/Kolkata',
  decided_at               DATETIME         NOT NULL  COMMENT 'Asia/Kolkata',
  created_at               DATETIME         NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_ai_audit_entry (client_entry_uuid),
  KEY idx_ai_audit_status (classification_status, created_at),
  KEY idx_ai_audit_suggested (suggested_category_code, operator_overrode),
  CONSTRAINT chk_ai_status CHECK (classification_status IN
    ('PREDICTED','RDF_REJECTED','LOW_CONFIDENCE','UNAVAILABLE','ERROR')),
  CONSTRAINT chk_ai_not_a_category CHECK (
    (suggested_category_code IS NULL OR suggested_category_code <> 'RDF_REJECTED')
    AND confirmed_category_code <> 'RDF_REJECTED'),
  CONSTRAINT chk_ai_suggestion_only_when_predicted CHECK (
    (classification_status = 'PREDICTED') = (suggested_category_code IS NOT NULL)),
  CONSTRAINT chk_ai_decision CHECK (operator_decision IN
    ('ACCEPTED_SUGGESTION','OVERRODE_SUGGESTION','MANUAL_NO_SUGGESTION')),
  CONSTRAINT chk_ai_confidence CHECK (ai_confidence IS NULL OR (ai_confidence >= 0 AND ai_confidence <= 1))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
