"""The /api/v1/waste-classifications proxy, with a fake model service."""

import functools
import io
import json

import pytest
from flask import Flask, jsonify, request

from waste_classification_api import (
    ModelServiceConfig,
    TransportResponse,
    TransportUnavailable,
    create_waste_classification_blueprint,
    encode_multipart,
)

JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 100
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 100
CFG = ModelServiceConfig("http://127.0.0.1:8601", "svc-key", 5.0)
SERVICE_OK = {"status": "PREDICTED", "detections": [{"sourceClass": "Wood", "confidence": 0.9}],
              "modelVersion": "circularnet-v1-onnx@x"}


def fake_jwt(view):
    """Stand-in for the backend's JWT decorator."""
    @functools.wraps(view)
    def wrapper(*a, **k):
        if request.headers.get("Authorization") != "Bearer good":
            return jsonify(error={"code": "UNAUTHORIZED", "message": "login required"}), 401
        return view(*a, **k)
    return wrapper


class FakeTransport:
    def __init__(self, response=None, exc=None):
        self.response = response or TransportResponse(200, json.dumps(SERVICE_OK).encode())
        self.exc = exc
        self.calls = []

    def __call__(self, url, body, headers, timeout):
        self.calls.append((url, body, headers, timeout))
        if self.exc:
            raise self.exc
        return self.response


def client(transport=None, cfg=CFG):
    app = Flask(__name__)
    app.register_blueprint(create_waste_classification_blueprint(
        auth_required=fake_jwt, config=cfg, transport=transport or FakeTransport()), url_prefix="/api/v1")
    return app.test_client()


def post(c, data=JPEG, auth="Bearer good", **form):
    payload = {"image": (io.BytesIO(data), "x.jpg"), **form} if data is not None else dict(form)
    return c.post("/api/v1/waste-classifications", data=payload,
                  headers={"Authorization": auth} if auth else {}, content_type="multipart/form-data")


def test_requires_the_existing_jwt():
    assert post(client(), auth=None).status_code == 401
    assert post(client(), auth="Bearer bad").status_code == 401


def test_forwards_photo_with_server_side_key_and_returns_result():
    t = FakeTransport()
    r = post(client(t), client_entry_uuid="3b1c-9f", local_photo_id="p-1")
    assert r.status_code == 200 and r.json == SERVICE_OK
    url, body, headers, timeout = t.calls[0]
    assert url == "http://127.0.0.1:8601/v1/classify"
    assert headers["X-Model-Service-Key"] == "svc-key"
    assert timeout == 5.0
    assert JPEG in body and b'name="client_entry_uuid"' in body and b"3b1c-9f" in body


def test_operator_jwt_is_not_forwarded_to_the_model_service():
    t = FakeTransport()
    post(client(t))
    assert "Authorization" not in t.calls[0][2]


def test_hostile_correlation_ids_are_dropped():
    t = FakeTransport()
    post(client(t), client_entry_uuid='x"\r\nContent-Disposition: evil')
    assert b"evil" not in t.calls[0][1]


def test_png_accepted_with_png_type():
    t = FakeTransport()
    assert post(client(t), data=PNG).status_code == 200
    assert b"Content-Type: image/png" in t.calls[0][1]


@pytest.mark.parametrize("data,status,code", [
    (None, 400, "VALIDATION_ERROR"),
    (b"", 400, "VALIDATION_ERROR"),
    (b"GIF89a....", 415, "UNSUPPORTED_MEDIA_TYPE"),
    (b"\xff\xd8\xff" + b"\x00" * (10 * 1024 * 1024), 413, "PAYLOAD_TOO_LARGE"),
])
def test_input_validation(data, status, code):
    t = FakeTransport()
    r = post(client(t), data=data)
    assert r.status_code == status and r.json["error"]["code"] == code
    assert t.calls == []


def test_not_configured_is_503_without_a_call():
    t = FakeTransport()
    r = post(client(t, ModelServiceConfig(None, None)))
    assert r.status_code == 503 and r.json["error"]["code"] == "AI_UNAVAILABLE"
    assert t.calls == []


@pytest.mark.parametrize("transport", [
    FakeTransport(exc=TransportUnavailable("timeout")),
    FakeTransport(TransportResponse(500, b"boom")),
    FakeTransport(TransportResponse(401, b"")),          # misconfigured key: degrade, don't leak
    FakeTransport(TransportResponse(200, b"not json")),
    FakeTransport(TransportResponse(200, b'{"no": "detections"}')),
])
def test_service_failures_degrade_to_503(transport):
    r = post(client(transport))
    assert r.status_code == 503 and r.json["error"]["code"] == "AI_UNAVAILABLE"
    assert "boom" not in r.get_data(as_text=True)


def test_service_400_is_invalid_image():
    r = post(client(FakeTransport(TransportResponse(400, b"{}"))))
    assert r.status_code == 400 and r.json["error"]["code"] == "INVALID_IMAGE"


def test_status_route():
    c = client()
    assert c.get("/api/v1/waste-classifications/status", headers={"Authorization": "Bearer good"}).json == {"enabled": True}


def test_existing_error_model_can_be_injected():
    app = Flask(__name__)
    app.register_blueprint(create_waste_classification_blueprint(
        auth_required=fake_jwt, config=ModelServiceConfig(None, None),
        error_response=lambda code, msg, st: (jsonify(success=False, code=code), st)), url_prefix="/api/v1")
    r = post(app.test_client())
    assert r.json == {"success": False, "code": "AI_UNAVAILABLE"}


class TestConfig:
    def test_from_env(self):
        cfg = ModelServiceConfig.from_env({"WASTE_MODEL_SERVICE_URL": "https://ml.internal/",
                                           "WASTE_MODEL_SERVICE_KEY": "k", "WASTE_MODEL_SERVICE_TIMEOUT": "99"})
        assert (cfg.url, cfg.enabled, cfg.timeout) == ("https://ml.internal", True, 30.0)

    def test_disabled_without_url_or_key(self):
        assert not ModelServiceConfig.from_env({}).enabled
        assert not ModelServiceConfig.from_env({"WASTE_MODEL_SERVICE_URL": "http://127.0.0.1:1"}).enabled

    def test_plain_http_only_to_loopback_unless_allowed(self):
        with pytest.raises(ValueError):
            ModelServiceConfig.from_env({"WASTE_MODEL_SERVICE_URL": "http://10.0.0.5:8601"})
        assert ModelServiceConfig.from_env({"WASTE_MODEL_SERVICE_URL": "http://10.0.0.5:8601",
                                            "WASTE_MODEL_SERVICE_ALLOW_HTTP": "1"}).url

    def test_rejects_non_http(self):
        with pytest.raises(ValueError):
            ModelServiceConfig.from_env({"WASTE_MODEL_SERVICE_URL": "file:///etc/passwd"})


def test_multipart_round_trips_through_werkzeug():
    from werkzeug.formparser import parse_form_data
    from werkzeug.test import EnvironBuilder
    body, ctype = encode_multipart({"a": "1"}, "image", "w.jpg", JPEG, "image/jpeg")
    env = EnvironBuilder(method="POST", data=body, content_type=ctype).get_environ()
    _, form, files = parse_form_data(env)
    assert form["a"] == "1" and files["image"].read() == JPEG
