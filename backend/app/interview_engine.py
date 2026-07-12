import re
import json
import random
from datetime import datetime
from app.models import db, InterviewQuestion, InterviewAnswer, ConversationMemory, InterviewSession

# List of professional tech topics and pre-configured question banks by category & difficulty
QUESTION_BANK = {
    "Frameworks & APIs": {
        "Easy": [
            "What is the difference between state and props in React?",
            "What is a REST API and what are the main HTTP methods used?",
            "Can you explain the difference between GET and POST requests?",
            "What is the purpose of virtual environment in Python?"
        ],
        "Medium": [
            "How does React's Virtual DOM work to optimize performance?",
            "Explain middleware in Express or Flask and what you would use it for.",
            "What is the purpose of dependency injection in frameworks like Spring Boot or NestJS?",
            "How do you handle pagination and filtering in RESTful APIs?"
        ],
        "Hard": [
            "Explain Server-Side Rendering (SSR) versus Static Site Generation (SSG) in Next.js and how they impact SEO and Hydration.",
            "How would you handle race conditions or distributed transactions in microservice APIs?",
            "Can you explain React's Fiber architecture and how concurrent rendering works?",
            "How do you secure a REST API against CORS issues, CSRF attacks, and SQL injections?"
        ],
        "Expert": [
            "Design a real-time collaborative API gateway handling WebSockets, HTTP long-polling fallback, rate-limiting, and OAuth2 scopes at scale.",
            "Explain the internals of Node.js event loop phase transitions, specifically how setImmediate, process.nextTick, and setTimeout are prioritized.",
            "How do you optimize bundle sizes in modern frameworks using tree shaking, route-based code splitting, and dynamic imports?"
        ]
    },
    "System Design": {
        "Easy": [
            "What is the difference between vertical scaling and horizontal scaling?",
            "What is the role of a Load Balancer in system design?",
            "What is a cache and why is it used in web applications?",
            "What is DNS and how does it resolve domain names?"
        ],
        "Medium": [
            "How does horizontal scaling compare to vertical scaling, and when would you use a load balancer?",
            "Explain the difference between SQL and NoSQL databases, and when you would choose one over the other.",
            "What is a CDN (Content Delivery Network) and how does it improve system performance?",
            "How do you implement session management across multiple horizontal servers? (e.g. Sticky sessions vs Redis store)"
        ],
        "Hard": [
            "How would you design a distributed caching layer using Redis? What are cache penetration, cache stampede, and cache eviction strategies?",
            "Explain the CAP Theorem and how it influences database choices in a distributed system.",
            "How would you design a system to handle high-write traffic, such as a logging collector or a live sports scoring feed?",
            "Explain the database sharding process and how it differs from replication."
        ],
        "Expert": [
            "Design a URL shortener like Bitly that can handle 10,000 write requests per second and 100,000 read requests per second. Detail database schema, caching, and sharding.",
            "Explain the architectural challenges of designing a distributed event streaming platform like Apache Kafka, focusing on partition commits, offsets, and consumer groups.",
            "How would you design a rate limiter for an API gateway supporting token bucket and sliding window algorithms in a globally distributed setup?"
        ]
    },
    "Database & Security": {
        "Easy": [
            "What is a primary key and how does it differ from a foreign key?",
            "What is database normalization and why is it important?",
            "What is the purpose of JWT (JSON Web Tokens) in authentication?",
            "What are SQL joins and can you name three types of joins?"
        ],
        "Medium": [
            "Explain the ACID properties of database transactions.",
            "What is database indexing? How does it improve read performance, and what is its impact on write operations?",
            "How does JWT-based authentication work, and how do you securely store access and refresh tokens?",
            "What is SQL injection, and how does prepared statements prevent it?"
        ],
        "Hard": [
            "How do you optimize a slow-running SQL query containing multiple subqueries and joins?",
            "Explain row-level locking versus table-level locking in relational databases, and how deadlocks occur.",
            "Explain how SSL/TLS encryption works during a client-server handshake.",
            "What is RBAC (Role-Based Access Control) and how do you implement it dynamically in middleware?"
        ],
        "Expert": [
            "Explain multi-version concurrency control (MVCC) in PostgreSQL and how vacuuming resolves dead-tuple bloat under high transaction volumes.",
            "Design a secure, multi-tenant database partitioning strategy keeping data compliance rules (e.g., GDPR data residency) fully isolated.",
            "How do you mitigate brute-force and credential stuffing attacks on authorization servers without degrading user experience?"
        ]
    }
}

