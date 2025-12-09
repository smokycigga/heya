import redis
import json
import os
from typing import Optional

# Initialize Redis client
# Using localhost and default port 6379. 
# In production, these should be env vars.
REDIS_HOST = os.getenv("REDIS_HOST", "localhost")
REDIS_PORT = int(os.getenv("REDIS_PORT", 6379))
REDIS_DB = int(os.getenv("REDIS_DB", 0))

try:
    redis_client = redis.Redis(host=REDIS_HOST, port=REDIS_PORT, db=REDIS_DB, decode_responses=True)
    # Test connection
    redis_client.ping()
    print("Connected to Redis")
except redis.ConnectionError:
    print("Warning: Could not connect to Redis. Caching will be disabled.")
    redis_client = None

def get_cached_mastery(user_id: int, subject: str) -> Optional[dict]:
    """
    Retrieve cached mastery data for a user and subject.
    Returns a dict of {topic: mastery_level} or None if not found.
    """
    if not redis_client:
        return None
        
    key = f"mastery:{user_id}:{subject}"
    data = redis_client.get(key)
    if data:
        return json.loads(data)
    return None

def set_cached_mastery(user_id: int, subject: str, mastery_data: dict, ttl: int = 3600):
    """
    Cache mastery data for a user and subject.
    """
    if not redis_client:
        return
        
    key = f"mastery:{user_id}:{subject}"
    redis_client.setex(key, ttl, json.dumps(mastery_data))

def invalidate_mastery(user_id: int, subject: str):
    """
    Invalidate cached mastery data.
    """
    if not redis_client:
        return
        
    key = f"mastery:{user_id}:{subject}"
    redis_client.delete(key)


# ============================================================================
# COACHING ANALYSIS CACHING
# ============================================================================

def get_cached_coaching_analysis(user_id: int, test_hash: str) -> Optional[dict]:
    """
    Retrieve cached coaching analysis for a specific test.
    Uses test_hash to identify the specific test attempt.
    """
    if not redis_client:
        return None
        
    key = f"coaching:{user_id}:{test_hash}"
    data = redis_client.get(key)
    if data:
        return json.loads(data)
    return None


def set_cached_coaching_analysis(user_id: int, test_hash: str, analysis: dict, ttl: int = 3600):
    """
    Cache coaching analysis for a test.
    TTL default: 1 hour (3600 seconds)
    """
    if not redis_client:
        return
        
    key = f"coaching:{user_id}:{test_hash}"
    redis_client.setex(key, ttl, json.dumps(analysis))


def get_test_hash(test_results: dict, question_analysis: list) -> str:
    """
    Generate a unique hash for a test attempt based on results and questions.
    This ensures cache hits only for the exact same test.
    """
    import hashlib
    # Create a string representation of the key test data
    hash_input = f"{test_results.get('score', 0)}_{test_results.get('correct', 0)}_{test_results.get('total', 0)}_{len(question_analysis)}"
    # Add first few question IDs for uniqueness
    for qa in question_analysis[:5]:
        hash_input += f"_{qa.get('question_id', '')}_{qa.get('is_correct', '')}"
    
    return hashlib.md5(hash_input.encode()).hexdigest()[:16]
