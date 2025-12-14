# Autonomous Agent Architecture - Level 3 & Beyond

## Context
We have achieved **Level 2 (Proactive Loop)**:
- Agent runs on a schedule.
- Agent analyzes user data.
- Agent generates tasks and content (Questions).

## Level 3: Multi-Agent Collaboration (The "Faculty" Model)
Instead of one "StudyDirector", we split responsibilities into specialized sub-agents that talk to each other.

### Proposed Agents:
1.  **The Analyst (Diagnostic Agent)**:
    -   *Role*: Deeply analyzes logs, time-per-question, and error patterns.
    -   *Output*: A detailed "Patient Report" JSON for the user.
    -   *Trigger*: Runs after every test submission.

2.  **The Curator (Content Agent)**:
    -   *Role*: Scours the database (and potentially external APIs) for the perfect resources.
    -   *Input*: "Patient Report" from Analyst.
    -   *Action*: Recommends specific YouTube videos (we have links in `agentic_coach.py`) or generates a "Reading List".

3.  **The Motivator (Coach Agent)**:
    -   *Role*: Manages user psychology.
    -   *Action*: Sends notifications/emails when streaks are at risk or after big wins. Checks if user is "stuck" on a plateau.

## Level 4: External Autonomy (Implemented)
- **The Researcher**: Proactively scans the database for content gaps.
- **Action**: Uses LLM to generate NEW questions (Level 4) to fill those gaps.
- **Result**: Self-healing knowledge base.

## Level 7: The "Socratic Tutor" (Agentic Dialogue)
- **Concept**: Real-time doubt resolution via a conversational AI.
- **Backend**: New `TutorAgent` that retains context of the specific difficult problem.
- **Frontend**: Chat interface integrated into the `SolutionView`.
- **Logic**: The agent is prompted specifically *not* to give the answer, but to ask leading questions.
- **Status**: Implemented.

## Level 5: Multi-Modal Generative Agents (Implemented)
- **Visual Reasoning**: Agents now generate SVG diagrams for Physics/Math questions.
- **Frontend**: `QuestionRenderer` upgraded to render generative diagrams dynamically.
- **Outcome**: A text-based system evolved into a multi-modal content factory.

### Implementation Plan (Level 3)
1.  **Refactor `StudyDirector`**: Break it down.
2.  **Event Bus**: Agents need to react to events (e.g., `TEST_SUBMITTED`), not just cron schedules.
3.  **Persistence**: Store agent decisions in a `AgentLogs` table so we can debug *why* the agent recommended X.

## Level 4: External Autonomy (The "Researcher")
-   Agent can **search the web** for new problems if the DB is stale.
-   Agent can **verify** its own generated answers using a symbolic math solver (Python `sympy`).

## Immediate Next Step (Level 3)
Let's implement the **Analyst + Curator** split. 
- `Analyst` computes the metrics.
- `Curator` uses them to build the daily plan.

## Level 6: The "Voice" of Bodh.ai (Implemented)
- **Concept**: Making the AI tangible and present.
- **Backend**: Curator Agent now authors a personal "Morning Briefing" script for each user.
- **Frontend**: Dashboard now features a "Listen to Coach" voice interface using Text-to-Speech.
- **Result**: The user feels like they have a real human coach talking to them.