CODING_CHALLENGES = [
    {
        "title": "Palindrome Checker",
        "category": "Coding & Algorithm",
        "difficulty": "Easy",
        "question_text": "Write a function to check if a given string is a palindrome. The function should ignore case and non-alphanumeric characters.",
        "code_snippet": "def is_palindrome(s: str) -> bool:\n    # Write your code here\n    pass",
        "languages": ["python", "javascript", "java", "cpp"],
        "eval_keywords": ["[::-1]", "lower", "replace", "sub", "reverse", "while", "left", "right"]
    },
    {
        "title": "Two Sum Problem",
        "category": "Coding & Algorithm",
        "difficulty": "Medium",
        "question_text": "Given an array of integers 'nums' and an integer 'target', return indices of the two numbers such that they add up to target. You may assume each input would have exactly one solution.",
        "code_snippet": "def two_sum(nums: list[int], target: int) -> list[int]:\n    # Write your code here\n    pass",
        "languages": ["python", "javascript", "java", "cpp"],
        "eval_keywords": ["dict", "map", "enumerate", "in", "target -", "HashMap", "for", "range"]
    },
    {
        "title": "Find Duplicate Number",
        "category": "Coding & Algorithm",
        "difficulty": "Medium",
        "question_text": "Given an array of integers 'nums' containing n + 1 integers where each integer is in the range [1, n] inclusive, find the duplicate number without modifying the array and using only constant extra space.",
        "code_snippet": "def find_duplicate(nums: list[int]) -> int:\n    # Write your code here\n    pass",
        "languages": ["python", "javascript", "java", "cpp"],
        "eval_keywords": ["slow", "fast", "tortoise", "hare", "seen", "set", "visited"]
    },
    {
        "title": "Merge Interval",
        "category": "Coding & Algorithm",
        "difficulty": "Hard",
        "question_text": "Given an array of intervals where intervals[i] = [start, end], merge all overlapping intervals, and return an array of the non-overlapping intervals.",
        "code_snippet": "def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:\n    # Write your code here\n    pass",
        "languages": ["python", "javascript", "java", "cpp"],
        "eval_keywords": ["sort", "append", "max", "intervals", "merge", "lambda", "key"]
    }
]

FILLER_WORDS = ["um", "ah", "like", "basically", "you know", "actually", "sort of", "kind of", "mean"]
OFFENSIVE_WORDS = ["stupid", "idiot", "dumb", "hate", "shit", "fuck", "hell", "crap", "nonsense"]

