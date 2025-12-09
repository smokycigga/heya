"""
Advanced Personalization Engine v2.0
Implements:
1. Elo-based skill rating
2. Difficulty progression (Easy → Medium → Hard)
3. Spaced repetition (SM-2 algorithm)
4. Question deduplication
5. Streak tracking
"""

from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_
from datetime import datetime, timedelta
import models
import cache
import random
import math

# ============================================================================
# ELO RATING SYSTEM
# ============================================================================

def calculate_expected_score(user_rating: float, question_rating: float) -> float:
    """Calculate expected probability of user getting question correct"""
    return 1 / (1 + 10 ** ((question_rating - user_rating) / 400))

def update_elo_rating(current_rating: float, expected: float, actual: float, k_factor: float = 32) -> float:
    """Update Elo rating based on performance"""
    # actual = 1 for correct, 0 for incorrect
    return current_rating + k_factor * (actual - expected)

def get_difficulty_rating(difficulty: str) -> float:
    """Map difficulty string to Elo rating"""
    mapping = {
        "Easy": 800,
        "easy": 800,
        "Medium": 1000,
        "medium": 1000,
        "Hard": 1200,
        "hard": 1200,
        "Very Hard": 1400,
    }
    return mapping.get(difficulty, 1000)

# ============================================================================
# SPACED REPETITION (SM-2 Algorithm)
# ============================================================================

def calculate_next_review(quality: int, ease_factor: float, interval: int) -> tuple:
    """
    SM-2 Spaced Repetition Algorithm
    quality: 0-5 (0=complete failure, 5=perfect)
    Returns: (new_interval_days, new_ease_factor)
    """
    # Quality mapping from correct/incorrect
    # 5 = perfect, 4 = correct with hesitation, 3 = correct with difficulty
    # 2 = incorrect but close, 1 = incorrect, 0 = complete blackout
    
    if quality < 3:
        # Failed - reset interval
        new_interval = 1
        new_ease = max(1.3, ease_factor - 0.2)
    else:
        if interval == 0:
            new_interval = 1
        elif interval == 1:
            new_interval = 6
        else:
            new_interval = int(interval * ease_factor)
        
        # Update ease factor
        new_ease = ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
        new_ease = max(1.3, new_ease)  # Minimum ease factor
    
    return new_interval, new_ease

def get_quality_from_result(is_correct: bool, time_taken: int = None, streak: int = 0) -> int:
    """Convert result to quality score for SM-2"""
    if not is_correct:
        return 1  # Incorrect
    
    # Correct answer
    if streak >= 3:
        return 5  # Perfect - high streak
    elif time_taken and time_taken < 30:
        return 5  # Quick answer
    elif time_taken and time_taken > 120:
        return 3  # Slow but correct
    else:
        return 4  # Normal correct

# ============================================================================
# QUESTION HISTORY TRACKING
# ============================================================================

def record_question_attempt(db: Session, user_id: int, question_id: int, is_correct: bool):
    """Record that a user attempted a question"""
    history = db.query(models.UserQuestionHistory).filter(
        models.UserQuestionHistory.user_id == user_id,
        models.UserQuestionHistory.question_id == question_id
    ).first()
    
    if history:
        history.times_seen += 1
        if is_correct:
            history.times_correct += 1
        else:
            history.times_incorrect += 1
        history.last_result = is_correct
        history.last_seen_at = func.now()
    else:
        history = models.UserQuestionHistory(
            user_id=user_id,
            question_id=question_id,
            times_seen=1,
            times_correct=1 if is_correct else 0,
            times_incorrect=0 if is_correct else 1,
            last_result=is_correct
        )
        db.add(history)
    
    # Calculate next review time using SM-2
    quality = 4 if is_correct else 1
    ease = 2.5  # Default ease
    interval = history.times_correct if history else 1
    new_interval, _ = calculate_next_review(quality, ease, interval)
    history.next_review_at = datetime.now() + timedelta(days=new_interval)
    
    return history

