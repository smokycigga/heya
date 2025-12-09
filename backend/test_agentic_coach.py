import asyncio
from agentic_coach import generate_coaching_advice, generate_multi_subject_coaching

async def test_coach():
    print("Testing Agentic Coach...")
    
    # Mock data
    user_stats = {
        "overall_accuracy": 65.0,
        "total_questions_attempted": 150,
        "average_skill_rating": 1200,
        "best_streak": 5,
        "strongest_topics": ["Electrostatics", "Modern Physics"]
    }
    
    recent_performance = {
        "score": 40,
        "correct": 10,
        "total": 20
    }
    
    weak_topics = ["Thermodynamics"]
    subject = "Physics"
    
    print("\n1. Testing Single Subject Advice (Physics)...")
    try:
        advice = await generate_coaching_advice(user_stats, recent_performance, weak_topics, subject)
        print("Success!")
        print(f"Greeting: {advice.get('greeting')}")
        print(f"Study Plan Items: {len(advice.get('study_plan', []))}")
    except Exception as e:
        print(f"Error: {e}")

    print("\n2. Testing Multi-Subject Advice...")
    subject_performance = {
        "Physics": {
            "attempted": 50,
            "correct": 30,
            "accuracy": 60.0,
            "weak_topics": ["Rotational Motion"],
            "strong_topics": ["Kinematics"]
        },
        "Chemistry": {
            "attempted": 40,
            "correct": 20,
            "accuracy": 50.0,
            "weak_topics": ["Thermodynamics"],
            "strong_topics": ["Atomic Structure"]
        }
    }
    
    try:
        multi_advice = await generate_multi_subject_coaching(subject_performance, recent_performance, user_stats)
        print("Success!")
        print(f"Multi-subject: {multi_advice.get('multi_subject')}")
        print(f"Greeting: {multi_advice.get('greeting')}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(test_coach())
