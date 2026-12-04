"""Minimal Streamable HTTP client for Divar MCP (stdlib only)."""

from __future__ import annotations

import http.client
import json
import os
import time
import urllib.error
import urllib.request
from typing import Any

DEFAULT_ENDPOINT = "https://divar-mcp.mmdju2.workers.dev/mcp"


class DivarMCPClient:
    """Stateless JSON-RPC over Streamable HTTP client with polite rate-limit pacing."""

    def __init__(self, endpoint: str | None = None, min_interval_sec: float = 0.9) -> None:
        self.endpoint = endpoint or os.environ.get("DIVAR_MCP_URL", DEFAULT_ENDPOINT)
        self.min_interval_sec = min_interval_sec
        self._last_call_ts = 0.0
        self._req_id = 0
        self._initialized = False

    def _pace(self) -> None:
        elapsed = time.monotonic() - self._last_call_ts
        if elapsed < self.min_interval_sec:
            time.sleep(self.min_interval_sec - elapsed)
        self._last_call_ts = time.monotonic()

    def _rpc(self, method: str, params: dict[str, Any] | None = None, retries: int = 2) -> dict[str, Any]:
        self._req_id += 1
        body = json.dumps(
            {
                "jsonrpc": "2.0",
                "id": self._req_id,
                "method": method,
                "params": params or {},
            }
        ).encode("utf-8")

        for attempt in range(retries + 1):
            self._pace()
            req = urllib.request.Request(
                self.endpoint,
                data=body,
                headers={
                    "content-type": "application/json",
                    "accept": "application/json, text/event-stream",
                    "user-agent": "divar-car-hunter/1.0",
                },
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=35) as res:
                    text = res.read().decode("utf-8", "replace")
                payload = next(
                    (line[5:].strip() for line in reversed(text.splitlines()) if line.startswith("data:")),
                    text,
                )
                return json.loads(payload)
            except urllib.error.HTTPError as exc:
                if exc.code == 429 and attempt < retries:
                    retry_after = exc.headers.get("retry-after")
                    wait_sec = float(retry_after) if retry_after and retry_after.isdigit() else 5.0
                    time.sleep(min(wait_sec, 15.0))
                    continue
                raise
            except (http.client.HTTPException, urllib.error.URLError, TimeoutError) as exc:
                if attempt < retries:
                    time.sleep(2.0 * (attempt + 1))
                    continue
                raise exc

        raise RuntimeError("Unreachable RPC retry loop")

    def initialize(self) -> None:
        if self._initialized:
            return
        self._rpc(
            "initialize",
            {
                "protocolVersion": "2024-11-05",
                "capabilities": {},
                "clientInfo": {"name": "divar-car-hunter", "version": "1.0.0"},
            },
        )
        self._rpc("notifications/initialized", {})
        self._initialized = True

    def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        self.initialize()
        resp = self._rpc("tools/call", {"name": name, "arguments": arguments})
        if "error" in resp:
            raise RuntimeError(f"MCP error calling {name}: {resp['error']}")
        content = resp.get("result", {}).get("content", [])
        if not content:
            return {}
        text = content[0].get("text", "{}")
        return json.loads(text)

    def search_ads(self, arguments: dict[str, Any]) -> dict[str, Any]:
        return self.call_tool("search_ads", arguments)

    def market_price(self, arguments: dict[str, Any]) -> dict[str, Any]:
        return self.call_tool("market_price", arguments)

    def ad_details(self, token: str) -> dict[str, Any]:
        return self.call_tool("ad_details", {"token": token})
