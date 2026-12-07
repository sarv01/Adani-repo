"""Waste-classification proxy for the existing Adani Flask backend.

Adds one authenticated route that forwards a WASTE photo to the CircularNet model
service and returns its result. The app never holds the model-service URL or key.

    POST /api/v1/waste-classifications      (JWT, multipart field ``image``)
    GET  /api/v1/waste-classifications/status

It performs NO persistence and does NOT touch waste_entry: a classification is
draft metadata until the operator commits a category through the existing
POST /api/v1/waste-entries (see ai_audit.py for the optional audit record).

Register in the existing app, after its own blueprints:

    from waste_classification_api import create_waste_classification_blueprint
    app.register_blueprint(
        create_waste_classification_blueprint(auth_required=<existing JWT decorator>),
        url_prefix="/api/v1",
    )

The existing PrefixMiddleware keeps adding /aiml/adanibackend in front, exactly as
for every other route.

Environment
-----------
WASTE_MODEL_SERVICE_URL       e.g. http://127.0.0.1:8601   (unset = feature off -> 503)
WASTE_MODEL_SERVICE_KEY       shared secret; same value as the service's CN_SERVICE_API_KEY
WASTE_MODEL_SERVICE_TIMEOUT   seconds, default 6 (the app gives up at 8)
WASTE_MODEL_SERVICE_ALLOW_HTTP=1  allow plain http to a non-loopback host (private network only)
"""

from __future__ import annotations

import ipaddress
import json
import logging
import os
import secrets
import socket
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from typing import Callable

from flask import Blueprint, jsonify, request

log = logging.getLogger(__name__)

MAX_IMAGE_BYTES = 10 * 1024 * 1024
_JPEG = b"\xff\xd8\xff"
_PNG = b"\x89PNG\r\n\x1a\n"


@dataclass(frozen=True)
class ModelServiceConfig:
    url: str | None
    key: str | None
    timeout: float = 6.0

    @property
    def enabled(self) -> bool:
        return bool(self.url and self.key)

    @classmethod
    def from_env(cls, env: dict | None = None) -> "ModelServiceConfig":
        env = os.environ if env is None else env
        url = (env.get("WASTE_MODEL_SERVICE_URL") or "").strip().rstrip("/") or None
        key = env.get("WASTE_MODEL_SERVICE_KEY") or None
        try:
            timeout = float(env.get("WASTE_MODEL_SERVICE_TIMEOUT") or 6.0)
        except ValueError:
            timeout = 6.0
        if url:
            _check_url(url, allow_http=env.get("WASTE_MODEL_SERVICE_ALLOW_HTTP") == "1")
        return cls(url, key, max(1.0, min(timeout, 30.0)))


def _check_url(url: str, *, allow_http: bool) -> None:
    parsed = urllib.parse.urlparse(url)
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("WASTE_MODEL_SERVICE_URL must be an http(s) URL")
    if parsed.scheme == "http" and not allow_http:
        host = parsed.hostname
        try:
            loopback = ipaddress.ip_address(host).is_loopback
        except ValueError:
            loopback = host == "localhost"
        if not loopback:
            raise ValueError("plain http is allowed only to a loopback host "
                             "(set WASTE_MODEL_SERVICE_ALLOW_HTTP=1 for a private network)")


# --- transport ----------------------------------------------------------------

@dataclass(frozen=True)
class TransportResponse:
    status: int
    body: bytes


class TransportUnavailable(Exception):
    """The model service could not be reached or did not answer in time."""


Transport = Callable[[str, bytes, dict, float], TransportResponse]


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):   # the key must never follow a redirect
        return None


def urllib_transport(url: str, body: bytes, headers: dict, timeout: float) -> TransportResponse:
    req = urllib.request.Request(url, data=body, headers=headers, method="POST")
    opener = urllib.request.build_opener(_NoRedirect)
    try:
        with opener.open(req, timeout=timeout) as resp:
            return TransportResponse(resp.status, resp.read(2 * 1024 * 1024))
    except urllib.error.HTTPError as exc:
        return TransportResponse(exc.code, exc.read(64 * 1024) if exc.fp else b"")
    except (urllib.error.URLError, socket.timeout, TimeoutError, ConnectionError) as exc:
        raise TransportUnavailable(type(exc).__name__) from None


