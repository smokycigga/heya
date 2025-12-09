from backend.database import engine
from sqlalchemy import inspect

def check_indexes():
    inspector = inspect(engine)
    indexes = inspector.get_indexes("questions")
    print("Indexes on 'questions' table:")
    for index in indexes:
        print(f"- {index['name']}: {index['column_names']}")

if __name__ == "__main__":
    check_indexes()
