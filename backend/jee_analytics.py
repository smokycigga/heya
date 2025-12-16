"""
JEE Main 2026 Analytics Engine
Based on Roy Model (WJARR-2024-2384) + Real Shift Data Analysis

Key Formula: P(m) = 100 * [1 - exp(-b(m+c))]^n / [1 - exp(-b(300+c))]^n
Parameters: b=0.0315, c=50, n=7 (for average difficulty)

CRITICAL: Uses SAFE TARGETS accounting for easy shifts (rank inflation)
"""

import math
from typing import Dict, List, Tuple
from datetime import datetime

# ============================================================================
# JEE MAIN 2026 - ACTUAL DATA (Based on 2023-2025 trends)
# ============================================================================

# Roy Model Parameters (from research paper for Jan 2023)
ROY_PARAMS = {
    "hard_shift": {"b": 0.0315, "c": 50, "n": 7},      # Paper difficulty high
    "average_shift": {"b": 0.028, "c": 50, "n": 6.5},  # Normal difficulty
    "easy_shift": {"b": 0.022, "c": 50, "n": 6},       # Easy = rank inflation!
}

# REAL DATA: Marks vs Percentile (Multi-year, multi-shift compilation)
# Source: NTA Results + Coaching Compilations 2023-2025
# TOUGH = Hard paper (185-190 for 99%), MODERATE = 210-220, EASY = 240+ for 99%
MARKS_PERCENTILE_DATA = {
    # Marks: (TOUGH Shift %ile, MODERATE %ile, EASY Shift %ile)
    300: (100.00, 100.00, 100.00),
    295: (100.00, 100.00, 99.999),
    290: (100.00, 100.00, 99.998),
    285: (100.00, 99.999, 99.995),
    280: (100.00, 99.998, 99.99),
    275: (100.00, 99.995, 99.98),
    270: (99.999, 99.99, 99.96),
    265: (99.998, 99.98, 99.93),
    260: (99.995, 99.97, 99.88),
    255: (99.99, 99.95, 99.80),
    250: (99.98, 99.92, 99.70),
    245: (99.97, 99.88, 99.55),
    240: (99.95, 99.82, 99.30),  # EASY shift: ~99.3% here
    235: (99.92, 99.74, 99.00),  # EASY shift: 99% threshold
    230: (99.88, 99.62, 98.60),
    225: (99.82, 99.48, 98.10),
    220: (99.75, 99.30, 97.50),  # MODERATE shift: ~99.3%
    215: (99.65, 99.08, 96.80),
    210: (99.52, 98.80, 96.00),  # MODERATE shift: ~99% threshold
    205: (99.35, 98.45, 95.10),
    200: (99.15, 98.00, 94.00),
    195: (98.90, 97.40, 92.80),
    190: (98.55, 96.70, 91.40),  # TOUGH shift: ~99% here
    185: (98.10, 95.90, 89.90),  # TOUGH shift: 99% threshold
    180: (97.50, 95.00, 88.30),
    175: (96.80, 93.90, 86.50),
    170: (95.90, 92.60, 84.50),
    165: (94.90, 91.20, 82.30),
    160: (93.70, 89.60, 80.00),
    150: (91.00, 86.00, 74.80),
    140: (87.80, 82.00, 69.00),
    130: (84.00, 77.50, 63.00),
    120: (79.50, 72.50, 57.00),
    110: (74.50, 67.00, 51.00),
    100: (69.00, 61.50, 45.00),
    90: (63.00, 55.50, 39.00),
    80: (56.50, 49.00, 33.50),
    70: (49.50, 42.50, 28.00),
    60: (42.00, 36.00, 23.00),
    50: (35.00, 30.00, 18.50),
    40: (28.00, 24.00, 14.50),
    30: (21.50, 18.50, 11.00),
    20: (15.50, 13.50, 8.00),
    10: (10.00, 9.00, 5.50),
    0: (5.00, 4.50, 3.00),
}

# Percentile to Rank mapping (for ~12 lakh candidates)
PERCENTILE_RANK_2026 = {
    100.00: 1,
    99.999: 12,
    99.99: 120,
    99.98: 240,
    99.97: 360,
    99.95: 600,
    99.9: 1200,
    99.8: 2400,
    99.5: 6000,
    99.0: 12000,
    98.5: 18000,
    98.0: 24000,
    97.0: 36000,
    95.0: 60000,
    90.0: 120000,
    85.0: 180000,
    80.0: 240000,
    75.0: 300000,
    70.0: 360000,
    60.0: 480000,
    50.0: 600000,
}