def get_unseen_questions(db: Session, user_id: int, subject: str, limit: int = 100) -> list:
    """Get questions the user hasn't seen yet"""
    seen_ids_subquery = db.query(models.UserQuestionHistory.question_id).filter(
        models.UserQuestionHistory.user_id == user_id
    ).subquery()
    
    unseen = db.query(models.Question).filter(
        models.Question.subject == subject,
        ~models.Question.id.in_(seen_ids_subquery)
    ).order_by(func.random()).limit(limit).all()
    
    return unseen

def get_questions_due_for_review(db: Session, user_id: int, subject: str = None, limit: int = 20) -> list:
    """Get questions due for spaced repetition review"""
    now = datetime.now()
    
    query = db.query(models.UserQuestionHistory).filter(
        models.UserQuestionHistory.user_id == user_id,
        models.UserQuestionHistory.next_review_at <= now
    )
    
    due_history = query.order_by(models.UserQuestionHistory.next_review_at).limit(limit).all()
    
    # Fetch actual questions
    question_ids = [h.question_id for h in due_history]
    if not question_ids:
        return []
    
    questions = db.query(models.Question).filter(
        models.Question.id.in_(question_ids)
    )
    
    if subject:
        questions = questions.filter(models.Question.subject == subject)
    
    return questions.all()

# ============================================================================
# MASTERY UPDATE (Enhanced with Elo)
# ============================================================================

def update_mastery(db: Session, user_id: int, attempt_details: list):
    """
    Enhanced mastery update with:
    - Elo-based skill rating
    - Streak tracking
    - Difficulty progression
    - Spaced repetition scheduling
    """
    stats_map = {}  # {subject: {topic: {'correct': 0, 'total': 0, 'details': []}}}
    
    for detail in attempt_details:
        question_id = detail['question_id']
        is_correct = detail['is_correct']
        
        question = db.query(models.Question).filter(models.Question.id == question_id).first()
        if not question or not question.topic or not question.subject:
            continue
        
        topic = question.topic
        subject = question.subject
        
        if subject not in stats_map:
            stats_map[subject] = {}
        if topic not in stats_map[subject]:
            stats_map[subject][topic] = {'correct': 0, 'total': 0, 'details': []}
        
        stats_map[subject][topic]['total'] += 1
        if is_correct:
            stats_map[subject][topic]['correct'] += 1
        
        stats_map[subject][topic]['details'].append({
            'question': question,
            'is_correct': is_correct,
            'difficulty': question.difficulty
        })
        
        # Record in question history
        record_question_attempt(db, user_id, question_id, is_correct)
    
    # Update UserMastery for each topic
    for subject, topics in stats_map.items():
        cache.invalidate_mastery(user_id, subject)
        
        for topic, stats in topics.items():
            mastery = db.query(models.UserMastery).filter(
                models.UserMastery.user_id == user_id,
                models.UserMastery.subject == subject,
                models.UserMastery.topic == topic
            ).first()
            
            if not mastery:
                mastery = models.UserMastery(
                    user_id=user_id,
                    subject=subject,
                    topic=topic,
                    mastery_level=50.0,
                    skill_rating=1000.0,
                    current_difficulty="Easy"
                )
                db.add(mastery)
                db.flush()  # Get ID
            
            # Update Elo rating for each question
            for d in stats['details']:
                question = d['question']
                is_correct = d['is_correct']
                
                q_rating = question.difficulty_rating if question.difficulty_rating else get_difficulty_rating(question.difficulty)
                expected = calculate_expected_score(mastery.skill_rating, q_rating)
                actual = 1.0 if is_correct else 0.0
                
                # Update user skill rating
                mastery.skill_rating = update_elo_rating(mastery.skill_rating, expected, actual)
                
                # Update streak
                if is_correct:
                    mastery.current_streak += 1
                    mastery.best_streak = max(mastery.best_streak, mastery.current_streak)
                else:
                    mastery.current_streak = 0
            
            # Update counts
            mastery.questions_attempted += stats['total']
            mastery.questions_correct += stats['correct']
            
            # Calculate mastery level from accuracy
            if mastery.questions_attempted > 0:
                accuracy = (mastery.questions_correct / mastery.questions_attempted) * 100
                # Weighted average with recency
                mastery.mastery_level = (mastery.mastery_level * 0.3) + (accuracy * 0.7)
            
            # Update difficulty progression
            current_accuracy = (stats['correct'] / stats['total']) * 100 if stats['total'] > 0 else 0
            
            if current_accuracy >= 80:
                if mastery.current_difficulty == "Easy":
                    mastery.easy_mastered = True
                    if mastery.questions_attempted >= 5:
                        mastery.current_difficulty = "Medium"
                elif mastery.current_difficulty == "Medium":
                    mastery.medium_mastered = True
                    if mastery.questions_attempted >= 10:
                        mastery.current_difficulty = "Hard"
                elif mastery.current_difficulty == "Hard":
                    mastery.hard_mastered = True
            elif current_accuracy < 50:
                # Struggling - step down difficulty
                if mastery.current_difficulty == "Hard":
                    mastery.current_difficulty = "Medium"
                elif mastery.current_difficulty == "Medium":
                    mastery.current_difficulty = "Easy"
            
            # Spaced repetition scheduling
            quality = 4 if current_accuracy >= 70 else (3 if current_accuracy >= 50 else 1)
            new_interval, new_ease = calculate_next_review(
                quality, 
                mastery.ease_factor or 2.5, 
                mastery.review_interval_days or 1
            )
            mastery.review_interval_days = new_interval
            mastery.ease_factor = new_ease
            mastery.next_review_at = datetime.now() + timedelta(days=new_interval)
            mastery.last_practiced_at = func.now()
    
    db.commit()