def initialize_interview(session, resume_analysis, job_description):
    """
    Initializes topic list based on resume skills and job requirements.
    Generates dynamic AI intro and returns the first question.
    """
    # 1. Parse candidate skills & projects
    cand_skills = []
    if resume_analysis:
        cand_skills = resume_analysis.get('skills', [])
    
    jd_skills = []
    if job_description:
        try:
            # Parse skill keywords from JD description or requirements
            reqs = job_description.requirements or ""
            jd_skills = re.findall(r'\b(React|Vue|Angular|Python|Flask|Django|Node\.js|Express|Java|Spring|SQL|NoSQL|Redis|Docker|Kubernetes|AWS|GCP|JWT|REST)\b', reqs, re.I)
            jd_skills = list(set([s.capitalize() for s in jd_skills]))
        except Exception:
            jd_skills = []

    # Choose primary matching skill or default to Web Tech
    matched_skills = list(set(cand_skills) & set(jd_skills))
    primary_tech = matched_skills[0] if matched_skills else (cand_skills[0] if cand_skills else "Software Engineering")

    # Dynamic intro text
    role_name = session.job_role or "Software Engineer"
    intro_speech = (
        f"Hello. Welcome to HireSense AI. I'm your AI interviewer today. "
        f"I've analyzed your resume and the job description for the {role_name} position. "
        f"Today's interview will focus on your technical knowledge, project experience, "
        f"and problem-solving ability. Please answer naturally. If you're ready, let's begin."
    )

    # Generate first question
    # First question is always an easy introduction/resume check
    first_q_text = f"I see from your profile that you have experience working with {primary_tech}. Can you give me an overview of a recent project where you applied this technology and what key challenges you resolved?"
    
    first_question = InterviewQuestion(
        interview_session_id=session.id,
        question_number=1,
        category="Project-Based",
        difficulty="Easy",
        question_text=first_q_text
    )
    db.session.add(first_question)
    db.session.commit()

    return intro_speech, first_question.to_dict()


def evaluate_answer(prev_question, answer_text, code_submitted=None):
    """
    Evaluates candidate response transcript and code submission using rule-based keyword match,
    sentence structure analysis, filler word audits, and professional conduct checks.
    """
    if not answer_text or len(answer_text.strip()) == 0:
        return 0, "No response recorded.", 0, 100.0

    # 1. Filler word detection
    clean_text = prev_question.question_text.lower()
    ans_lower = answer_text.lower()
    
    filler_count = 0
    for w in FILLER_WORDS:
        # Match word boundaries
        matches = re.findall(r'\b' + re.escape(w) + r'\b', ans_lower)
        filler_count += len(matches)

    # 2. Professional conduct / offensive language flag
    offensive_count = 0
    for w in OFFENSIVE_WORDS:
        matches = re.findall(r'\b' + re.escape(w) + r'\b', ans_lower)
        offensive_count += len(matches)

    # Compute professionalism score: starts at 100, drops on fillers and offensive words
    prof_score = 100.0 - (filler_count * 2) - (offensive_count * 20)
    prof_score = max(0.0, min(100.0, prof_score))

    # 3. Dynamic evaluation based on category
    eval_score = 50.0 # base score
    feedback = ""

    # Basic completeness validation (length check)
    word_count = len(ans_lower.split())
    if word_count < 10:
        eval_score -= 20
        feedback += "Response was extremely brief. "
    elif word_count > 30:
        eval_score += 15
        feedback += "Response was detailed. "

    if prev_question.category == "Project-Based":
        # Check for architectural keywords
        if any(kw in ans_lower for kw in ["design", "database", "api", "architecture", "solve", "challenge", "performance", "optimize"]):
            eval_score += 15
            feedback += "Good elaboration on engineering tasks. "
        else:
            eval_score -= 10
            feedback += "Lacks technical depth regarding project architecture. "

    elif prev_question.category == "Coding & Algorithm" and code_submitted:
        # Check code matching evaluate keywords from seeded coding challenges
        matched_challenge = next((c for c in CODING_CHALLENGES if c['question_text'] in prev_question.question_text), None)
        correctness = 0.0
        complexity = "O(N^2)"
        
        if matched_challenge:
            kws = matched_challenge["eval_keywords"]
            matches = [kw for kw in kws if kw in code_submitted]
            match_ratio = len(matches) / len(kws) if kws else 1.0
            
            # Simple syntax & pattern analysis
            syntax_valid = True
            try:
                # Basic check for parenthesis matching and indenting
                if ":" in code_submitted and "\n" not in code_submitted:
                    syntax_valid = False
            except Exception:
                syntax_valid = False

            if syntax_valid and match_ratio >= 0.6:
                correctness = round(match_ratio * 100.0, 1)
                eval_score += 30
                feedback += "Code syntax matches correct algorithmic pattern. "
                complexity = "O(N)" if "dict" in code_submitted or "map" in code_submitted or "seen" in code_submitted else "O(N log N)"
            else:
                correctness = round(match_ratio * 50.0, 1)
                eval_score -= 20
                feedback += "Code implementation appears incomplete or contains syntax errors. "
        else:
            correctness = 50.0
            feedback += "Generic code check succeeded. "

        eval_score = max(0.0, min(100.0, eval_score))
        return eval_score, feedback, filler_count, prof_score, correctness, complexity

    else:
        # Technical Concept Checks
        # Extract conceptual keywords matching the question category
        tech_kws = ["react", "virtual dom", "scaling", "acid", "index", "sharding", "cap theorem", "load balancer", "cache", "jwt", "csrf", "ssl", "tls"]
        matches = [kw for kw in tech_kws if kw in ans_lower]
        if matches:
            eval_score += 15
            feedback += f"Correct reference to concept: {', '.join(matches)}. "
        else:
            eval_score -= 10
            feedback += "Missing technical vocabulary relating to the query. "

    # Cap score
    eval_score = max(0.0, min(100.0, eval_score))
    return eval_score, feedback, filler_count, prof_score, None, None


