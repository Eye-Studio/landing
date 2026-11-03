#!/usr/bin/env python3
"""Eye Studio backend: registration, sessions, maintenance plans, Sber hosted checkout."""

from __future__ import annotations

import calendar
import hashlib
import hmac
import json
import ipaddress
import logging
import os
import re
import secrets
import sqlite3
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta, timezone
from email.utils import formatdate
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Callable, Optional
from pathlib import Path
from urllib.parse import urlparse

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

APP_NAME = "eye-studio-backend"
API_PREFIX = "/api"
SESSION_COOKIE = "eye_session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 14  # 14 days
PASSWORD_ITERATIONS = 600_000
CSRF_HEADER = "X-Eye-Requested-With"
CSRF_HEADER_VALUE = "XMLHttpRequest"
MAX_BODY_BYTES = 64 * 1024
REQUEST_TIMEOUT_SECONDS = 25
SBER_HTTP_TIMEOUT = 20
RATE_LIMIT_WINDOW = 60
RATE_LIMIT_MAX = 60
AUTH_RATE_LIMIT_MAX = 20
PAYMENT_RATE_LIMIT_MAX = 15

PLANS: dict[str, dict[str, Any]] = json.loads(Path(__file__).with_name("plans.json").read_text())

CURRENCY_RUB = "643"  # ISO 4217 numeric
AMOUNT_KOPECKS_FACTOR = 100

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
PHONE_RE = re.compile(r"^[\d\s+\-()]{6,32}$")
NAME_RE = re.compile(r"^[\w\s.'\-]{1,120}$", re.UNICODE)

logger = logging.getLogger(APP_NAME)


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


def load_config() -> dict[str, Any]:
    app_origin = os.environ.get("APP_ORIGIN", "http://127.0.0.1:5173").rstrip("/")
    sber_url = (os.environ.get("SBER_API_URL") or "").strip().rstrip("/")
    sber_user = (os.environ.get("SBER_USER_NAME") or "").strip()
    sber_password = os.environ.get("SBER_PASSWORD") or ""
    payments_configured = bool(sber_url and sber_user and sber_password and _env_bool("SBER_PAYMENTS_ENABLED", False))
    bank_host = urlparse(sber_url).hostname or ""
    if payments_configured and (not sber_url.lower().startswith("https://") or not (bank_host.endswith(".sberbank.ru") or bank_host.endswith(".sber.ru"))):
        logger.error("SBER_API_URL must be https; payments disabled")
        payments_configured = False

    return {
        "host": os.environ.get("HOST", "0.0.0.0"),
        "port": int(os.environ.get("PORT", "8080")),
        "db_path": os.environ.get("EYE_DB_PATH", os.path.join(os.getcwd(), "eye.db")),
        "app_origin": app_origin,
        "cookie_secure": _env_bool("COOKIE_SECURE", app_origin.startswith("https://")),
        "sber_api_url": sber_url if payments_configured else "",
        "sber_user_name": sber_user if payments_configured else "",
        "sber_password": sber_password if payments_configured else "",
        "payments_enabled": payments_configured,
        "payment_mode": "sber_hosted" if payments_configured else "disabled",
        "trusted_proxy_networks": [ipaddress.ip_network(value.strip()) for value in os.environ.get("TRUSTED_PROXY_NETWORKS", "").split(",") if value.strip()],
    }


# ---------------------------------------------------------------------------
# Crypto / helpers
# ---------------------------------------------------------------------------

def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def isoformat(dt: Optional[datetime]) -> Optional[str]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def parse_iso(value: str) -> datetime:
    value = value.strip()
    if value.endswith("Z"):
        value = value[:-1] + "+00:00"
    return datetime.fromisoformat(value).astimezone(timezone.utc)


def hash_password(password: str, salt: Optional[bytes] = None) -> str:
    if salt is None:
        salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), salt, PASSWORD_ITERATIONS
    )
    return f"pbkdf2_sha256${PASSWORD_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algo, iters_s, salt_hex, digest_hex = encoded.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iters = int(iters_s)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(digest_hex)
    except (ValueError, TypeError):
        return False
    actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iters)
    return hmac.compare_digest(actual, expected)


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def add_one_calendar_month(start: datetime) -> datetime:
    """Extend by exactly one calendar month from start (UTC)."""
    if start.tzinfo is None:
        start = start.replace(tzinfo=timezone.utc)
    year = start.year
    month = start.month + 1
    if month > 12:
        month = 1
        year += 1
    last_day = calendar.monthrange(year, month)[1]
    day = min(start.day, last_day)
    return start.replace(year=year, month=month, day=day)


def plan_amount_kopecks(plan_id: str) -> int:
    return int(PLANS[plan_id]["price"]) * AMOUNT_KOPECKS_FACTOR


def public_user(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "company": row["company"],
        "phone": row["phone"],
        "createdAt": row["created_at"],
    }


# ---------------------------------------------------------------------------
# Database
# ---------------------------------------------------------------------------

