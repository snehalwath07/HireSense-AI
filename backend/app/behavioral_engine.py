import re
import random
from app.models import db, BehavioralQuestion, BehavioralAnswer, InterviewQuestion, InterviewAnswer, ConversationMemory

# Behavioral question banks by situational HR category
BEHAVIORAL_BANK = {
    "Leadership": [
        "Tell me about a time when you had to take charge of a project or guide a team member who was struggling.",
        "How do you delegate tasks when managing a project, and how do you ensure team members remain motivated?",
        "Describe a situation where you had to persuade others to adopt your viewpoint on a key engineering decision."
    ],
    "Conflict Resolution": [
        "Describe a time when you had a disagreement with a colleague or team lead. How did you handle it and what was the outcome?",
        "How do you handle working with someone whose work style is completely different from yours?",
        "Tell me about a time when a team project faced a deadlock due to differing opinions. How did you resolve the conflict?"
    ],
    "Teamwork & Cooperation": [
        "Give me an example of a successful team project you worked on. What was your role and how did you collaborate?",
        "Tell me about a time when you had to work with a difficult team member. How did you maintain a professional relationship?",
        "How do you handle a situation where a teammate is not pulling their weight on a critical task?"
    ],
    "Pressure Handling & Adaptability": [
        "Describe a situation where you had to work under tight deadlines or changing requirements. How did you manage your stress?",
        "Tell me about a time when a project direction changed midway. How did you adapt your workflow?",
        "How do you prioritize your tasks when you have multiple high-priority deliverables due simultaneously?"
    ],
    "Strengths & Failures": [
        "What do you consider your greatest professional success, and what did you learn from it?",
        "Tell me about a time when you made a mistake or faced a failure. How did you handle it and what did you learn?",
        "What is one technical or professional weakness you are currently working to improve, and what steps are you taking?"
    ]
}

FILLER_WORDS = ["um", "ah", "like", "basically", "you know", "actually", "sort of", "kind of"]
OFFENSIVE_WORDS = ["stupid", "idiot", "dumb", "hate", "shit", "fuck", "hell", "crap", "nonsense"]

def initialize_behavioral_interview(session, resume_analysis):
    """
    Initializes the Behavioral & HR round.
    Pulls candidate name and role details dynamically to construct a professional welcome speech.
    Yields the first question.
    """
    cand_name = "Candidate"
    if resume_analysis and resume_analysis.get('candidate_name'):
        cand_name = resume_analysis.get('candidate_name')

    role_name = session.job_role or "Software Engineer"
    intro_speech = (
        f"Welcome back, {cand_name}. This is Round 4: the Behavioral and HR Interview. "
        f"We will focus on your communication, teamwork, conflict resolution, and leadership skills. "
        f"If you're ready, let's start with a classic introductory question: "
        f"Could you tell me about yourself and walk me through your engineering background?"
    )

    first_question = BehavioralQuestion(
        interview_session_id=session.id,
        question_number=1,
        category="Introduction",
        question_text="Could you tell me about yourself and walk me through your engineering background?"
    )
    db.session.add(first_question)
    db.session.commit()

    return intro_speech, first_question.to_dict()


