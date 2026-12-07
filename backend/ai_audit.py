"""Optional AI-classification audit for synced waste entries.

The app may attach ``ai_classification`` to an entry in the existing
POST /api/v1/waste-entries payload (mobile/src/services/sync/aiAuditPayload.ts).
This module validates it and stores it in ``ai_classification_audit``
(migrations/2026_12_03_001_ai_classification_audit.up.sql).

Rules that keep it backward compatible and safe:

* The field is optional. Older apps never send it; nothing changes for them.
* It NEVER decides the entry's category. ``waste_entry.category_id`` still comes
  from the entry's own category exactly as today. The audit's
  ``confirmed_category_code`` must equal that category, or the audit is dropped.
* An invalid audit NEVER fails the entry: it is dropped with a warning, and the
  entry is accepted or rejected on its own merits as before.
* ``operator_overrode`` is recomputed here; the client's claim is not trusted.
* ``RDF_REJECTED`` is a status. It is never stored as a category code, and a
  rejected classification never has a suggested category.
* Idempotent per ``client_entry_uuid``: a retried sync does not duplicate or
  rewrite the first record.

Hook into the existing waste-entry handler, inside its per-entry transaction,
after the entry row is written (``category_code`` is the entry's own code):

    from ai_audit import parse_ai_classification, insert_ai_classification
    audit, warnings = parse_ai_classification(item.get("ai_classification"),
                                              committed_category_code=category_code)
    if audit:
        insert_ai_classification(cursor, client_entry_uuid=item["client_entry_uuid"],
                                 waste_entry_id=new_entry_id, audit=audit)
    # optionally surface `warnings` in that entry's 207 result
"""

from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone

IST = timezone(timedelta(hours=5, minutes=30), "Asia/Kolkata")

ADANI_CATEGORY_CODES = frozenset({
    "DRY_PAPER", "DRY_CARDBOARD", "DRY_RAGS", "DRY_RUBBER", "DRY_WOOD", "DRY_CLOTHING",
    "DRY_METALS", "DRY_ALUMINIUM", "DRY_GLASS", "DRY_INERTS_RDF", "DRY_SWEEPINGS",
    "DRY_COVID_OTHER", "PLA_PET", "PLA_HDPE", "PLA_PVC", "PLA_LDPE", "PLA_PP", "PLA_PS",
    "PLA_OTHER", "PLA_SUP", "PLA_MLP", "WET_FOOD", "WET_HORTICULTURE", "WET_OTHER",
    "SAN_SANITARY", "SAN_OTHER", "SPC_PAINT_DRUMS", "SPC_CHEMICAL_CANS", "SPC_CFL",
    "SPC_MEDICINES", "SPC_THERMOMETERS", "SPC_BATTERIES", "SPC_SHARPS", "SPC_OTHER",
})
AI_SUPPORTED_CODES = frozenset({
    "DRY_PAPER", "DRY_CARDBOARD", "DRY_WOOD", "DRY_CLOTHING", "DRY_METALS", "DRY_ALUMINIUM",
    "PLA_PET", "PLA_HDPE", "PLA_LDPE", "PLA_PP", "PLA_PVC", "DRY_RAGS", "DRY_RUBBER",
    "DRY_GLASS", "PLA_PS", "PLA_OTHER", "PLA_SUP", "PLA_MLP", "SPC_CFL", "SPC_BATTERIES",
})
STATUSES = frozenset({"PREDICTED", "RDF_REJECTED", "LOW_CONFIDENCE", "UNAVAILABLE", "ERROR"})
MAPPING_STATUSES = frozenset({"FULL", "PARTIAL", "REJECTED"})
DETECTION_STATUSES = frozenset({"SUGGESTED", "LOW_CONFIDENCE", "REJECTED"})
REJECTION_REASONS = frozenset({"UNSUPPORTED_OBJECT_CLASS", "UNSUPPORTED_ADANI_CATEGORY"})
DECISIONS = frozenset({"ACCEPTED_SUGGESTION", "OVERRODE_SUGGESTION", "MANUAL_NO_SUGGESTION"})
MAX_DETECTIONS = 50