SCHEMA = """
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    company TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL,
    status TEXT NOT NULL,
    current_period_end TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id TEXT NOT NULL,
    amount INTEGER NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    bank_order_id TEXT,
    payment_url TEXT,
    settled_at TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_bank_order_id
    ON orders(bank_order_id) WHERE bank_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_one_pending
    ON orders(user_id) WHERE status IN ('registering', 'pending', 'registration_unknown');
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);
"""


class Database:
    def __init__(self, path: str) -> None:
        self.path = path
        self._lock = threading.RLock()
        parent = os.path.dirname(os.path.abspath(path))
        if parent:
            os.makedirs(parent, exist_ok=True)
        self._init_schema()

    def connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.path, timeout=30, isolation_level=None, check_same_thread=False)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA foreign_keys=ON")
        conn.execute("PRAGMA busy_timeout=5000")
        return conn

    def _init_schema(self) -> None:
        with self._lock:
            conn = self.connect()
            try:
                conn.executescript(SCHEMA)
            finally:
                conn.close()

    def execute(
        self,
        sql: str,
        params: tuple[Any, ...] | list[Any] = (),
        *,
        fetchone: bool = False,
        fetchall: bool = False,
    ) -> Any:
        with self._lock:
            conn = self.connect()
            try:
                cur = conn.execute(sql, params)
                if fetchone:
                    return cur.fetchone()
                if fetchall:
                    return cur.fetchall()
                return cur.rowcount
            finally:
                conn.close()

    def transaction(self, fn: Callable[[sqlite3.Connection], Any]) -> Any:
        with self._lock:
            conn = self.connect()
            try:
                conn.execute("BEGIN IMMEDIATE")
                result = fn(conn)
                conn.execute("COMMIT")
                return result
            except Exception:
                try:
                    conn.execute("ROLLBACK")
                except sqlite3.Error:
                    pass
                raise
            finally:
                conn.close()


# ---------------------------------------------------------------------------
# Rate limiting (per remote socket address)
# ---------------------------------------------------------------------------

class RateLimiter:
    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[str, list[float]] = {}

    def allow(self, key: str, limit: int, window: float = RATE_LIMIT_WINDOW) -> bool:
        now = time.monotonic()
        with self._lock:
            if len(self._hits) >= 10000:
                self._hits = {k: v for k, v in self._hits.items() if v and v[-1] >= now - window}
                if key not in self._hits and len(self._hits) >= 10000:
                    return False
            bucket = self._hits.setdefault(key, [])
            cutoff = now - window
            while bucket and bucket[0] < cutoff:
                bucket.pop(0)
            if len(bucket) >= limit:
                return False
            bucket.append(now)
            return True


# ---------------------------------------------------------------------------
# Sber payment adapter (hosted checkout; SBP enabled bank-side)
# ---------------------------------------------------------------------------

class SberAdapterError(Exception):
    def __init__(self, message: str, *, status: int = 502) -> None:
        super().__init__(message)
        self.status = status


class SberPaymentAdapter:
    """Hosted-form adapter for Sber ecom register.do / getOrderStatusExtended.do.

    Uses merchant credentials from environment. Returns the bank's formUrl for
    hosted checkout. SBP (СБП) must be enabled on the merchant contract by the
    bank; this adapter does not invent specialized SBP request parameters and
    relies on the bank's hosted payment page when SBP is available bank-side.

    Official references:
    - https://ecomtest.sberbank.ru/doc
    - https://ecomtest.sberbank.ru/promo/SBP_integration.pdf

    Operational caveat: bank contract / test integration must be verified with
    Sber before production use. Fiscal receipts and legal merchant data are not
    implemented here and remain missing until separately configured.
    """

    def __init__(self, config: dict[str, Any]) -> None:
        self.config = config

    @property
    def enabled(self) -> bool:
        return bool(self.config["payments_enabled"])

    def _post(self, path: str, fields: dict[str, str]) -> dict[str, Any]:
        if not self.enabled:
            raise SberAdapterError("Payments are not configured", status=503)
        url = f"{self.config['sber_api_url'].rstrip('/')}/{path.lstrip('/')}"
        # Never log userName/password.
        body = urllib.parse.urlencode(fields).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            method="POST",
            headers={
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json",
                "User-Agent": APP_NAME,
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=SBER_HTTP_TIMEOUT) as resp:
                raw = resp.read().decode("utf-8", errors="replace")
        except urllib.error.HTTPError as exc:
            logger.warning("Sber HTTP error status=%s path=%s", exc.code, path)
            raise SberAdapterError("Bank gateway HTTP error", status=502) from exc
        except urllib.error.URLError as exc:
            logger.warning("Sber network error path=%s", path)
            raise SberAdapterError("Bank gateway unreachable", status=502) from exc

        try:
            data = json.loads(raw)
        except json.JSONDecodeError as exc:
            logger.warning("Sber returned non-JSON for path=%s", path)
            raise SberAdapterError("Bank gateway invalid response", status=502) from exc
        if not isinstance(data, dict):
            raise SberAdapterError("Bank gateway invalid response", status=502)
        return data

    def register_order(
        self,
        *,
        order_number: str,
        amount_kopecks: int,
        return_url: str,
        description: str,
    ) -> tuple[str, str]:
        """POST register.do → (bank_order_id, form_url)."""
        payload = {
            "userName": self.config["sber_user_name"],
            "password": self.config["sber_password"],
            "orderNumber": order_number,
            "amount": str(amount_kopecks),
            "currency": CURRENCY_RUB,
            "returnUrl": return_url,
            "description": description[:512],
        }
        data = self._post("register.do", payload)
        error_code = str(data.get("errorCode", "0"))
        if error_code not in {"0", ""}:
            # Do not echo bank credentials or raw secrets.
            logger.warning("Sber register.do errorCode=%s", error_code)
            raise SberAdapterError("Bank refused to register order", status=502)
        bank_order_id = data.get("orderId")
        form_url = data.get("formUrl")
        if not bank_order_id or not form_url:
            raise SberAdapterError("Bank register response incomplete", status=502)
        parsed = urlparse(str(form_url))
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise SberAdapterError("Invalid bank checkout URL", status=502)
        allowed = ("sberbank.ru", "sber.ru")
        if not any(parsed.hostname == h or parsed.hostname.endswith("." + h) for h in allowed):
            raise SberAdapterError("Untrusted bank checkout URL", status=502)
        return str(bank_order_id), str(form_url)

    def get_order_status(self, bank_order_id: str) -> dict[str, Any]:
        """POST getOrderStatusExtended.do — authoritative bank status."""
        payload = {
            "userName": self.config["sber_user_name"],
            "password": self.config["sber_password"],
            "orderId": bank_order_id,
        }
        data = self._post("getOrderStatusExtended.do", payload)
        error_code = str(data.get("errorCode", "0"))
        if error_code not in {"0", ""}:
            logger.warning("Sber getOrderStatusExtended.do errorCode=%s", error_code)
            raise SberAdapterError("Bank status query failed", status=502)
        return data


