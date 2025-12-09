# Exam Patterns and Marking Schemes

EXAM_CONFIG = {
    "JEE Main": {
        "total_questions": 75,
        "subjects": {
            "Physics": 25,
            "Chemistry": 25,
            "Mathematics": 25
        },
        "marking_scheme": {
            "correct": 4,
            "incorrect": -1,
            "unattempted": 0
        }
    },
    "NEET": {
        "total_questions": 180,
        "subjects": {
            "Physics": 45,
            "Chemistry": 45,
            "Biology": 90
        },
        "marking_scheme": {
            "correct": 4,
            "incorrect": -1,
            "unattempted": 0
        }
    },
    "BITSAT": {
        "total_questions": 130,
        "subjects": {
            "Physics": 30,
            "Chemistry": 30,
            "Mathematics": 40,
            # English and Logical Reasoning might be missing in our dataset
            # We will handle this gracefully in the generator
            "English": 10,
            "Logical Reasoning": 20
        },
        "marking_scheme": {
            "correct": 3,
            "incorrect": -1,
            "unattempted": 0
        }
    },
    "JEE Advanced": {
        # Mock Pattern (Paper 1)
        "total_questions": 54,
        "subjects": {
            "Physics": 18,
            "Chemistry": 18,
            "Mathematics": 18
        },
        "marking_scheme": {
            "correct": 4,
            "incorrect": -2, # Higher penalty often
            "unattempted": 0
        }
    },
    "WBJEE": {
        "total_questions": 155,
        "subjects": {
            "Physics": 40,
            "Chemistry": 40,
            "Mathematics": 75
        },
        "marking_scheme": {
            "correct": 1,
            "incorrect": -0.25,
            "unattempted": 0
        }
    },
    "NDA": {
        # Mathematics Paper
        "total_questions": 120,
        "subjects": {
            "Mathematics": 120
        },
        "marking_scheme": {
            "correct": 2.5,
            "incorrect": -0.83,
            "unattempted": 0
        }
    }
}

def get_exam_config(exam_name: str):
    return EXAM_CONFIG.get(exam_name, EXAM_CONFIG["JEE Main"]) # Default to JEE Main