COLUMNS = (
    "client_entry_uuid", "waste_entry_id", "classification_status", "source_class",
    "source_class_index", "suggested_category_code", "ai_confidence", "mapping_status",
    "rejection_reason", "unavailable_reason", "model_version", "mapping_version",
    "confirmed_category_code", "operator_decision", "operator_overrode", "detection_count",
    "detections_json", "processing_time_ms", "classified_at", "decided_at",
)


class _Invalid(ValueError):
    pass


def _str(obj: dict, key: str, limit: int, *, required: bool = False, allowed=None) -> str | None:
    value = obj.get(key)
    if value is None:
        if required:
            raise _Invalid(f"{key} is required")
        return None
    if not isinstance(value, str) or not value or len(value) > limit:
        raise _Invalid(f"{key} must be a non-empty string of at most {limit} characters")
    if allowed is not None and value not in allowed:
        raise _Invalid(f"{key} has an unknown value")
    return value


def _num(obj: dict, key: str, lo: float, hi: float, *, integer: bool = False):
    value = obj.get(key)
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not lo <= value <= hi:
        raise _Invalid(f"{key} must be a number in [{lo}, {hi}]")
    if integer:
        if int(value) != value:
            raise _Invalid(f"{key} must be an integer")
        return int(value)
    return float(value)


def _ist(obj: dict, key: str, *, required: bool = False) -> datetime | None:
    """ISO-8601 with Z or an offset -> naive Asia/Kolkata DATETIME (the DB's timezone)."""
    value = obj.get(key)
    if value is None:
        if required:
            raise _Invalid(f"{key} is required")
        return None
    if not isinstance(value, str):
        raise _Invalid(f"{key} must be an ISO-8601 string")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        raise _Invalid(f"{key} must be an ISO-8601 string") from None
    if parsed.tzinfo is None:
        raise _Invalid(f"{key} must carry Z or a UTC offset")
    return parsed.astimezone(IST).replace(tzinfo=None, microsecond=0)


def _detections(raw) -> list[dict]:
    if raw is None:
        return []
    if not isinstance(raw, list) or len(raw) > MAX_DETECTIONS:
        raise _Invalid(f"detections must be a list of at most {MAX_DETECTIONS}")
    out = []
    for d in raw:
        if not isinstance(d, dict):
            raise _Invalid("each detection must be an object")
        code = _str(d, "adani_category_code", 40, allowed=AI_SUPPORTED_CODES)
        bbox = d.get("bbox")
        if bbox is not None:
            if (not isinstance(bbox, list) or len(bbox) != 4
                    or not all(isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 1
                               for v in bbox)):
                raise _Invalid("bbox must be [x, y, width, height] in [0, 1]")
            bbox = [round(float(v), 5) for v in bbox]
        out.append({
            "detection_id": _str(d, "detection_id", 16, required=True),
            "source_class": _str(d, "source_class", 64, required=True),
            "source_class_index": _num(d, "source_class_index", 0, 999, integer=True),
            "adani_category_code": code,
            "confidence": _num(d, "confidence", 0, 1),
            "mapping_status": _str(d, "mapping_status", 10, required=True, allowed=MAPPING_STATUSES),
            "detection_status": _str(d, "detection_status", 16, required=True, allowed=DETECTION_STATUSES),
            "bbox": bbox,
        })
    return out


