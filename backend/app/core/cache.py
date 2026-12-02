import asyncio
import json
import logging
from typing import Any, Optional

from cachetools import TTLCache
import redis.asyncio as aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class CacheService:
    """Unified cache abstraction supporting Redis with automatic TTLCache fallback."""

    def __init__(self, ttl_seconds: int = 300, maxsize: int = 512) -> None:
        self._ttl = ttl_seconds
        self._memory_cache: TTLCache[str, str] = TTLCache(maxsize=maxsize, ttl=ttl_seconds)
        self._lock = asyncio.Lock()
        self._redis: Optional[aioredis.Redis] = None
        self._redis_checked = False

    async def _get_redis(self) -> Optional[aioredis.Redis]:
        if self._redis_checked:
            return self._redis
        settings = get_settings()
        if settings.REDIS_URL:
            try:
                client = aioredis.from_url(
                    settings.REDIS_URL, encoding="utf-8", decode_responses=True
                )
                await client.ping()
                self._redis = client
                logger.info("CacheService connected to Redis.")
            except Exception as exc:
                logger.warning("Redis unavailable (%s); falling back to TTLCache.", exc)
                self._redis = None
        self._redis_checked = True
        return self._redis

    @property
    def backend_name(self) -> str:
        return "redis" if self._redis is not None else "memory"

    async def get(self, key: str) -> Optional[Any]:
        client = await self._get_redis()
        if client is not None:
            try:
                raw = await client.get(key)
                return json.loads(raw) if raw is not None else None
            except Exception:
                pass
        async with self._lock:
            raw = self._memory_cache.get(key)
            return json.loads(raw) if raw is not None else None

    async def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        serialized = json.dumps(value, default=str)
        effective_ttl = ttl or self._ttl
        client = await self._get_redis()
        if client is not None:
            try:
                await client.set(key, serialized, ex=effective_ttl)
                return
            except Exception:
                pass
        async with self._lock:
            self._memory_cache[key] = serialized

    async def delete(self, key: str) -> None:
        client = await self._get_redis()
        if client is not None:
            try:
                await client.delete(key)
            except Exception:
                pass
        async with self._lock:
            self._memory_cache.pop(key, None)

    async def get_user_epoch(self, user_id: str) -> int:
        """Return a per-user cache epoch so filtered list queries invalidate in O(1)."""
        epoch = await self.get(f"conv_epoch:{user_id}")
        return int(epoch) if epoch is not None else 1

    async def invalidate_user_conversations(
        self, user_id: str, conversation_id: Optional[str] = None
    ) -> None:
        epoch = await self.get_user_epoch(user_id)
        await self.set(f"conv_epoch:{user_id}", epoch + 1)
        if conversation_id:
            await self.delete(f"conv_msgs:{user_id}:{conversation_id}")


cache_service = CacheService()