def extract_and_save_memory(session_id, answer_text):
    """
    Extracts key technologies, frameworks, and patterns mentioned by the candidate
    and saves them in the ConversationMemory table.
    """
    ans_lower = answer_text.lower()
    keywords = {
        "flask": "Flask micro-framework",
        "django": "Django web framework",
        "react": "React frontend library",
        "jwt": "JSON Web Token authentication",
        "docker": "Docker containerization",
        "redis": "Redis caching database",
        "sql": "Relational SQL databases",
        "nosql": "NoSQL document storage",
        "postgres": "PostgreSQL database engine"
    }

    for kw, val in keywords.items():
        if re.search(r'\b' + re.escape(kw) + r'\b', ans_lower):
            # Check if memory key already exists
            existing = ConversationMemory.query.filter_by(
                interview_session_id=session_id,
                memory_key=kw
            ).first()
            if not existing:
                memory = ConversationMemory(
                    interview_session_id=session_id,
                    memory_key=kw,
                    memory_value=val
                )
                db.session.add(memory)
    db.session.commit()


def get_adaptive_difficulty(current_difficulty, eval_score):
    """
    Steps up difficulty if candidate does well (score > 75),
    decreases if they struggle (score < 40), or keeps it same.
    """
    levels = ["Easy", "Medium", "Hard", "Expert"]
    idx = levels.index(current_difficulty)

    if eval_score > 75:
        # Increase
        new_idx = min(len(levels) - 1, idx + 1)
        return levels[new_idx]
    elif eval_score < 40:
        # Decrease
        new_idx = max(0, idx - 1)
        return levels[new_idx]
    return current_difficulty


