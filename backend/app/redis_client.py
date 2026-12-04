import json
import logging
from typing import Any

import redis

from app.config import get_settings

logger = logging.getLogger(__name__)


class CacheClient:
    """Redis wrapper with an automatic in-memory fallback when Redis is unavailable."""

    def __init__(self, redis_url: str) -> None:
        self._memory_store: dict[str, str] = {}
        self._client: redis.Redis | None = None
        self.redis_connected = False
        try:
            client = redis.from_url(redis_url, decode_responses=True, socket_connect_timeout=1)
            client.ping()
            self._client = client
            self.redis_connected = True
        except Exception as exc:
            logger.info("Redis unavailable (%s); using in-memory cache fallback.", exc)

    def get_json(self, key: str) -> Any | None:
        raw: str | None = None
        if self._client and self.redis_connected:
            try:
                raw = self._client.get(key)
            except Exception:
                self.redis_connected = False
        if raw is None:
            raw = self._memory_store.get(key)
        if raw is None:
            return None
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return None

    def set_json(self, key: str, value: Any, ttl_seconds: int = 3600) -> None:
        raw = json.dumps(value)
        if self._client and self.redis_connected:
            try:
                self._client.setex(key, ttl_seconds, raw)
                return
            except Exception:
                self.redis_connected = False
        self._memory_store[key] = raw

    def delete(self, key: str) -> None:
        if self._client and self.redis_connected:
            try:
                self._client.delete(key)
            except Exception:
                self.redis_connected = False
        self._memory_store.pop(key, None)

    def ping(self) -> bool:
        if self._client:
            try:
                self._client.ping()
                self.redis_connected = True
                return True
            except Exception:
                self.redis_connected = False
        return False


cache_client = CacheClient(get_settings().redis_url)
