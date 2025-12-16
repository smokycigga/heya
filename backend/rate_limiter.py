"""
Rate Limiting Middleware for FastAPI
Prevents brute force attacks on authentication endpoints
"""
from fastapi import Request, HTTPException
from starlette.middleware.base import BaseHTTPMiddleware
from collections import defaultdict
from datetime import datetime, timedelta
import asyncio

class RateLimiter:
    def __init__(self):
        # Store: {ip: [(timestamp1, path1), (timestamp2, path2), ...]}
        self.requests = defaultdict(list)
        self.lock = asyncio.Lock()
        
        # Configuration
        self.limits = {
            # General API: 100 requests per minute
            "default": {"count": 100, "window": 60},
            # Auth endpoints: 10 requests per minute (stricter)
            "/token": {"count": 10, "window": 60},
            "/register": {"count": 5, "window": 60},
            "/auth/google/login": {"count": 10, "window": 60},
        }
    
    async def is_allowed(self, ip: str, path: str) -> bool:
        async with self.lock:
            now = datetime.now()
            
            # Determine which limit applies
            limit_config = self.limits.get("default")
            for endpoint, config in self.limits.items():
                if endpoint in path:
                    limit_config = config
                    break
            
            window = timedelta(seconds=limit_config["window"])
            max_requests = limit_config["count"]
            
            # Clean old requests
            self.requests[ip] = [
                (ts, p) for ts, p in self.requests[ip] 
                if now - ts < window
            ]
            
            # Count requests to this path
            path_requests = [
                (ts, p) for ts, p in self.requests[ip] 
                if p == path
            ]
            
            if len(path_requests) >= max_requests:
                return False
            
            # Record this request
            self.requests[ip].append((now, path))
            return True

rate_limiter = RateLimiter()

class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        # Get client IP
        client_ip = request.client.host if request.client else "unknown"
        
        # Check if forwarded (for reverse proxy setups)
        forwarded_for = request.headers.get("X-Forwarded-For")
        if forwarded_for:
            client_ip = forwarded_for.split(",")[0].strip()
        
        path = request.url.path
        
        # Skip rate limiting for health checks and static files
        if path in ["/", "/health", "/docs", "/openapi.json"]:
            return await call_next(request)
        
        # Check rate limit
        if not await rate_limiter.is_allowed(client_ip, path):
            raise HTTPException(
                status_code=429,
                detail="Too many requests. Please try again later."
            )
        
        return await call_next(request)
