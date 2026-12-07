"""Validation and persistence of the optional ai_classification audit."""

import json
import os
from datetime import datetime
from pathlib import Path

import pytest

from ai_audit import (
    ADANI_CATEGORY_CODES,
    AI_SUPPORTED_CODES,
    COLUMNS,
    fetch_ai_classifications,
    insert_ai_classification,
    parse_ai_classification,
)

ROOT = Path(__file__).resolve().parents[1]
SHARED = ROOT.parent / "shared" / "adani_class_mapping.json"
MIGRATIONS = ROOT / "migrations"


def payload(**over):
    """Shape produced by mobile/src/services/sync/aiAuditPayload.ts."""
    base = {
        "classification_status": "PREDICTED", "source_class": "Plastics-PET_Bottle", "source_class_index": 27,
        "suggested_category_code": "PLA_PET", "ai_confidence": 0.91, "mapping_status": "FULL",
        "rejection_reason": None, "unavailable_reason": None, "model_version": "circularnet-v1-onnx@cd8256350a44",
        "mapping_version": "adani-cn50-2026.12.1", "confirmed_category_code": "PLA_PET",
        "operator_decision": "ACCEPTED_SUGGESTION", "detection_count": 1,
        "detections": [{"detection_id": "D1", "source_class": "Plastics-PET_Bottle", "source_class_index": 27,
                        "adani_category_code": "PLA_PET", "confidence": 0.91, "mapping_status": "FULL",
                        "detection_status": "SUGGESTED", "bbox": [0.1, 0.1, 0.2, 0.5]}],
        "processing_time_ms": 287, "classified_at": "2026-12-03T04:30:00.000Z",
        "decided_at": "2026-12-03T04:30:12.000Z",
    }
    base.update(over)
    return base


class TestParse:
    def test_absent_field_is_fine(self):
        assert parse_ai_classification(None, committed_category_code="PLA_PET") == (None, [])

    def test_accepted_suggestion(self):
        v, w = parse_ai_classification(payload(), committed_category_code="PLA_PET")
        assert w == []
        assert v["operator_decision"] == "ACCEPTED_SUGGESTION" and v["operator_overrode"] == 0
        assert v["classified_at"] == datetime(2026, 12, 3, 10, 0, 0)        # UTC -> IST
        assert json.loads(v["detections_json"])[0]["bbox"] == [0.1, 0.1, 0.2, 0.5]

    def test_override_is_recomputed_not_trusted(self):
        v, _ = parse_ai_classification(
            payload(confirmed_category_code="DRY_GLASS", operator_decision="ACCEPTED_SUGGESTION"),
            committed_category_code="DRY_GLASS")
        assert v["operator_decision"] == "OVERRODE_SUGGESTION" and v["operator_overrode"] == 1

    def test_rdf_rejected_with_manual_unsupported_category(self):
        v, w = parse_ai_classification(payload(
            classification_status="RDF_REJECTED", suggested_category_code=None, source_class=None,
            ai_confidence=None, mapping_status=None, rejection_reason="UNSUPPORTED_ADANI_CATEGORY",
            confirmed_category_code="WET_FOOD", operator_decision="MANUAL_NO_SUGGESTION",
            detections=[], detection_count=0), committed_category_code="WET_FOOD")
        assert w == [] and v["suggested_category_code"] is None
        assert v["confirmed_category_code"] == "WET_FOOD" and v["detections_json"] is None

    @pytest.mark.parametrize("over,committed,reason", [
        ({"confirmed_category_code": "PLA_PET"}, "DRY_GLASS", "does not match"),
        ({"suggested_category_code": "RDF_REJECTED"}, "PLA_PET", "suggested_category_code"),
        ({"suggested_category_code": "DRY_INERTS_RDF"}, "PLA_PET", "suggested_category_code"),
        ({"confirmed_category_code": "RDF_REJECTED"}, "RDF_REJECTED", "confirmed_category_code"),
        ({"classification_status": "RDF_REJECTED"}, "PLA_PET", "cannot carry a suggested"),
        ({"suggested_category_code": None}, "PLA_PET", "needs suggested"),
        ({"rejection_reason": "UNSUPPORTED_OBJECT_CLASS"}, "PLA_PET", "rejection_reason"),
        ({"ai_confidence": 1.5}, "PLA_PET", "ai_confidence"),
        ({"ai_confidence": True}, "PLA_PET", "ai_confidence"),
        ({"classification_status": "MAYBE"}, "PLA_PET", "classification_status"),
        ({"decided_at": "2026-12-03 10:00"}, "PLA_PET", "decided_at"),
        ({"decided_at": None}, "PLA_PET", "decided_at"),
        ({"model_version": "x" * 65}, "PLA_PET", "model_version"),
        ({"detections": [{"detection_id": "D1"}] * 51}, "PLA_PET", "detections"),
        ({"detections": [{"detection_id": "D1", "source_class": "W", "mapping_status": "FULL",
                          "detection_status": "SUGGESTED", "bbox": [0, 0, 2, 1]}]}, "PLA_PET", "bbox"),
    ])
    def test_invalid_audit_is_dropped_with_a_warning(self, over, committed, reason):
        v, w = parse_ai_classification(payload(**over), committed_category_code=committed)
        assert v is None and len(w) == 1 and reason in w[0]

    def test_non_object_is_dropped(self):
        v, w = parse_ai_classification("PLA_PET", committed_category_code="PLA_PET")
        assert v is None and w


def test_code_lists_match_the_shared_contract():
    spec = json.loads(SHARED.read_text("utf-8"))
    assert AI_SUPPORTED_CODES == set(spec["aiSupportedCodes"])
    assert ADANI_CATEGORY_CODES == {c["code"] for c in spec["categories"]}


