"""Backend proxy -> live CircularNet model service (real HTTP, real model).

Skipped unless E2E_MODEL_SERVICE_URL and E2E_MODEL_SERVICE_KEY point at a running
`./cn serve`. Writes the response to E2E_RESPONSE_OUT, if set, so the app's TypeScript
parser can be checked against the very same bytes.
"""
import functools
import io
import os
from pathlib import Path

import pytest
from flask import Flask

from waste_classification_api import ModelServiceConfig, create_waste_classification_blueprint

URL, KEY = os.environ.get("E2E_MODEL_SERVICE_URL"), os.environ.get("E2E_MODEL_SERVICE_KEY")
SAMPLE = Path(__file__).resolve().parents[2] / "circularnet" / "data" / "samples" / "conveyor_raw.png"
pytestmark = pytest.mark.skipif(not (URL and KEY), reason="no live model service configured")


def test_live_round_trip():
    app = Flask(__name__)
    allow = functools.partial(lambda view: view)
    app.register_blueprint(create_waste_classification_blueprint(
        auth_required=allow, config=ModelServiceConfig(URL, KEY, 20.0)), url_prefix="/api/v1")
    r = app.test_client().post("/api/v1/waste-classifications",
                               data={"image": (io.BytesIO(SAMPLE.read_bytes()), "w.png"),
                                     "client_entry_uuid": "e2e-entry", "local_photo_id": "e2e-photo"},
                               content_type="multipart/form-data")
    assert r.status_code == 200, r.get_data(as_text=True)
    body = r.json
    assert body["status"] == "PREDICTED"
    assert body["primary"]["adaniCategoryCode"] == "DRY_ALUMINIUM"
    assert body["request"] == {"clientEntryUuid": "e2e-entry", "localPhotoId": "e2e-photo"}
    if os.environ.get("E2E_RESPONSE_OUT"):
        Path(os.environ["E2E_RESPONSE_OUT"]).write_text(r.get_data(as_text=True))