# ---------------------------------------------------------------------------
# Application service layer
# ---------------------------------------------------------------------------

class AppState:
    def __init__(self, config: dict[str, Any], db: Optional[Database] = None) -> None:
        self.config = config
        self.db = db or Database(config["db_path"])
        self.limiter = RateLimiter()
        self.payments = SberPaymentAdapter(config)
        self.started_at = utcnow()


def validate_register(body: dict[str, Any]) -> dict[str, str]:
    name = str(body.get("name") or "").strip()
    email = str(body.get("email") or "").strip().lower()
    password = str(body.get("password") or "")
    company = str(body.get("company") or "").strip()
    phone = str(body.get("phone") or "").strip()

    if not name or not NAME_RE.match(name) or len(name) > 120:
        raise ValueError("Invalid name")
    if not email or len(email) > 254 or not EMAIL_RE.match(email):
        raise ValueError("Invalid email")
    if len(password) < 12 or len(password) > 128:
        raise ValueError("Password must be 12-128 characters")
    if len(company) > 200:
        raise ValueError("Invalid company")
    if not phone or not PHONE_RE.match(phone):
        raise ValueError("Invalid phone")
    return {
        "name": name,
        "email": email,
        "password": password,
        "company": company,
        "phone": phone,
    }


def create_session(state: AppState, user_id: str) -> str:
    token = secrets.token_urlsafe(32)
    now = utcnow()
    expires = now + timedelta(seconds=SESSION_TTL_SECONDS)

    def _tx(conn: sqlite3.Connection) -> None:
        conn.execute(
            "DELETE FROM sessions WHERE user_id = ? OR expires_at < ?",
            (user_id, isoformat(now)),
        )
        conn.execute(
            "INSERT INTO sessions(token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
            (hash_token(token), user_id, isoformat(expires), isoformat(now)),
        )

    state.db.transaction(_tx)
    return token


def destroy_session(state: AppState, token: Optional[str]) -> None:
    if not token:
        return
    state.db.execute("DELETE FROM sessions WHERE token_hash = ?", (hash_token(token),))


def resolve_session(state: AppState, token: Optional[str]) -> Optional[sqlite3.Row]:
    if not token:
        return None
    now = isoformat(utcnow())
    row = state.db.execute(
        """
        SELECT u.* FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token_hash = ? AND s.expires_at > ?
        """,
        (hash_token(token), now),
        fetchone=True,
    )
    return row


def subscription_public(row: Optional[sqlite3.Row]) -> Optional[dict[str, Any]]:
    if row is None:
        return None
    return {
        "planId": row["plan_id"],
        "status": "expired" if parse_iso(row["current_period_end"]) <= utcnow() else row["status"],
        "currentPeriodEnd": row["current_period_end"],
    }


def order_public(row: sqlite3.Row | dict[str, Any]) -> dict[str, Any]:
    return {
        "id": row["id"],
        "status": row["status"],
        "planId": row["plan_id"],
        "amount": int(row["amount"]),
    }