def evaluate_behavioral_answer(prev_question, answer_text):
    """
    Evaluates speech transcripts across respectfulness, vocabulary, grammar,
    speaking pace (WPM), confidence, and filler word densities.
    """
    if not answer_text or len(answer_text.strip()) == 0:
        return 0, 0, 0, 0, 0, 100.0, 50.0, 50.0

    ans_lower = answer_text.lower()
    words = ans_lower.split()
    word_count = len(words)

    # 1. Filler words check
    filler_count = 0
    for w in FILLER_WORDS:
        matches = re.findall(r'\b' + re.escape(w) + r'\b', ans_lower)
        filler_count += len(matches)

    # 2. Conduct & Professionalism
    offensive_count = 0
    for w in OFFENSIVE_WORDS:
        matches = re.findall(r'\b' + re.escape(w) + r'\b', ans_lower)
        offensive_count += len(matches)

    prof_score = 100.0 - (filler_count * 2) - (offensive_count * 20)
    prof_score = max(0.0, min(100.0, prof_score))

    # 3. Speaking Speed (simulated based on typical answers, target WPM 120-140)
    # Since we don't have audio duration directly, we simulate a realistic pacing
    # based on average speaking duration (typically 30-40 seconds for normal answers)
    simulated_duration_min = max(0.2, min(2.0, word_count / 130.0))
    wpm = int(word_count / simulated_duration_min)

    # 4. Confidence Score
    # Confidence drops on high fillers, short answers, or hesitations
    confidence = 100.0 - (filler_count * 4)
    if word_count < 15:
        confidence -= 20
    confidence = max(0.0, min(100.0, confidence))

    # 5. Grammar & Vocabulary range (rule-based heuristic)
    # Scans for rich verbs, conjunctions, and vocabulary complexity indicators
    conjunctions = ["however", "therefore", "although", "consequently", "furthermore", "meanwhile", "collaborated", "delegated", "facilitated"]
    rich_words = [w for w in conjunctions if w in ans_lower]
    
    vocab_score = 50.0 + (len(rich_words) * 10)
    vocab_score = max(0.0, min(100.0, vocab_score))
    
    grammar_score = 100.0 - (filler_count * 2)
    if word_count < 8:
        grammar_score -= 15
    grammar_score = max(0.0, min(100.0, grammar_score))

    # 6. Communication & Behavior scores
    # Behavior looks for teamwork / positive indicators
    team_keywords = ["team", "we", "collaborate", "share", "together", "partner", "listen", "compromise"]
    team_matches = [w for w in team_keywords if w in ans_lower]
    
    behavior_score = 60.0 + (len(team_matches) * 8)
    behavior_score = max(0.0, min(100.0, behavior_score))

    # Communication score: composite of grammar, vocab, and lack of fillers
    comm_score = (grammar_score + vocab_score + confidence) / 3.0
    comm_score = round(comm_score, 1)

    return (
        round(prof_score, 1),
        round(behavior_score, 1),
        round(comm_score, 1),
        wpm,
        filler_count,
        round(confidence, 1),
        round(grammar_score, 1),
        round(vocab_score, 1)
    )


def generate_next_behavioral_question(session, prev_question, eval_score, prev_answer_text):
    """
    Generates the next logical HR question or STAR-method follow-up.
    - Connects questions to memory tokens from previous Technical Interview answers.
    - Automatically structures follow-ups if answers are vague.
    """
    ans_lower = prev_answer_text.lower()
    next_num = prev_question.question_number + 1

    # 1. Clarification check (STAR method check: Situation, Task, Action, Result)
    # If the candidate answer lacks detail (less than 15 words) and it's not a repeat/rephrase
    if len(ans_lower.split()) < 15 and not any(kw in ans_lower for kw in ["repeat", "rephrase", "understand"]):
        star_followups = [
            "What specific action did you take in that situation, and what was the final result?",
            "Could you explain the situation in more detail and what your specific task was?",
            "What challenges did you face during that process, and how did you resolve them?"
        ]
        return {
            "question_number": prev_question.question_number,
            "category": prev_question.category,
            "question_text": f"Can you expand on that? {random.choice(star_followups)}"
        }

    # 2. Check technical memory references to ask cross-round contextual questions
    # E.g. If they answered Flask/Docker in technical, link it to teamwork/conflicts
    tech_memories = ConversationMemory.query.filter_by(interview_session_id=session.id).all()
    if tech_memories and next_num == 3:
        mem = random.choice(tech_memories)
        tech_ref = f"In your Technical Interview, you mentioned using {mem.memory_key.upper()}."
        context_q = f"{tech_ref} When implementing this technology in your projects, did you face any differences of opinion or resistance from your team? How did you align the team?"
        return {
            "question_number": next_num,
            "category": "Conflict Resolution",
            "question_text": context_q
        }

    # 3. Pull from standard behavioral category rotation
    categories = ["Leadership", "Conflict Resolution", "Teamwork & Cooperation", "Pressure Handling & Adaptability", "Strengths & Failures"]
    cat = categories[(next_num - 1) % len(categories)]
    
    questions = BEHAVIORAL_BANK[cat]
    q_text = random.choice(questions)

    return {
        "question_number": next_num,
        "category": cat,
        "question_text": q_text
    }
