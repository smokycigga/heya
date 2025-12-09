import database, models

db = database.SessionLocal()

# Check total questions
total = db.query(models.Question).count()
print(f"Total questions in DB: {total}")

# Get sample questions with their subjects
samples = db.query(models.Question).limit(10).all()
print("\nSample questions and their subjects:")
for q in samples:
    print(f"  ID: {q.id}, Subject: '{q.subject}', Topic: '{q.topic}'")

# Count by subject
from sqlalchemy import func as sql_func
subject_counts = db.query(
    models.Question.subject, 
    sql_func.count(models.Question.id)
).group_by(models.Question.subject).all()

print("\nQuestions per subject:")
for subject, count in subject_counts:
    print(f"  {subject}: {count}")

db.close()
