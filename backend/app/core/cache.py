"""
Cache management using Redis for query caching and performance optimization.
"""

import json
import hashlib
import logging
from typing import Any, Optional
import redis.asyncio as redis
from app.core.config import settings

logger = logging.getLogger(__name__)


class CacheManager:
    """Redis-based cache manager for query results and metadata."""
    
    def __init__(self):
        self.redis_client: Optional[redis.Redis] = None
        self.is_connected = False
    
    async def initialize(self):
        """Initialize Redis connection."""
        try:
            self.redis_client = redis.from_url(
                settings.REDIS_URL,
                encoding="utf-8",
                decode_responses=True
            )
            # Test connection
            await self.redis_client.ping()
            self.is_connected = True
            logger.info("Redis cache initialized successfully")
        except Exception as e:
            logger.warning(f"Redis connection failed, using memory cache: {e}")
            self.is_connected = False
    
    async def close(self):
        """Close Redis connection."""
        if self.redis_client:
            await self.redis_client.close()
            self.is_connected = False
    
    def _generate_key(self, prefix: str, data: str) -> str:
        """Generate cache key with hash."""
        hash_value = hashlib.md5(data.encode()).hexdigest()
        return f"querylink:{prefix}:{hash_value}"
    
    async def get(self, key: str) -> Optional[Any]:
        """Get value from cache."""
        if not self.is_connected:
            return None
        
        try:
            value = await self.redis_client.get(key)
            if value:
                return json.loads(value)
        except Exception as e:
            logger.error(f"Cache get error: {e}")
        return None
    
    async def set(self, key: str, value: Any, ttl: int = None) -> bool:
        """Set value in cache."""
        if not self.is_connected:
            return False
        
        try:
            ttl = ttl or settings.CACHE_TTL
            serialized = json.dumps(value, default=str)
            await self.redis_client.setex(key, ttl, serialized)
            return True
        except Exception as e:
            logger.error(f"Cache set error: {e}")
            return False
    
    async def delete(self, key: str) -> bool:
        """Delete value from cache."""
        if not self.is_connected:
            return False
        
        try:
            await self.redis_client.delete(key)
            return True
        except Exception as e:
            logger.error(f"Cache delete error: {e}")
            return False
    
    async def get_query_result(self, query: str, schema_hash: str) -> Optional[dict]:
        """Get cached query result."""
        cache_key = self._generate_key("query", f"{query}:{schema_hash}")
        return await self.get(cache_key)
    
    async def set_query_result(self, query: str, schema_hash: str, result: dict) -> bool:
        """Cache query result."""
        cache_key = self._generate_key("query", f"{query}:{schema_hash}")
        return await self.set(cache_key, result)
    
    async def get_schema(self, connection_string: str) -> Optional[dict]:
        """Get cached schema information."""
        cache_key = self._generate_key("schema", connection_string)
        return await self.get(cache_key)
    
    async def set_schema(self, connection_string: str, schema: dict) -> bool:
        """Cache schema information."""
        cache_key = self._generate_key("schema", connection_string)
        return await self.set(cache_key, schema, ttl=7200)  # 2 hours for schema


# Global cache manager instance
cache_manager = CacheManager()