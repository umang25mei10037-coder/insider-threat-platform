"""
Sentinel SDK — Client library for instrumenting enterprise applications with Sentinel UBA.

Usage:
    from sentinel_sdk import SentinelClient

    sentinel = SentinelClient(endpoint="http://localhost:8000/api/v1")
    
    # User authentication
    sentinel.login(user_id="U102")
    
    # Route / Page views
    sentinel.track(user_id="U102", event_type="PAGE_VIEW", resource="/documents")
    
    # Document / Resource interactions
    sentinel.track(
        user_id="U102",
        event_type="FILE_ACCESS",
        resource="Project_Zenith.pdf",
        sensitivity="high"
    )
    
    # File downloads
    sentinel.track(
        user_id="U102",
        event_type="FILE_DOWNLOAD",
        resource="Project_Zenith.pdf"
    )
    
    # User logout
    sentinel.logout(user_id="U102")
"""

import os
import uuid
import json
import queue
import logging
import threading
from datetime import datetime
from typing import Optional, Dict, Any, List
import urllib.request
import urllib.error

logger = logging.getLogger("SentinelSDK")
if not logger.handlers:
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("[SentinelSDK] %(asctime)s [%(levelname)s] %(message)s"))
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)


class SentinelClient:
    """Client for instrumenting applications with Sentinel UBA security telemetry."""

    def __init__(
        self,
        endpoint: str = "http://localhost:8000/api/v1",
        timeout: float = 3.0,
        async_mode: bool = False,
    ):
        """Initialize Sentinel SDK Client.
        
        Args:
            endpoint: Base URL for Sentinel UBA API (e.g. 'http://localhost:8000/api/v1')
            timeout: HTTP request timeout in seconds
            async_mode: If True, send events in background worker thread without blocking
        """
        self.endpoint = endpoint.rstrip("/")
        self.timeout = timeout
        self.async_mode = async_mode
        self._user_sessions: Dict[str, str] = {}
        self._queue: queue.Queue = queue.Queue(maxsize=1000)
        self._worker_thread: Optional[threading.Thread] = None

        if self.async_mode:
            self._start_worker()

    def _start_worker(self):
        def _worker_loop():
            while True:
                item = self._queue.get()
                if item is None:
                    break
                path, payload = item
                self._send_http(path, payload)
                self._queue.task_done()

        self._worker_thread = threading.Thread(target=_worker_loop, daemon=True)
        self._worker_thread.start()

    def _get_or_create_session(self, user_id: str) -> str:
        if user_id not in self._user_sessions:
            self._user_sessions[user_id] = str(uuid.uuid4())
        return self._user_sessions[user_id]

    def _send_http(self, path: str, payload: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Safely send HTTP request without leaking secrets."""
        url = f"{self.endpoint}/{path.lstrip('/')}"
        data_bytes = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=data_bytes,
            headers={"Content-Type": "application/json", "User-Agent": "SentinelSDK/1.0"},
            method="POST",
        )
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                resp_data = resp.read().decode("utf-8")
                return json.loads(resp_data)
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8") if e.fp else ""
            logger.warning(f"Telemetry submission returned HTTP {e.code}: {err_body[:100]}")
            return None
        except Exception as e:
            logger.warning(f"Failed to transmit telemetry to {url}: {e}")
            return None

    def login(
        self,
        user_id: str,
        session_id: Optional[str] = None,
        ip_address: str = "127.0.0.1",
        user_agent: str = "SentinelClient/1.0",
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Optional[Dict[str, Any]]:
        """Record user login and initialize session tracking."""
        s_id = session_id or str(uuid.uuid4())
        self._user_sessions[user_id] = s_id

        payload = {
            "user_id": user_id,
            "session_id": s_id,
            "ip_address": ip_address,
            "user_agent": user_agent,
            "timestamp": datetime.utcnow().isoformat(),
            "metadata": metadata or {},
        }
        logger.info(f"User login recorded: {user_id} (Session: {s_id[:8]}...)")
        if self.async_mode:
            self._queue.put(("session/login", payload))
            return {"status": "queued", "session_id": s_id}
        return self._send_http("session/login", payload)

    def logout(
        self,
        user_id: str,
        session_id: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        """Record user logout and finalize session duration."""
        s_id = session_id or self._user_sessions.get(user_id) or str(uuid.uuid4())
        payload = {
            "user_id": user_id,
            "session_id": s_id,
            "timestamp": datetime.utcnow().isoformat(),
        }
        if user_id in self._user_sessions:
            del self._user_sessions[user_id]

        logger.info(f"User logout recorded: {user_id}")
        if self.async_mode:
            self._queue.put(("session/logout", payload))
            return {"status": "queued"}
        return self._send_http("session/logout", payload)

    def track(
        self,
        user_id: str,
        event_type: str,
        resource: Optional[str] = None,
        resource_type: Optional[str] = None,
        sensitivity: str = "low",
        action: Optional[str] = None,
        session_id: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Optional[Dict[str, Any]]:
        """Emit security telemetry event to Sentinel UBA."""
        s_id = session_id or self._get_or_create_session(user_id)

        # Sanitize metadata: remove any accidentally passed passwords or auth tokens
        clean_metadata = {}
        for k, v in (metadata or {}).items():
            if any(secret in k.lower() for secret in ["password", "token", "secret", "bearer", "cookie"]):
                clean_metadata[k] = "[REDACTED]"
            else:
                clean_metadata[k] = v

        payload = {
            "user_id": user_id,
            "session_id": s_id,
            "event_type": event_type.upper(),
            "timestamp": datetime.utcnow().isoformat(),
            "resource": resource,
            "resource_type": resource_type or ("document" if resource and "." in resource else "route"),
            "sensitivity": sensitivity.lower(),
            "action": action or ("download" if "DOWNLOAD" in event_type else "read"),
            "metadata": clean_metadata,
        }
        logger.info(f"Telemetry emitted: {user_id} -> {event_type} ({resource or 'N/A'}, {sensitivity})")
        if self.async_mode:
            self._queue.put(("telemetry/event", payload))
            return {"status": "queued"}
        return self._send_http("telemetry/event", payload)

    def batch(self, events: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        """Emit a batch of telemetry events in one network roundtrip."""
        payload = {"events": events}
        if self.async_mode:
            self._queue.put(("telemetry/batch", payload))
            return {"status": "queued"}
        return self._send_http("telemetry/batch", payload)