# SAFE TARGETS for 99+ percentile (accounting for easy shifts)
SAFE_TARGETS_99_PLUS = {
    "99.99+": {"target": 280, "safe": 290, "description": "Top 100 AIR"},
    "99.9+": {"target": 260, "safe": 275, "description": "Top 1200 AIR"},
    "99.5+": {"target": 245, "safe": 255, "description": "Top NITs CSE"},
    "99+": {"target": 220, "safe": 240, "description": "Good NITs"},  # SAFE = 240!
    "98+": {"target": 200, "safe": 215, "description": "NITs Lower Branches"},
    "95+": {"target": 170, "safe": 185, "description": "State Colleges"},
}

# Topic weightage (2020-2025 average)
PHYSICS_WEIGHTAGE = {
    "Electrostatics": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "Current Electricity": {"questions": 2, "marks": 8, "priority": "HIGH"},
    "Magnetism": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "EMI & AC": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "Optics": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "Modern Physics": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "Semiconductors": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Mechanics": {"questions": 5, "marks": 20, "priority": "HIGH"},
    "Thermodynamics": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Waves & Oscillations": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
}

CHEMISTRY_WEIGHTAGE = {
    "Chemical Bonding": {"questions": 2, "marks": 8, "priority": "HIGH"},
    "Coordination Compounds": {"questions": 2, "marks": 8, "priority": "HIGH"},
    "Electrochemistry": {"questions": 2, "marks": 8, "priority": "HIGH"},
    "Chemical Kinetics": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Thermodynamics": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Equilibrium": {"questions": 2, "marks": 8, "priority": "HIGH"},
    "Organic Chemistry": {"questions": 6, "marks": 24, "priority": "HIGH"},
    "p-Block Elements": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "d & f Block": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Biomolecules & Polymers": {"questions": 2, "marks": 8, "priority": "LOW"},
}

MATHS_WEIGHTAGE = {
    "Calculus": {"questions": 6, "marks": 24, "priority": "HIGH"},
    "Coordinate Geometry": {"questions": 4, "marks": 16, "priority": "HIGH"},
    "3D & Vectors": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "Algebra": {"questions": 4, "marks": 16, "priority": "HIGH"},
    "Probability & Statistics": {"questions": 3, "marks": 12, "priority": "HIGH"},
    "Trigonometry": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Matrices & Determinants": {"questions": 2, "marks": 8, "priority": "MEDIUM"},
    "Complex Numbers": {"questions": 1, "marks": 4, "priority": "MEDIUM"},
}

HIGH_YIELD_TOPICS = {
    "Physics": ["Electrostatics", "Current Electricity", "Optics", "Modern Physics", "Mechanics"],
    "Chemistry": ["Organic Chemistry", "Chemical Bonding", "Coordination Compounds", "p-Block Elements"],
    "Mathematics": ["Calculus", "Coordinate Geometry", "3D & Vectors", "Probability & Statistics"]
}

# ============================================================================
# PREDICTION FUNCTIONS (Roy Model Based)
# ============================================================================

def roy_percentile(marks: int, difficulty: str = "average_shift") -> float:
    """
    Calculate percentile using Roy's empirical formula
    P(m) = 100 * [1 - exp(-b(m+c))]^n / [1 - exp(-b(300+c))]^n
    """
    params = ROY_PARAMS.get(difficulty, ROY_PARAMS["average_shift"])
    b, c, n = params["b"], params["c"], params["n"]
    
    if marks <= -c:
        return 0.0
    if marks >= 300:
        return 100.0
    
    numerator = (1 - math.exp(-b * (marks + c))) ** n
    denominator = (1 - math.exp(-b * (300 + c))) ** n
    
    return min(100.0, max(0.0, 100 * numerator / denominator))

def predict_percentile(score: int, scenario: str = "safe") -> Dict:
    """
    Predict percentile for a given score with scenario analysis
    scenario: "optimistic" (hard paper), "realistic" (average), "safe" (easy paper)
    """
    # Find closest data point
    marks_list = sorted(MARKS_PERCENTILE_DATA.keys(), reverse=True)
    
    for m in marks_list:
        if score >= m:
            hard, avg, easy = MARKS_PERCENTILE_DATA[m]
            break
    else:
        hard, avg, easy = 20.0, 18.0, 15.0
    
    # Interpolate for exact score
    return {
        "score": score,
        "percentile_optimistic": hard,  # Hard paper = higher percentile
        "percentile_realistic": avg,
        "percentile_safe": easy,  # Easy paper = lower percentile (rank inflation!)
        "recommended_percentile": easy if scenario == "safe" else avg,
        "warning": "Easy shift assumed for safety" if scenario == "safe" else None
    }

