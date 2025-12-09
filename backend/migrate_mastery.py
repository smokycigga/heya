from sqlalchemy import text
from backend.database import engine, Base
from backend.models import UserMastery

def migrate():
    print("Dropping UserMastery table...")
    # Drop the table
    UserMastery.__table__.drop(engine, checkfirst=True)
    
    print("Recreating UserMastery table...")
    # Create the table
    UserMastery.__table__.create(engine)
    
    print("Migration complete!")

if __name__ == "__main__":
    migrate()