def encode_multipart(fields: dict[str, str], file_field: str, filename: str,
                     content: bytes, content_type: str) -> tuple[bytes, str]:
    boundary = "----adani" + secrets.token_hex(12)
    parts: list[bytes] = []
    for name, value in fields.items():
        parts.append(
            f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
    parts.append(
        (f'--{boundary}\r\nContent-Disposition: form-data; name="{file_field}"; '
         f'filename="{filename}"\r\nContent-Type: {content_type}\r\n\r\n').encode()
        + content + b"\r\n")
    parts.append(f"--{boundary}--\r\n".encode())
    return b"".join(parts), f"multipart/form-data; boundary={boundary}"


# --- blueprint ----------------------------------------------------------------

def _default_error(code: str, message: str, status: int):
    return jsonify(error={"code": code, "message": message}), status


def _safe_field(value: str | None, limit: int = 64) -> str:
    """Correlation ids are echoed only; keep them short and printable."""
    if not value:
        return ""
    value = value.strip()[:limit]
    return value if all(c.isalnum() or c in "-_." for c in value) else ""


def create_waste_classification_blueprint(
    *,
    auth_required: Callable,
    config: ModelServiceConfig | None = None,
    transport: Transport = urllib_transport,
    error_response: Callable = _default_error,
    name: str = "waste_classification",
) -> Blueprint:
    """Build the blueprint.

    Args:
        auth_required: the backend's existing JWT decorator (operators only).
        config: defaults to ``ModelServiceConfig.from_env()``.
        transport: injectable for tests.
        error_response: the backend's own error builder ``(code, message, status)``,
            so errors keep the existing API error model.
    """
    cfg = config or ModelServiceConfig.from_env()
    bp = Blueprint(name, __name__)

    @bp.get("/waste-classifications/status")
    @auth_required
    def status():
        return jsonify(enabled=cfg.enabled)

    @bp.post("/waste-classifications")
    @auth_required
    def classify():
        if not cfg.enabled:
            return error_response("AI_UNAVAILABLE", "Waste classification is not configured.", 503)

        upload = request.files.get("image")
        if upload is None:
            return error_response("VALIDATION_ERROR", "multipart field 'image' is required", 400)
        content = upload.read(MAX_IMAGE_BYTES + 1)
        if not content:
            return error_response("VALIDATION_ERROR", "the image is empty", 400)
        if len(content) > MAX_IMAGE_BYTES:
            return error_response("PAYLOAD_TOO_LARGE", "the image exceeds 10 MB", 413)
        if content.startswith(_JPEG):
            ctype, ext = "image/jpeg", "jpg"
        elif content.startswith(_PNG):
            ctype, ext = "image/png", "png"
        else:
            return error_response("UNSUPPORTED_MEDIA_TYPE", "only JPEG or PNG photos are accepted", 415)

        fields = {k: v for k, v in {
            "client_entry_uuid": _safe_field(request.form.get("client_entry_uuid")),
            "local_photo_id": _safe_field(request.form.get("local_photo_id")),
        }.items() if v}
        body, content_type = encode_multipart(fields, "image", f"waste.{ext}", content, ctype)
        headers = {"Content-Type": content_type, "Accept": "application/json",
                   "X-Model-Service-Key": cfg.key}

        try:
            resp = transport(f"{cfg.url}/v1/classify", body, headers, cfg.timeout)
        except TransportUnavailable as exc:
            log.warning("model service unavailable: %s", exc)
            return error_response("AI_UNAVAILABLE", "The classification service is unavailable.", 503)

        if resp.status == 400:
            return error_response("INVALID_IMAGE", "The photo could not be read as an image.", 400)
        if resp.status in (401, 403):
            # Misconfigured key: an operator problem, not the operator's. Degrade gracefully.
            log.error("model service rejected the backend's key (HTTP %s)", resp.status)
            return error_response("AI_UNAVAILABLE", "The classification service is unavailable.", 503)
        if resp.status != 200:
            log.warning("model service returned HTTP %s", resp.status)
            return error_response("AI_UNAVAILABLE", "The classification service is unavailable.", 503)
        try:
            payload = json.loads(resp.body.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            log.error("model service returned a non-JSON body")
            return error_response("AI_UNAVAILABLE", "The classification service is unavailable.", 503)
        if not isinstance(payload, dict) or not isinstance(payload.get("detections"), list):
            log.error("model service returned an unexpected body")
            return error_response("AI_UNAVAILABLE", "The classification service is unavailable.", 503)
        return jsonify(payload), 200

    return bp