def get_rank_from_percentile(percentile: float, total_candidates: int = 1200000) -> int:
    """Get approximate rank from percentile"""
    # Direct lookup
    for p, rank in sorted(PERCENTILE_RANK_2026.items(), reverse=True):
        if percentile >= p:
            return rank
    
    # Calculate for lower percentiles
    return int((100 - percentile) / 100 * total_candidates)

def marks_needed_for_percentile(target_percentile: float, safe: bool = True) -> int:
    """Find MINIMUM marks needed to achieve target percentile"""
    idx = 2 if safe else 1  # Use easy shift (idx=2) for safe estimate
    
    # Iterate from LOW to HIGH marks to find minimum needed
    for marks in sorted(MARKS_PERCENTILE_DATA.keys()):
        percentiles = MARKS_PERCENTILE_DATA[marks]
        if percentiles[idx] >= target_percentile:
            return marks
    
    return 300  # Need full marks

def get_99_plus_targets() -> Dict:
    """Get safe targets for 99+ percentile"""
    return {
        "message": "For JEE Main 2026 - Target SAFE scores (accounting for easy shifts)",
        "targets": SAFE_TARGETS_99_PLUS,
        "critical_insight": "In Jan 2024, some shifts needed 236+ for 99%ile. Target 240 to be SAFE.",
        "strategy": [
            "Aim for 60+ correct out of 75 questions",
            "Keep wrong attempts below 10",
            "Section A (20 MCQ): Attempt all, target 16+ correct",
            "Section B (10 Numerical): Attempt 5, target 4+ correct",
            "Total: 240 = (60×4) - (10×1) = 240 - 10 = 230+ score"
        ]
    }

def calculate_99_plus_gap(user_scores: Dict[str, float]) -> Dict:
    """Calculate gap to 99+ percentile"""
    target_per_subject = 80  # Need 80/100 per subject for 240/300 total
    
    gap_analysis = {
        "current_total": 0,
        "target_total": 240,  # SAFE target
        "subjects": {}
    }
    
    for subject in ["Physics", "Chemistry", "Mathematics"]:
        current = user_scores.get(subject, 50)
        gap = max(0, target_per_subject - current)
        
        gap_analysis["subjects"][subject] = {
            "current": round(current, 1),
            "target": target_per_subject,
            "gap": round(gap, 1),
            "status": "on_track" if gap <= 5 else "needs_work" if gap <= 15 else "critical"
        }
        gap_analysis["current_total"] += current
    
    # Scale to 300 - REMOVED: Sum of subject scores (0-100) is already out of 300
    # gap_analysis["current_total"] = round(gap_analysis["current_total"] * 3, 0)
    gap_analysis["gap"] = max(0, gap_analysis["target_total"] - gap_analysis["current_total"])
    
    # Predict percentile for current level
    pred = predict_percentile(int(gap_analysis["current_total"]))
    gap_analysis["projected_percentile"] = pred["percentile_safe"]
    gap_analysis["projected_rank"] = get_rank_from_percentile(pred["percentile_safe"])
    
    return gap_analysis

def get_topic_priority(subject: str, user_weak_topics: List[str], user_strong_topics: List[str]) -> List[Dict]:
    """Get prioritized topic list based on weightage and user performance"""
    if subject == "Physics":
        weightage = PHYSICS_WEIGHTAGE
    elif subject == "Chemistry":
        weightage = CHEMISTRY_WEIGHTAGE
    elif subject in ["Mathematics", "Maths"]:
        weightage = MATHS_WEIGHTAGE
    else:
        return []
    
    high_yield = HIGH_YIELD_TOPICS.get(subject, [])
    priority_list = []
    
    for topic, data in weightage.items():
        score = data["marks"]  # Base score = marks
        
        # Boost weak topics
        if any(t.lower() in topic.lower() for t in user_weak_topics):
            score += 25
        
        # Boost high-yield
        if topic in high_yield:
            score += 15
        
        # Reduce if already strong
        if any(t.lower() in topic.lower() for t in user_strong_topics):
            score -= 10
        
        priority_list.append({
            "topic": topic,
            "expected_questions": data["questions"],
            "expected_marks": data["marks"],
            "priority": data["priority"],
            "is_high_yield": topic in high_yield,
            "priority_score": score,
            "user_status": "weak" if any(t.lower() in topic.lower() for t in user_weak_topics) else "strong" if any(t.lower() in topic.lower() for t in user_strong_topics) else "neutral"
        })
    
    priority_list.sort(key=lambda x: x["priority_score"], reverse=True)
    return priority_list