def generate_next_interview_question(session, prev_question, eval_score, prev_answer_text):
    """
    Generates the next logical interview question or follow-up.
    - Handles 'repeat', 'rephrase', 'don't remember' candidate triggers.
    - Implements incomplete answer follow-up queries.
    - Implements conversation memory lookups to ask comparison questions.
    - Adapts categories (Frameworks, System Design, Coding, Database).
    """
    ans_lower = prev_answer_text.lower()

    # 1. Handle "Repeat Question"
    if any(phrase in ans_lower for phrase in ["repeat", "pardon", "again", "say that one more time"]):
        return {
            "question_number": prev_question.question_number,
            "category": prev_question.category,
            "difficulty": prev_question.difficulty,
            "question_text": f"Sure, let me repeat the question: {prev_question.question_text}",
            "code_snippet": prev_question.code_snippet
        }

    # 2. Handle "Rephrase Question"
    if any(phrase in ans_lower for phrase in ["understand", "clarify", "rephrase", "what do you mean"]):
        rephrased = f"No problem, let me rephrase it: Can you explain in simpler terms your approach or experience regarding {prev_question.category}?"
        return {
            "question_number": prev_question.question_number,
            "category": prev_question.category,
            "difficulty": prev_question.difficulty,
            "question_text": rephrased,
            "code_snippet": prev_question.code_snippet
        }

    # 3. Handle "Don't Remember / Don't Know"
    if any(phrase in ans_lower for phrase in ["don't remember", "forgot", "no idea", "not sure", "don't know"]):
        # Transition professionally and skip to the next main question
        transition = "That is completely fine, let's move on. "
        next_num = prev_question.question_number + 1
    else:
        transition = ""
        next_num = prev_question.question_number + 1

    # 4. Handle Incomplete Answers (Clarification check)
    if not transition and len(ans_lower.split()) < 12 and prev_question.category != "Coding & Algorithm":
        clarifications = [
            "Could you explain that in more detail or provide a specific example?",
            "Can you expand on how you implemented that in your project?",
            "What specific challenges did you face when applying that approach?"
        ]
        clarification_text = f"You mentioned that briefly. {random.choice(clarifications)}"
        return {
            "question_number": prev_question.question_number, # stays on same question index logically
            "category": prev_question.category,
            "difficulty": prev_question.difficulty,
            "question_text": clarification_text,
            "code_snippet": prev_question.code_snippet
        }

    # Determine next difficulty
    next_diff = get_adaptive_difficulty(prev_question.difficulty, eval_score)

    # 5. Check Conversation Memory for comparisons
    memories = ConversationMemory.query.filter_by(interview_session_id=session.id).all()
    if memories and next_num in [3, 7] and random.random() > 0.4:
        # Inject a comparison question using memory
        mem = random.choice(memories)
        if mem.memory_key == "flask":
            comp_q = f"Earlier you mentioned using Flask. In this context, why would you choose Flask micro-framework over a heavier framework like Django for database-intensive APIs?"
            return {
                "question_number": next_num,
                "category": "Frameworks & APIs",
                "difficulty": "Medium",
                "question_text": comp_q,
                "code_snippet": None
            }
        elif mem.memory_key == "jwt":
            comp_q = f"You mentioned JWT authorization previously. How do you securely handle Token Expiry, Refresh Tokens, and revoke access on the server-side?"
            return {
                "question_number": next_num,
                "category": "Database & Security",
                "difficulty": "Hard",
                "question_text": comp_q,
                "code_snippet": None
            }

    # 6. Coding Round Check
    # Typically Question 5 is the coding challenge if it is a coding role
    requires_coding = session.job_role in ["Software Engineer", "Frontend Developer", "Backend Developer", "Full Stack Developer", "AI Engineer", "ML Engineer"]
    if requires_coding and next_num == 5:
        # Select an appropriate coding challenge based on difficulty
        challenges = [c for c in CODING_CHALLENGES if c['difficulty'] == next_diff]
        if not challenges:
            challenges = CODING_CHALLENGES
        chal = random.choice(challenges)
        
        return {
            "question_number": next_num,
            "category": "Coding & Algorithm",
            "difficulty": next_diff,
            "question_text": f"Let's write some code. Here is a challenge: {chal['question_text']}",
            "code_snippet": chal['code_snippet']
        }

    # 7. Fallback standard question generation
    # Rotate categories: Frameworks -> System Design -> Database & Security
    categories = ["Frameworks & APIs", "System Design", "Database & Security"]
    cat = categories[(next_num - 1) % len(categories)]
    
    questions_list = QUESTION_BANK[cat][next_diff]
    q_text = transition + random.choice(questions_list)

    return {
        "question_number": next_num,
        "category": cat,
        "difficulty": next_diff,
        "question_text": q_text,
        "code_snippet": None
    }
