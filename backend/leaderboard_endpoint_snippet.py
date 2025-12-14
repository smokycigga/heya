
@app.get("/api/leaderboard")
def get_leaderboard(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Returns the top 10 users based on total test scores.
    """
    # 1. Calculate total score for each user
    # Subquery or join to get sum of scores
    leaderboard_data = db.query(
        models.User.id,
        models.User.full_name,
        models.User.email,
        func.sum(models.TestAttempt.score).label("total_score"),
        func.sum(models.TestAttempt.total_questions).label("questions_attempted") # simple proxy for time/effort
    ).outerjoin(models.TestAttempt, models.User.id == models.TestAttempt.user_id)\
    .group_by(models.User.id)\
    .order_by(desc("total_score"))\
    .limit(10).all()
    
    result = []
    current_user_rank = -1
    
    for idx, row in enumerate(leaderboard_data):
        rank = idx + 1
        name = row.full_name if row.full_name else row.email.split('@')[0]
        score = int(row.total_score) if row.total_score else 0
        
        # Calculate time (proxy: 2 mins per question attempted)
        questions = row.questions_attempted if row.questions_attempted else 0
        minutes = questions * 2
        hours = minutes // 60
        mins = minutes % 60
        time_str = f"{hours}h {mins}m"
        
        # Simple deterministic avatar based on id
        avatars = ['🐸', '🧙‍♂️', '🚀', '🐱', '🐶', '🦊', '🦁', '🐯', '🐨', '🐼']
        avatar = avatars[row.id % len(avatars)]
        
        entry = {
            "id": row.id,
            "name": f"@{name.replace(' ', '_').lower()}",
            "score": score,
            "time": time_str,
            "rank": rank,
            "avatar": avatar
        }
        result.append(entry)
        
        if row.id == current_user.id:
            current_user_rank = rank

    # If current user is not in top 10, fetch their stats separately
    user_in_top_10 = any(r['id'] == current_user.id for r in result)
    if not user_in_top_10:
        user_stats = db.query(
            func.sum(models.TestAttempt.score).label("total_score"),
            func.sum(models.TestAttempt.total_questions).label("questions_attempted")
        ).filter(models.TestAttempt.user_id == current_user.id).first()
        
        my_score = int(user_stats.total_score) if user_stats.total_score else 0
        my_questions = user_stats.questions_attempted if user_stats.questions_attempted else 0
        
        # Determine rank (count users with higher score)
        better_users = db.query(func.count(models.User.id))\
            .join(models.TestAttempt)\
            .group_by(models.User.id)\
            .having(func.sum(models.TestAttempt.score) > my_score)\
            .count() # This count might be tricky with group_by, let's simplify
            
        # Simplification: just query count of users with higher score using a subquery is complex in pure sqlalchemy quickly.
        # Let's simple count:
        # Actually, simpler logic:
        # We need the rank.
        my_rank = better_users + 1
        
        minutes = my_questions * 2
        hours = minutes // 60
        mins = minutes % 60
        time_str = f"{hours}h {mins}m"
        
        name = current_user.full_name if current_user.full_name else current_user.email.split('@')[0]
        avatar = avatars[current_user.id % len(avatars)]
        
        result.append({
            "id": current_user.id,
            "name": "You",
            "score": my_score,
            "time": time_str,
            "rank": my_rank,
            "avatar": avatar
        })
    else:
        # Mark the "You" row
        for r in result:
            if r['id'] == current_user.id:
                r['name'] = "You"

    return result