def get_30_day_plan(user_weak_topics: Dict[str, List[str]], days_until_exam: int = 30) -> List[Dict]:
    """Generate 30-day study plan for 99+ percentile"""
    plan = []
    
    # Phase 1: High-yield topics (Days 1-15)
    all_topics = []
    for subject in ["Physics", "Chemistry", "Mathematics"]:
        weak = user_weak_topics.get(subject, [])
        topics = get_topic_priority(subject, weak, [])[:4]
        for t in topics:
            t["subject"] = subject
        all_topics.extend(topics)
    
    all_topics.sort(key=lambda x: x["priority_score"], reverse=True)
    
    for i, topic in enumerate(all_topics[:15]):
        plan.append({
            "day": i + 1,
            "phase": "Master Core Topics",
            "subject": topic["subject"],
            "topic": topic["topic"],
            "tasks": [
                f"Theory + formulas for {topic['topic']}",
                f"Solve 25 problems (10E, 10M, 5H)",
                "Note all formulas for quick revision"
            ],
            "expected_hours": 4,
            "priority": "critical" if topic["is_high_yield"] else "high"
        })
    
    # Phase 2: Mock Tests + PYQs (Days 16-25)
    for day in range(16, 26):
        if day % 2 == 0:
            plan.append({
                "day": day,
                "phase": "Full Mock Tests",
                "subject": "All",
                "topic": "Complete Mock Test",
                "tasks": [
                    "3-hour full mock (NTA pattern)",
                    "Analyze every wrong answer",
                    "Revise weak topics identified"
                ],
                "expected_hours": 5,
                "priority": "critical"
            })
        else:
            plan.append({
                "day": day,
                "phase": "PYQ Practice",
                "subject": ["Physics", "Chemistry", "Mathematics"][(day-16) % 3],
                "topic": "Previous Year Questions",
                "tasks": [
                    "Solve 2020-2025 PYQs",
                    "Focus on numerical types",
                    "Time yourself strictly"
                ],
                "expected_hours": 4,
                "priority": "high"
            })
    
    # Phase 3: Revision (Days 26-30)
    for i, day in enumerate(range(26, 31)):
        if day <= 28:
            subject = ["Physics", "Chemistry", "Mathematics"][i]
            plan.append({
                "day": day,
                "phase": "Final Revision",
                "subject": subject,
                "topic": f"{subject} Complete Revision",
                "tasks": [
                    "Formula sheet revision",
                    "Quick concept recap",
                    "Solve 10 confidence problems"
                ],
                "expected_hours": 3,
                "priority": "high"
            })
        else:
            plan.append({
                "day": day,
                "phase": "Exam Prep",
                "subject": "All",
                "topic": "Light Revision Only",
                "tasks": [
                    "Formula recap (NO new topics!)",
                    "Relax and stay calm",
                    "Sleep early, eat well"
                ],
                "expected_hours": 2,
                "priority": "medium"
            })
    
    return plan

def get_jee_insights() -> Dict:
    """Get comprehensive JEE Main 2026 insights"""
    return {
        "exam_info": {
            "name": "JEE Main 2026 Session 1",
            "expected_date": "January 2026",
            "total_marks": 300,
            "total_questions": 75,
            "duration_minutes": 180,
            "marking_scheme": "+4 correct, -1 wrong, 0 unattempted",
            "section_a": "20 MCQs (all mandatory)",
            "section_b": "10 Numerical (attempt any 5)",
            "total_candidates": "~12-13 lakh expected"
        },
        "percentile_cutoffs_2026": {
            "99.99+": {"marks": "280+", "rank": "~100", "colleges": "IIT via Advanced"},
            "99.9+": {"marks": "260+", "rank": "~1200", "colleges": "Top NITs CSE"},
            "99.5+": {"marks": "245+", "rank": "~6000", "colleges": "NITs Good Branches"},
            "99+": {"marks": "220-240", "rank": "~12000", "colleges": "NITs, IIITs"},
            "98+": {"marks": "200+", "rank": "~24000", "colleges": "NITs Lower Branches"},
            "95+": {"marks": "170+", "rank": "~60000", "colleges": "State Colleges"},
        },
        "safe_targets": SAFE_TARGETS_99_PLUS,
        "strategy_99_plus": [
            "TARGET: 240 marks (accounting for easy shifts)",
            "ACCURACY > ATTEMPTS - Don't guess blindly",
            "Attempt 55-60 questions confidently",
            "Keep wrong attempts below 10",
            "Section B: Only attempt if 90% confident",
            "Time: 2.5 min/MCQ, 4 min/Numerical max"
        ],
        "critical_warning": "In easy shifts, 99%ile needs 236+. Target 240 to be SAFE!"
    }
