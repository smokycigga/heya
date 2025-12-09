from sqlalchemy import create_engine, event
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv

load_dotenv()

# Database Configuration
# For production with SQLite - optimized for 10K users
import pathlib
project_root = pathlib.Path(__file__).parent.parent
SQLITE_DATABASE_URL = f"sqlite:///{project_root}/test.db"

# Use SQLite by default (production-ready with optimizations)
SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", SQLITE_DATABASE_URL)

print(f"📦 Using database: {'PostgreSQL' if 'postgresql' in SQLALCHEMY_DATABASE_URL else 'SQLite (Production-Optimized)'}")

# Create engine with appropriate settings
if "sqlite" in SQLALCHEMY_DATABASE_URL:
    # SQLite Production Configuration
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        connect_args={
            "check_same_thread": False,  # Allow multi-threading
            "timeout": 30,  # Wait up to 30s for locks
        },
        pool_size=10,  # Connection pool size
        max_overflow=20,  # Extra connections if needed
        pool_pre_ping=True,  # Verify connections are alive
    )
    
    # Apply SQLite production optimizations
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        # WAL mode - allows concurrent reads during writes
        cursor.execute("PRAGMA journal_mode=WAL")
        # Faster writes (slightly less safe, but modern SSDs handle this)
        cursor.execute("PRAGMA synchronous=NORMAL")
        # Store temp tables in memory
        cursor.execute("PRAGMA temp_store=MEMORY")
        # 64MB cache for better read performance
        cursor.execute("PRAGMA cache_size=-64000")
        # Enable memory-mapped I/O (256MB)
        cursor.execute("PRAGMA mmap_size=268435456")
        # Enforce foreign keys
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()
    
    print("✅ SQLite optimized for production (WAL mode, 64MB cache)")
else:
    # PostgreSQL Configuration
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        pool_size=5,
        max_overflow=10,
        pool_timeout=30,
        pool_recycle=1800,
        pool_pre_ping=True,
    )
    print("✅ PostgreSQL connection configured")

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    """Database dependency for FastAPI routes"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def init_db():
    """Initialize database tables"""
    import models
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created/verified")