# ============================================================================
# ADAPTIVE QUESTION SELECTION (The Main Algorithm)
# ============================================================================

def get_weak_topics(db: Session, user_id: int, subject: str = None, limit: int = 5) -> list:
    """Get weak topics based on skill rating and mastery level"""
    
    # Try cache first
    if subject:
        cached_data = cache.get_cached_mastery(user_id, subject)
        if cached_data:
            sorted_topics = sorted(cached_data.items(), key=lambda x: x[1])
            return [t[0] for t in sorted_topics[:limit]]
    
    query = db.query(models.UserMastery).filter(
        models.UserMastery.user_id == user_id
    )
    
    if subject:
        query = query.filter(models.UserMastery.subject == subject)
    
    # Order by skill rating (lower = weaker)
    weak_topics = query.order_by(models.UserMastery.skill_rating.asc()).limit(limit).all()
    
    # Update cache
    if subject and weak_topics:
        all_mastery = db.query(models.UserMastery).filter(
            models.UserMastery.user_id == user_id,
            models.UserMastery.subject == subject
        ).all()
        cache_data = {m.topic: m.skill_rating for m in all_mastery}
        cache.set_cached_mastery(user_id, subject, cache_data)
    
    return [wt.topic for wt in weak_topics]

def get_topics_due_for_review(db: Session, user_id: int, subject: str = None) -> list:
    """Get topics that are due for spaced repetition review"""
    now = datetime.now()
    
    query = db.query(models.UserMastery).filter(
        models.UserMastery.user_id == user_id,
        or_(
            models.UserMastery.next_review_at <= now,
            models.UserMastery.next_review_at == None
        )
    )
    
    if subject:
        query = query.filter(models.UserMastery.subject == subject)
    
    return [m.topic for m in query.all()]