class FakeCursor:
    def __init__(self):
        self.executed, self.rowcount = [], 1

    def execute(self, sql, params=()):
        self.executed.append((sql, params))


def test_insert_uses_parameters_and_is_idempotent_sql():
    v, _ = parse_ai_classification(payload(), committed_category_code="PLA_PET")
    cur = FakeCursor()
    insert_ai_classification(cur, client_entry_uuid="e-1", waste_entry_id=7, audit=v)
    sql, params = cur.executed[0]
    assert "ON DUPLICATE KEY UPDATE id = id" in sql
    assert len(params) == len(COLUMNS) and params[0] == "e-1" and params[1] == 7
    assert "PLA_PET" not in sql                       # values never interpolated


# --- real MySQL ----------------------------------------------------------------

MYSQL = os.environ.get("AI_AUDIT_TEST_MYSQL")          # e.g. 127.0.0.1:33061:root:testroot:adani_test


@pytest.fixture
def db():
    if not MYSQL:
        pytest.skip("set AI_AUDIT_TEST_MYSQL=host:port:user:password:database")
    pymysql = pytest.importorskip("pymysql")
    host, port, user, password, database = MYSQL.split(":")
    conn = pymysql.connect(host=host, port=int(port), user=user, password=password, database=database,
                           autocommit=False)
    with conn.cursor() as cur:
        cur.execute((MIGRATIONS / "2026_12_03_001_ai_classification_audit.down.sql").read_text())
        cur.execute((MIGRATIONS / "2026_12_03_001_ai_classification_audit.up.sql").read_text())
    conn.commit()
    yield conn
    conn.rollback()
    conn.close()


class TestMySQL:
    def test_migration_is_rerunnable(self, db):
        with db.cursor() as cur:
            cur.execute((MIGRATIONS / "2026_12_03_001_ai_classification_audit.up.sql").read_text())
            cur.execute("SHOW TABLES LIKE 'ai_classification_audit'")
            assert cur.fetchone()

    def test_insert_fetch_and_idempotent_retry(self, db):
        v, _ = parse_ai_classification(payload(), committed_category_code="PLA_PET")
        with db.cursor() as cur:
            assert insert_ai_classification(cur, client_entry_uuid="e-1", waste_entry_id=7, audit=v) == 1
            changed = dict(v, ai_confidence=0.1)
            insert_ai_classification(cur, client_entry_uuid="e-1", waste_entry_id=7, audit=changed)
            cur.execute("SELECT COUNT(*) FROM ai_classification_audit")
            assert cur.fetchone()[0] == 1
            rows = fetch_ai_classifications(cur, ["e-1", "missing"])
        assert list(rows) == ["e-1"]
        assert rows["e-1"]["ai_confidence"] == pytest.approx(0.91)       # first write kept
        assert rows["e-1"]["operator_overrode"] is False

    def test_timestamps_are_stored_in_ist(self, db):
        v, _ = parse_ai_classification(payload(), committed_category_code="PLA_PET")
        with db.cursor() as cur:
            insert_ai_classification(cur, client_entry_uuid="e-2", waste_entry_id=None, audit=v)
            cur.execute("SELECT classified_at FROM ai_classification_audit WHERE client_entry_uuid='e-2'")
            assert cur.fetchone()[0] == datetime(2026, 12, 3, 10, 0, 0)

    def test_json_column_round_trips(self, db):
        v, _ = parse_ai_classification(payload(), committed_category_code="PLA_PET")
        with db.cursor() as cur:
            insert_ai_classification(cur, client_entry_uuid="e-3", waste_entry_id=None, audit=v)
            cur.execute("SELECT JSON_EXTRACT(detections_json, '$[0].source_class') FROM ai_classification_audit")
            assert json.loads(cur.fetchone()[0]) == "Plastics-PET_Bottle"

    @pytest.mark.parametrize("sql", [
        # RDF_REJECTED can never be stored as a category
        "INSERT INTO ai_classification_audit (client_entry_uuid, classification_status, mapping_version, "
        "confirmed_category_code, operator_decision, decided_at) VALUES "
        "('x','UNAVAILABLE','v','RDF_REJECTED','MANUAL_NO_SUGGESTION',NOW())",
        # a rejected classification cannot carry a suggestion
        "INSERT INTO ai_classification_audit (client_entry_uuid, classification_status, suggested_category_code, "
        "mapping_version, confirmed_category_code, operator_decision, decided_at) VALUES "
        "('x','RDF_REJECTED','DRY_INERTS_RDF','v','WET_FOOD','MANUAL_NO_SUGGESTION',NOW())",
        # unknown status
        "INSERT INTO ai_classification_audit (client_entry_uuid, classification_status, mapping_version, "
        "confirmed_category_code, operator_decision, decided_at) VALUES ('x','MAYBE','v','WET_FOOD',"
        "'MANUAL_NO_SUGGESTION',NOW())",
    ])
    def test_database_constraints_enforce_the_rules(self, db, sql):
        import pymysql
        with db.cursor() as cur, pytest.raises(pymysql.err.OperationalError, match="3819"):
            cur.execute(sql)

    def test_down_migration_removes_only_the_audit_table(self, db):
        with db.cursor() as cur:
            cur.execute("CREATE TABLE IF NOT EXISTS waste_entry_standin (id INT PRIMARY KEY)")
            cur.execute((MIGRATIONS / "2026_12_03_001_ai_classification_audit.down.sql").read_text())
            cur.execute("SHOW TABLES")
            tables = {r[0] for r in cur.fetchall()}
            cur.execute("DROP TABLE waste_entry_standin")
        assert "ai_classification_audit" not in tables and "waste_entry_standin" in tables