def parse_ai_classification(obj, *, committed_category_code: str) -> tuple[dict | None, list[str]]:
    """Validate an entry's optional ``ai_classification``.

    Returns ``(audit_row_values, warnings)``. ``audit_row_values`` is None when the
    field is absent or invalid; the entry itself is unaffected either way.
    """
    if obj is None:
        return None, []
    try:
        if not isinstance(obj, dict):
            raise _Invalid("ai_classification must be an object")
        status = _str(obj, "classification_status", 20, required=True, allowed=STATUSES)
        suggested = _str(obj, "suggested_category_code", 40, allowed=AI_SUPPORTED_CODES)
        confirmed = _str(obj, "confirmed_category_code", 40, required=True, allowed=ADANI_CATEGORY_CODES)
        if confirmed != committed_category_code:
            raise _Invalid("confirmed_category_code does not match the entry's category")
        if status == "PREDICTED" and suggested is None:
            raise _Invalid("a PREDICTED classification needs suggested_category_code")
        if status != "PREDICTED" and suggested is not None:
            raise _Invalid(f"a {status} classification cannot carry a suggested category")
        rejection = _str(obj, "rejection_reason", 40, allowed=REJECTION_REASONS)
        if (status == "RDF_REJECTED") != (rejection is not None):
            raise _Invalid("rejection_reason is required for, and only for, RDF_REJECTED")
        _str(obj, "operator_decision", 24, required=True, allowed=DECISIONS)  # validated, then recomputed
        if suggested is None:
            decision = "MANUAL_NO_SUGGESTION"
        elif suggested == confirmed:
            decision = "ACCEPTED_SUGGESTION"
        else:
            decision = "OVERRODE_SUGGESTION"
        detections = _detections(obj.get("detections"))
        count = _num(obj, "detection_count", 0, 10_000, integer=True)
        values = {
            "classification_status": status,
            "source_class": _str(obj, "source_class", 64),
            "source_class_index": _num(obj, "source_class_index", 0, 999, integer=True),
            "suggested_category_code": suggested,
            "ai_confidence": _num(obj, "ai_confidence", 0, 1),
            "mapping_status": _str(obj, "mapping_status", 10, allowed={"FULL", "PARTIAL"}),
            "rejection_reason": rejection,
            "unavailable_reason": _str(obj, "unavailable_reason", 40),
            "model_version": _str(obj, "model_version", 64),
            "mapping_version": _str(obj, "mapping_version", 64, required=True),
            "confirmed_category_code": confirmed,
            "operator_decision": decision,
            "operator_overrode": 1 if decision == "OVERRODE_SUGGESTION" else 0,
            "detection_count": count if count is not None else len(detections),
            "detections_json": json.dumps(detections, separators=(",", ":")) if detections else None,
            "processing_time_ms": _num(obj, "processing_time_ms", 0, 600_000, integer=True),
            "classified_at": _ist(obj, "classified_at"),
            "decided_at": _ist(obj, "decided_at", required=True),
        }
    except _Invalid as exc:
        return None, [f"ai_classification ignored: {exc}"]
    return values, []


_INSERT = (
    f"INSERT INTO ai_classification_audit ({', '.join(COLUMNS)}) "
    f"VALUES ({', '.join(['%s'] * len(COLUMNS))}) "
    # First write wins: a retried sync must not duplicate or rewrite the record.
    "ON DUPLICATE KEY UPDATE id = id"
)


def insert_ai_classification(cursor, *, client_entry_uuid: str, waste_entry_id, audit: dict) -> int:
    """Store one audit row (PyMySQL cursor). Returns the cursor's rowcount (1 new, 0 duplicate)."""
    row = {"client_entry_uuid": client_entry_uuid, "waste_entry_id": waste_entry_id, **audit}
    cursor.execute(_INSERT, tuple(row[c] for c in COLUMNS))
    return cursor.rowcount


def fetch_ai_classifications(cursor, client_entry_uuids: list[str]) -> dict[str, dict]:
    """Audit rows for a page of entries, keyed by client_entry_uuid (for GET responses)."""
    if not client_entry_uuids:
        return {}
    placeholders = ", ".join(["%s"] * len(client_entry_uuids))
    cursor.execute(
        "SELECT client_entry_uuid, classification_status, suggested_category_code, ai_confidence, "
        "mapping_status, rejection_reason, model_version, mapping_version, confirmed_category_code, "
        "operator_decision, operator_overrode FROM ai_classification_audit "
        f"WHERE client_entry_uuid IN ({placeholders})",
        tuple(client_entry_uuids))
    columns = [d[0] for d in cursor.description]
    out = {}
    for row in cursor.fetchall():
        record = dict(row) if isinstance(row, dict) else dict(zip(columns, row))
        if record.get("ai_confidence") is not None:
            record["ai_confidence"] = float(record["ai_confidence"])
        record["operator_overrode"] = bool(record["operator_overrode"])
        out[record.pop("client_entry_uuid")] = record
    return out