def settle_paid_order(
    state: AppState,
    *,
    order_id: str,
    user_id: str,
    bank_payload: dict[str, Any],
) -> tuple[dict[str, Any], Optional[dict[str, Any]]]:
    """Authoritatively settle when bank orderStatus==2 and amount/currency match.

    Credits exactly one calendar month once. Duplicate settlement is a no-op
    that returns the existing paid order + subscription.
    """

    bank_order_id = str(bank_payload.get("orderId") or bank_payload.get("mdOrder") or "")
    try:
        order_status = int(bank_payload.get("orderStatus"))
    except (TypeError, ValueError):
        raise ValueError("Invalid bank order status")
    try:
        raw_amount = bank_payload.get("amount")
        if isinstance(raw_amount, (bool, float)):
            raise ValueError("Invalid bank amount")
        bank_amount = int(raw_amount)
    except (TypeError, ValueError):
        raise ValueError("Invalid bank amount")
    bank_currency = str(bank_payload.get("currency") or "")

    def _tx(conn: sqlite3.Connection) -> tuple[dict[str, Any], Optional[dict[str, Any]]]:
        order = conn.execute(
            "SELECT * FROM orders WHERE id = ?",
            (order_id,),
        ).fetchone()
        if order is None:
            raise LookupError("Order not found")
        if order["user_id"] != user_id:
            raise PermissionError("Forbidden")

        if order["status"] == "paid":
            sub = conn.execute(
                "SELECT * FROM subscriptions WHERE user_id = ?",
                (user_id,),
            ).fetchone()
            return order_public(order), subscription_public(sub)

        if not order["bank_order_id"]:
            raise ValueError("Order has no bank reference")
        if bank_order_id and bank_order_id != order["bank_order_id"]:
            raise ValueError("Bank order id mismatch")
        bank_number = str(bank_payload.get("orderNumber", ""))
        if bank_number and bank_number != order["id"]:
            raise ValueError("Bank order number mismatch")
        if not bank_order_id and bank_number != order["id"]:
            raise ValueError("Bank order reference missing or mismatched")
        if order_status != 2:
            # Not paid yet — return current pending state without activation.
            return order_public(order), None
        if bank_amount != int(order["amount"]):
            raise ValueError("Bank amount mismatch")
        if bank_currency != str(order["currency"]):
            raise ValueError("Bank currency mismatch")
        if str(order["currency"]) != CURRENCY_RUB:
            raise ValueError("Unsupported currency")

        current_sub = conn.execute("SELECT * FROM subscriptions WHERE user_id = ?", (user_id,)).fetchone()
        if current_sub and current_sub["plan_id"] != order["plan_id"] and parse_iso(current_sub["current_period_end"]) > utcnow():
            raise ValueError("Plan changes require agreement before the next period")
        now = utcnow()
        now_s = isoformat(now)
        updated_count = conn.execute(
            """
            UPDATE orders
            SET status = 'paid', settled_at = ?, updated_at = ?
            WHERE id = ? AND status != 'paid'
            """,
            (now_s, now_s, order_id),
        ).rowcount
        if updated_count != 1:
            raise ValueError("Order settlement was already applied")
        # Re-read to ensure single settlement under IMMEDIATE transaction.
        updated = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()

        existing = conn.execute(
            "SELECT * FROM subscriptions WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if existing and existing["status"] == "active":
            try:
                base = parse_iso(existing["current_period_end"])
            except ValueError:
                base = now
            if base < now:
                base = now
        else:
            base = now
        period_end = add_one_calendar_month(base)
        period_end_s = isoformat(period_end)
        conn.execute(
            """
            INSERT INTO subscriptions(user_id, plan_id, status, current_period_end, updated_at)
            VALUES (?, ?, 'active', ?, ?)
            ON CONFLICT(user_id) DO UPDATE SET
                plan_id = excluded.plan_id,
                status = 'active',
                current_period_end = excluded.current_period_end,
                updated_at = excluded.updated_at
            """,
            (user_id, order["plan_id"], period_end_s, now_s),
        )
        sub = conn.execute(
            "SELECT * FROM subscriptions WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        return order_public(updated), subscription_public(sub)

    return state.db.transaction(_tx)


# ---------------------------------------------------------------------------
# HTTP handler
# ---------------------------------------------------------------------------

class EyeHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = APP_NAME
    close_connection = True

    @property
    def state(self) -> AppState:
        return self.server.app_state  # type: ignore[attr-defined]

    def log_message(self, fmt: str, *args: Any) -> None:
        # Avoid logging Authorization/Cookie/bodies/credentials.
        logger.info("%s %s", self.address_string(), fmt % args)

    def setup(self) -> None:
        super().setup()
        self.connection.settimeout(REQUEST_TIMEOUT_SECONDS)

    def _client_ip(self) -> str:
        remote = self.client_address[0]
        trusted = self.state.config.get("trusted_proxy_networks", [])
        if any(ipaddress.ip_address(remote) in network for network in trusted):
            candidate = self.headers.get("X-Real-IP", "")
            try:
                return str(ipaddress.ip_address(candidate))
            except ValueError:
                pass
        return remote

    def _set_common_headers(self) -> None:
        origin = self.state.config["app_origin"]
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Origin", origin)
        self.send_header("Access-Control-Allow-Credentials", "true")
        self.send_header(
            "Access-Control-Allow-Headers",
            f"Content-Type, {CSRF_HEADER}",
        )
        self.send_header(
            "Access-Control-Allow-Methods",
            "GET, POST, OPTIONS",
        )

    def _send_json(
        self,
        status: int,
        payload: dict[str, Any],
        *,
        set_cookie: Optional[str] = None,
        clear_cookie: bool = False,
    ) -> None:
        body = json.dumps(payload, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
        self.send_response(status)
        self._set_common_headers()
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Connection", "close")
        self.close_connection = True
        if set_cookie:
            self.send_header("Set-Cookie", set_cookie)
        if clear_cookie:
            self.send_header("Set-Cookie", self._clear_session_cookie())
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _error(self, status: int, message: str) -> None:
        self._send_json(status, {"error": message})

    def _session_cookie(self, token: str) -> str:
        parts = [
            f"{SESSION_COOKIE}={token}",
            "Path=/",
            "HttpOnly",
            "SameSite=Lax",
            f"Max-Age={SESSION_TTL_SECONDS}",
        ]
        if self.state.config["cookie_secure"]:
            parts.append("Secure")
        return "; ".join(parts)

    def _clear_session_cookie(self) -> str:
        parts = [
            f"{SESSION_COOKIE}=",
            "Path=/",
            "HttpOnly",
            "SameSite=Lax",
            "Max-Age=0",
            f"Expires={formatdate(0, usegmt=True)}",
        ]
        if self.state.config["cookie_secure"]:
            parts.append("Secure")
        return "; ".join(parts)

    def _read_json(self) -> dict[str, Any]:
        length_s = self.headers.get("Content-Length", "0")
        try:
            length = int(length_s)
        except ValueError as exc:
            raise ValueError("Invalid Content-Length") from exc
        if length < 0 or length > MAX_BODY_BYTES:
            raise ValueError("Request body too large")
        if length == 0:
            return {}
        if self.headers.get("Content-Type", "").split(";")[0].strip() != "application/json":
            raise ValueError("Content-Type must be application/json")
        raw = self.rfile.read(length)
        if len(raw) != length:
            raise ValueError("Incomplete body")
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise ValueError("Invalid JSON") from exc
        if not isinstance(data, dict):
            raise ValueError("JSON object required")
        return data

    def _cookie_token(self) -> Optional[str]:
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        jar = SimpleCookie()
        try:
            jar.load(raw)
        except Exception:
            return None
        morsel = jar.get(SESSION_COOKIE)
        if not morsel:
            return None
        token = morsel.value.strip()
        return token or None

    def _origin_ok(self) -> bool:
        expected = self.state.config["app_origin"]
        origin = self.headers.get("Origin")
        if origin:
            return origin.rstrip("/") == expected
        # Same-origin navigations may omit Origin; require Referer match then.
        referer = self.headers.get("Referer")
        if referer:
            try:
                parsed = urlparse(referer)
                ref_origin = f"{parsed.scheme}://{parsed.netloc}"
                return ref_origin.rstrip("/") == expected
            except Exception:
                return False
        return False

    def _csrf_ok(self) -> bool:
        header = self.headers.get(CSRF_HEADER, "")
        return header == CSRF_HEADER_VALUE and self._origin_ok()

    def _require_csrf(self) -> bool:
        if not self._csrf_ok():
            self._error(HTTPStatus.FORBIDDEN, "CSRF validation failed")
            return False
        return True

    def _rate_limit(self, bucket: str, limit: int) -> bool:
        key = f"{bucket}:{self._client_ip()}"
        if not self.state.limiter.allow(key, limit):
            self._error(HTTPStatus.TOO_MANY_REQUESTS, "Rate limit exceeded")
            return False
        return True

    def _current_user(self) -> Optional[sqlite3.Row]:
        return resolve_session(self.state, self._cookie_token())

    def _require_user(self) -> Optional[sqlite3.Row]:
        user = self._current_user()
        if user is None:
            self._error(HTTPStatus.UNAUTHORIZED, "Authentication required")
            return None
        return user

    # ---- routing ----

    def do_OPTIONS(self) -> None:  # noqa: N802
        if not self._rate_limit("opt", RATE_LIMIT_MAX):
            return
        self.send_response(HTTPStatus.NO_CONTENT)
        self._set_common_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        started = time.monotonic()
        try:
            if not self._rate_limit("get", RATE_LIMIT_MAX):
                return
            path = urlparse(self.path).path
            if path == f"{API_PREFIX}/health":
                self._handle_health()
            elif path == f"{API_PREFIX}/plans":
                self._handle_plans()
            elif path == f"{API_PREFIX}/config":
                self._handle_config()
            elif path == f"{API_PREFIX}/auth/me":
                self._handle_me()
            elif path == f"{API_PREFIX}/account":
                self._handle_account()
            else:
                self._error(HTTPStatus.NOT_FOUND, "Not found")
        except Exception:
            logger.exception("Unhandled GET error")
            self._error(HTTPStatus.INTERNAL_SERVER_ERROR, "Internal error")
        finally:
            elapsed = time.monotonic() - started
            if elapsed > REQUEST_TIMEOUT_SECONDS:
                logger.warning("Slow GET %s took %.2fs", self.path, elapsed)

    def do_POST(self) -> None:  # noqa: N802
        started = time.monotonic()
        try:
            if not self._rate_limit("post", RATE_LIMIT_MAX):
                return
            path = urlparse(self.path).path
            if path == f"{API_PREFIX}/auth/register":
                self._handle_register()
            elif path == f"{API_PREFIX}/auth/login":
                self._handle_login()
            elif path == f"{API_PREFIX}/auth/logout":
                self._handle_logout()
            elif path == f"{API_PREFIX}/payments":
                self._handle_create_payment()
            elif path.startswith(f"{API_PREFIX}/payments/") and path.endswith("/refresh"):
                order_id = path[len(f"{API_PREFIX}/payments/") : -len("/refresh")]
                if not order_id or "/" in order_id:
                    self._error(HTTPStatus.NOT_FOUND, "Not found")
                else:
                    self._handle_refresh_payment(order_id)
            else:
                self._error(HTTPStatus.NOT_FOUND, "Not found")
        except Exception:
            logger.exception("Unhandled POST error")
            self._error(HTTPStatus.INTERNAL_SERVER_ERROR, "Internal error")
        finally:
            elapsed = time.monotonic() - started
            if elapsed > REQUEST_TIMEOUT_SECONDS:
                logger.warning("Slow POST %s took %.2fs", self.path, elapsed)

    # ---- handlers ----

    def _handle_health(self) -> None:
        self._send_json(
            HTTPStatus.OK,
            {
                "status": "ok",
                "time": isoformat(utcnow()),
            },
        )

    def _handle_plans(self) -> None:
        plans = [
            {"id": p["id"], "name": p["name"], "price": p["price"], "priceUsd": p["priceUsd"]}
            for p in PLANS.values()
        ]
        self._send_json(HTTPStatus.OK, {"plans": plans})

    def _handle_config(self) -> None:
        self._send_json(
            HTTPStatus.OK,
            {
                "paymentsEnabled": self.state.config["payments_enabled"],
                "paymentMode": self.state.config["payment_mode"],
            },
        )

    def _handle_register(self) -> None:
        if not self._rate_limit("auth", AUTH_RATE_LIMIT_MAX):
            return
        if not self._require_csrf():
            return
        try:
            body = self._read_json()
            data = validate_register(body)
        except ValueError as exc:
            self._error(HTTPStatus.BAD_REQUEST, str(exc))
            return

        user_id = secrets.token_urlsafe(16)
        now_s = isoformat(utcnow())
        password_hash = hash_password(data["password"])

        def _tx(conn: sqlite3.Connection) -> sqlite3.Row:
            existing = conn.execute(
                "SELECT id FROM users WHERE email = ? COLLATE NOCASE",
                (data["email"],),
            ).fetchone()
            if existing:
                raise ValueError("Email already registered")
            conn.execute(
                """
                INSERT INTO users(id, name, email, password_hash, company, phone, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    user_id,
                    data["name"],
                    data["email"],
                    password_hash,
                    data["company"],
                    data["phone"],
                    now_s,
                ),
            )
            return conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()

        try:
            user = self.state.db.transaction(_tx)
        except ValueError as exc:
            self._error(HTTPStatus.CONFLICT, str(exc))
            return

        token = create_session(self.state, user["id"])
        self._send_json(
            HTTPStatus.CREATED,
            {"user": public_user(user)},
            set_cookie=self._session_cookie(token),
        )

    def _handle_login(self) -> None:
        if not self._rate_limit("auth", AUTH_RATE_LIMIT_MAX):
            return
        if not self._require_csrf():
            return
        try:
            body = self._read_json()
        except ValueError as exc:
            self._error(HTTPStatus.BAD_REQUEST, str(exc))
            return
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")
        if not email or len(email) > 254 or not password or len(password) > 128:
            self._error(HTTPStatus.BAD_REQUEST, "Email and password required")
            return

        user = self.state.db.execute(
            "SELECT * FROM users WHERE email = ? COLLATE NOCASE",
            (email,),
            fetchone=True,
        )
        if user is None or not verify_password(password, user["password_hash"]):
            self._error(HTTPStatus.UNAUTHORIZED, "Invalid credentials")
            return

        token = create_session(self.state, user["id"])
        self._send_json(
            HTTPStatus.OK,
            {"user": public_user(user)},
            set_cookie=self._session_cookie(token),
        )

    def _handle_logout(self) -> None:
        if not self._require_csrf():
            return
        destroy_session(self.state, self._cookie_token())
        self._send_json(HTTPStatus.OK, {"ok": True}, clear_cookie=True)

    def _handle_me(self) -> None:
        user = self._require_user()
        if user is None:
            return
        self._send_json(HTTPStatus.OK, {"user": public_user(user)})

    def _handle_account(self) -> None:
        user = self._require_user()
        if user is None:
            return
        sub = self.state.db.execute(
            "SELECT * FROM subscriptions WHERE user_id = ?",
            (user["id"],),
            fetchone=True,
        )
        orders = self.state.db.execute(
            """
            SELECT * FROM orders WHERE user_id = ?
            ORDER BY created_at DESC
            """,
            (user["id"],),
            fetchall=True,
        )
        self._send_json(
            HTTPStatus.OK,
            {
                "user": public_user(user),
                "subscription": subscription_public(sub),
                "orders": [order_public(o) for o in orders],
            },
        )

    def _handle_create_payment(self) -> None:
        if not self._rate_limit("pay", PAYMENT_RATE_LIMIT_MAX):
            return
        if not self._require_csrf():
            return
        user = self._require_user()
        if user is None:
            return
        if not self.state.payments.enabled:
            self._error(HTTPStatus.SERVICE_UNAVAILABLE, "Payments are disabled")
            return
        try:
            body = self._read_json()
        except ValueError as exc:
            self._error(HTTPStatus.BAD_REQUEST, str(exc))
            return
        plan_id = str(body.get("planId") or "").strip()
        if plan_id not in PLANS:
            self._error(HTTPStatus.BAD_REQUEST, "Unknown planId")
            return

        now_s = isoformat(utcnow())
        proposed_id = secrets.token_urlsafe(12)

        def reserve(conn: sqlite3.Connection) -> sqlite3.Row:
            sub = conn.execute("SELECT * FROM subscriptions WHERE user_id = ?", (user["id"],)).fetchone()
            if sub and sub["plan_id"] != plan_id and parse_iso(sub["current_period_end"]) > utcnow():
                raise ValueError("Plan changes require agreement before the next period")
            pending = conn.execute("SELECT * FROM orders WHERE user_id = ? AND status IN ('registering', 'pending', 'registration_unknown') LIMIT 1", (user["id"],)).fetchone()
            if pending:
                if pending["plan_id"] != plan_id:
                    raise ValueError("Resolve your existing order before changing the plan")
                return pending
            conn.execute(
                "INSERT INTO orders(id,user_id,plan_id,amount,currency,status,created_at,updated_at) VALUES (?,?,?,?,?,'registering',?,?)",
                (proposed_id, user["id"], plan_id, plan_amount_kopecks(plan_id), CURRENCY_RUB, now_s, now_s),
            )
            return conn.execute("SELECT * FROM orders WHERE id = ?", (proposed_id,)).fetchone()

        try:
            order = self.state.db.transaction(reserve)
        except ValueError as exc:
            self._error(HTTPStatus.CONFLICT, str(exc))
            return
        if order["id"] != proposed_id:
            if order["status"] == "pending" and order["payment_url"]:
                self._send_json(HTTPStatus.OK, {"order": order_public(order), "paymentUrl": order["payment_url"]})
            else:
                self._error(HTTPStatus.CONFLICT, "Order registration is being checked. Contact the studio before retrying.")
            return

        # Persist the intent first. Never blindly register another payment if a
        # bank response is lost: the local order number remains available for
        # merchant reconciliation, and the unique index blocks duplicate intents.
        return_url = f"{self.state.config['app_origin']}/payment/return?orderId={order_url_safe(order['id'])}"
        try:
            bank_order_id, form_url = self.state.payments.register_order(
                order_number=order["id"], amount_kopecks=order["amount"],
                return_url=return_url, description=f"Eye Studio maintenance: {PLANS[plan_id]['name']}",
            )
            self.state.db.execute(
                "UPDATE orders SET bank_order_id=?, payment_url=?, status='pending', updated_at=? WHERE id=? AND status='registering'",
                (bank_order_id, form_url, isoformat(utcnow()), order["id"]),
            )
        except SberAdapterError as exc:
            self.state.db.execute("UPDATE orders SET status='registration_unknown', updated_at=? WHERE id=?", (isoformat(utcnow()), order["id"]))
            self._error(exc.status, "Could not confirm order registration. Contact the studio before retrying.")
            return
        except Exception:
            # Retain registering intent for explicit reconciliation after any DB
            # interruption; do not send an untracked payment URL to a visitor.
            logger.error("Payment registration persistence failed order=%s", order["id"])
            self._error(HTTPStatus.SERVICE_UNAVAILABLE, "Order registration needs reconciliation. Contact the studio.")
            return
        order = self.state.db.execute("SELECT * FROM orders WHERE id=?", (order["id"],), fetchone=True)
        self._send_json(HTTPStatus.CREATED, {"order": order_public(order), "paymentUrl": form_url})

    def _handle_refresh_payment(self, order_id: str) -> None:
        if not self._rate_limit("pay", PAYMENT_RATE_LIMIT_MAX):
            return
        if not self._require_csrf():
            return
        user = self._require_user()
        if user is None:
            return
        if not self.state.payments.enabled:
            self._error(HTTPStatus.SERVICE_UNAVAILABLE, "Payments are disabled")
            return

        order = self.state.db.execute(
            "SELECT * FROM orders WHERE id = ?",
            (order_id,),
            fetchone=True,
        )
        if order is None:
            self._error(HTTPStatus.NOT_FOUND, "Order not found")
            return
        if order["user_id"] != user["id"]:
            self._error(HTTPStatus.FORBIDDEN, "Forbidden")
            return

        # Already settled: do not re-hit bank for activation; still return state.
        if order["status"] == "paid":
            sub = self.state.db.execute(
                "SELECT * FROM subscriptions WHERE user_id = ?",
                (user["id"],),
                fetchone=True,
            )
            self._send_json(
                HTTPStatus.OK,
                {
                    "order": order_public(order),
                    "subscription": subscription_public(sub),
                },
            )
            return

        if not order["bank_order_id"]:
            self._error(HTTPStatus.BAD_REQUEST, "Order has no bank reference")
            return

        try:
            bank_payload = self.state.payments.get_order_status(order["bank_order_id"])
            order_out, sub_out = settle_paid_order(
                self.state,
                order_id=order_id,
                user_id=user["id"],
                bank_payload=bank_payload,
            )
        except PermissionError:
            self._error(HTTPStatus.FORBIDDEN, "Forbidden")
            return
        except LookupError:
            self._error(HTTPStatus.NOT_FOUND, "Order not found")
            return
        except ValueError as exc:
            self._error(HTTPStatus.CONFLICT, str(exc))
            return
        except SberAdapterError as exc:
            self._error(exc.status, str(exc))
            return

        # If bank says not paid, subscription stays unchanged / null in response.
        if sub_out is None:
            sub_row = self.state.db.execute(
                "SELECT * FROM subscriptions WHERE user_id = ?",
                (user["id"],),
                fetchone=True,
            )
            sub_out = subscription_public(sub_row)

        self._send_json(
            HTTPStatus.OK,
            {
                "order": order_out,
                "subscription": sub_out,
            },
        )


def reconcile_pending_orders(state: AppState) -> None:
    if not state.payments.enabled:
        return
    rows = state.db.execute("SELECT * FROM orders WHERE status='pending' AND bank_order_id IS NOT NULL ORDER BY updated_at LIMIT 50", fetchall=True)
    for row in rows:
        try:
            payload = state.payments.get_order_status(row["bank_order_id"])
            settle_paid_order(state, order_id=row["id"], user_id=row["user_id"], bank_payload=payload)
            state.db.execute("UPDATE orders SET updated_at=? WHERE id=?", (isoformat(utcnow()), row["id"]))
        except Exception:
            logger.warning("Payment reconciliation deferred order=%s", row["id"])


def payment_worker(state: AppState, stop: threading.Event) -> None:
    while not stop.is_set():
        reconcile_pending_orders(state)
        stop.wait(60)


def order_url_safe(order_id: str) -> str:
    return urllib.parse.quote(order_id, safe="")


class EyeServer(ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def __init__(self, server_address: tuple[str, int], state: AppState) -> None:
        self.app_state = state
        self._slots = threading.BoundedSemaphore(32)
        super().__init__(server_address, EyeHandler)

    def process_request(self, request: Any, client_address: Any) -> None:
        if not self._slots.acquire(blocking=False):
            request.close()
            return
        try:
            super().process_request(request, client_address)
        except Exception:
            self._slots.release()
            raise

    def process_request_thread(self, request: Any, client_address: Any) -> None:
        try:
            super().process_request_thread(request, client_address)
        finally:
            self._slots.release()


def create_app_state(config: Optional[dict[str, Any]] = None) -> AppState:
    cfg = config or load_config()
    return AppState(cfg)


def run() -> None:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
    )
    os.umask(0o077)
    config = load_config()
    # Never log credentials / passwords / cookie secrets.
    logger.info(
        "Starting %s on %s:%s payments=%s mode=%s origin=%s",
        APP_NAME,
        config["host"],
        config["port"],
        config["payments_enabled"],
        config["payment_mode"],
        config["app_origin"],
    )
    if not config["payments_enabled"]:
        logger.warning(
            "Payments disabled (SBER_API_URL unset or incomplete). "
            "Hosted checkout requires https SBER_API_URL, SBER_USER_NAME, SBER_PASSWORD. "
            "SBP must be enabled on the bank merchant contract. "
            "Receipts/legal fiscal data are not implemented."
        )
    state = create_app_state(config)
    server = EyeServer((config["host"], config["port"]), state)
    stop = threading.Event()
    if state.payments.enabled:
        threading.Thread(target=payment_worker, args=(state, stop), daemon=True).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        logger.info("Shutting down")
    finally:
        stop.set()
        server.server_close()


if __name__ == "__main__":
    run()