def get_adaptive_questions(db: Session, user_id: int, subject: str, num_questions: int) -> list:
    """
    Advanced Adaptive Question Selection
    
    Strategy:
    1. 30% - Spaced repetition (questions due for review)
    2. 35% - Weak topics at appropriate difficulty
    3. 20% - Unseen questions (exploration)
    4. 15% - Mixed reinforcement
    
    With deduplication and difficulty progression
    """
    questions = []
    used_question_ids = set()
    
    # Get user's mastery data
    user_mastery = {m.topic: m for m in db.query(models.UserMastery).filter(
        models.UserMastery.user_id == user_id,
        models.UserMastery.subject == subject
    ).all()}
    
    # -------------------------
    # 1. SPACED REPETITION (30%)
    # -------------------------
    num_review = int(num_questions * 0.30)
    review_questions = get_questions_due_for_review(db, user_id, subject, limit=num_review * 2)
    
    for q in review_questions[:num_review]:
        if q.id not in used_question_ids:
            questions.append(q)
            used_question_ids.add(q.id)
    
    # -------------------------
    # 2. WEAK TOPICS WITH DIFFICULTY PROGRESSION (35%)
    # -------------------------
    num_weak = int(num_questions * 0.35)
    weak_topics = get_weak_topics(db, user_id, subject=subject, limit=5)
    
    for topic in weak_topics:
        if len(questions) >= num_review + num_weak:
            break
        
        # Get appropriate difficulty for this topic
        mastery = user_mastery.get(topic)
        target_difficulty = mastery.current_difficulty if mastery else "Easy"
        
        # Query questions at target difficulty, excluding seen
        topic_qs = db.query(models.Question).filter(
            models.Question.subject == subject,
            models.Question.topic == topic,
            models.Question.difficulty == target_difficulty,
            ~models.Question.id.in_(used_question_ids)
        ).order_by(func.random()).limit(5).all()
        
        # If not enough at target difficulty, include adjacent difficulties
        if len(topic_qs) < 3:
            fallback_qs = db.query(models.Question).filter(
                models.Question.subject == subject,
                models.Question.topic == topic,
                ~models.Question.id.in_(used_question_ids)
            ).order_by(func.random()).limit(5).all()
            topic_qs.extend(fallback_qs)
        
        for q in topic_qs:
            if q.id not in used_question_ids:
                questions.append(q)
                used_question_ids.add(q.id)
                if len(questions) >= num_review + num_weak:
                    break
    
    # -------------------------
    # 3. UNSEEN QUESTIONS (20%)
    # -------------------------
    num_unseen = int(num_questions * 0.20)
    unseen_qs = get_unseen_questions(db, user_id, subject, limit=num_unseen * 2)
    
    for q in unseen_qs[:num_unseen]:
        if q.id not in used_question_ids:
            questions.append(q)
            used_question_ids.add(q.id)
    
    # -------------------------
    # 4. FILL REMAINING (Random)
    # -------------------------
    remaining = num_questions - len(questions)
    if remaining > 0:
        random_qs = db.query(models.Question).filter(
            models.Question.subject == subject,
            ~models.Question.id.in_(used_question_ids)
        ).order_by(func.random()).limit(remaining).all()
        
        for q in random_qs:
            if q.id not in used_question_ids:
                questions.append(q)
                used_question_ids.add(q.id)
    
    # Shuffle to mix question types
    random.shuffle(questions)
    
    return questions[:num_questions]

# ============================================================================
# ANALYTICS HELPERS
# ============================================================================

def get_user_stats(db: Session, user_id: int) -> dict:
    """Get comprehensive user learning statistics"""
    mastery_records = db.query(models.UserMastery).filter(
        models.UserMastery.user_id == user_id
    ).all()
    
    if not mastery_records:
        return {"status": "new_user", "topics_practiced": 0}
    
    total_attempted = sum(m.questions_attempted for m in mastery_records)
    total_correct = sum(m.questions_correct for m in mastery_records)
    avg_skill = sum(m.skill_rating for m in mastery_records) / len(mastery_records)
    
    # Find strongest and weakest
    sorted_by_skill = sorted(mastery_records, key=lambda m: m.skill_rating)
    
    return {
        "topics_practiced": len(mastery_records),
        "total_questions_attempted": total_attempted,
        "total_correct": total_correct,
        "overall_accuracy": (total_correct / total_attempted * 100) if total_attempted > 0 else 0,
        "average_skill_rating": round(avg_skill, 1),
        "weakest_topics": [m.topic for m in sorted_by_skill[:3]],
        "strongest_topics": [m.topic for m in sorted_by_skill[-3:]],
        "best_streak": max((m.best_streak for m in mastery_records), default=0)
    }
