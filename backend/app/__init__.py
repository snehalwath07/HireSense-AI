from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.models import db
import os

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Ensure instance folder exists
    try:
        os.makedirs(app.instance_path)
    except OSError:
        pass

    # Initialize CORS
    CORS(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Initialize DB
    db.init_app(app)

    # Register Blueprints
    from app.routes.auth import auth_bp
    from app.routes.dashboard import dashboard_bp
    from app.routes.assessment import assessment_bp
    from app.routes.profile import profile_bp
    from app.routes.settings import settings_bp
    from app.routes.notifications import notifications_bp
    from app.routes.recruiter import recruiter_bp

    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    app.register_blueprint(assessment_bp, url_prefix='/api/assessment')
    app.register_blueprint(profile_bp, url_prefix='/api/profile')
    app.register_blueprint(settings_bp, url_prefix='/api/settings')
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')
    app.register_blueprint(recruiter_bp, url_prefix='/api/recruiter')

    # Create Database Tables
    with app.app_context():
        db.create_all()
        # Ensure attempt_number column exists in SQLite database
        conn = db.engine.connect()
        try:
            from sqlalchemy import text
            conn.execute(text("ALTER TABLE interview_sessions ADD COLUMN attempt_number INTEGER DEFAULT 1 NOT NULL"))
            conn.commit()
            print("Successfully added attempt_number column to interview_sessions table.")
        except Exception:
            pass
        finally:
            conn.close()
            
        seed_job_descriptions()
        seed_questions()

    return app

def seed_job_descriptions():
    from app.models import JobDescription
    import json
    
    # Predefined roles list
    roles_data = [
        {
            "title": "Software Engineer",
            "required_skills": ["Python", "Java", "C++", "Data Structures", "Algorithms", "Git", "SQL"],
            "preferred_skills": ["Docker", "Kubernetes", "Redis", "REST APIs", "AWS"],
            "experience_years": 2,
            "responsibilities": [
                "Write clean, scalable, and modular code for backend components.",
                "Implement unit and integration tests to ensure system correctness.",
                "Review team merge requests and contribute to technical architectural design.",
                "Collaborate with QA engineers to debug application bottlenecks."
            ],
            "description_text": "We are seeking a Software Engineer to join our growing engineering team. You will write code for microservices, design data schemas, and build APIs."
        },
        {
            "title": "Frontend Developer",
            "required_skills": ["React", "JavaScript", "HTML", "CSS", "TypeScript", "Git", "Webpack"],
            "preferred_skills": ["Next.js", "Tailwind CSS", "Framer Motion", "Redux Toolkit", "Vite"],
            "experience_years": 2,
            "responsibilities": [
                "Develop responsive web interfaces with custom glassmorphism and animations.",
                "Ensure page speed optimization and layout compatibility across devices.",
                "Integrate web services and REST APIs into the client-side state.",
                "Maintain reusable UI component libraries."
            ],
            "description_text": "Join our design and frontend engineering team as a Frontend Developer. You will build user-facing pages, refine theme switches, and translate design mocks into live code."
        },
        {
            "title": "Backend Developer",
            "required_skills": ["Python", "Flask", "Django", "SQL", "PostgreSQL", "REST APIs", "Git"],
            "preferred_skills": ["FastAPI", "MongoDB", "RabbitMQ", "Nginx", "Docker"],
            "experience_years": 3,
            "responsibilities": [
                "Architect server-side application logic and construct clean databases.",
                "Secure endpoints using JWT auth configurations and role protection.",
                "Optimize SQL queries for high volume and concurrency loads.",
                "Implement background workers and queuing structures."
            ],
            "description_text": "We are looking for a Backend Developer to build robust services, manage user profiles, coordinate OTP codes, and connect backend database handlers."
        },
        {
            "title": "Full Stack Developer",
            "required_skills": ["React", "Node.js", "Python", "Flask", "SQL", "Git", "JavaScript"],
            "preferred_skills": ["TypeScript", "Docker", "AWS", "Tailwind CSS", "GraphQL"],
            "experience_years": 3,
            "responsibilities": [
                "Manage end-to-end features spanning React frontend and Flask backends.",
                "Design normalized database tables and SQLAlchemy schemas.",
                "Integrate API services and construct clean dashboards.",
                "Configure and support deployment scripts."
            ],
            "description_text": "Seeking a Full Stack Developer capable of pair programming, managing full feature slices, and supporting multiple database types."
        },
        {
            "title": "AI Engineer",
            "required_skills": ["Python", "PyTorch", "NLP", "Machine Learning", "Transformers", "Git", "Pandas"],
            "preferred_skills": ["spaCy", "LangChain", "OpenAI API", "Hugging Face", "Vector DBs"],
            "experience_years": 3,
            "responsibilities": [
                "Deploy and tune NLP tokenizers, encoders, and semantic parsers.",
                "Build indexing and similarity search models for text analysis.",
                "Integrate generative AI LLM models into recruiting workflows.",
                "Analyze algorithm performance metrics and slice errors."
            ],
            "description_text": "As an AI Engineer, you will build resume parsing algorithms, matching systems, and semantic models."
        },
        {
            "title": "Machine Learning Engineer",
            "required_skills": ["Python", "Scikit-Learn", "TensorFlow", "Pandas", "NumPy", "Git", "SQL"],
            "preferred_skills": ["KubeFlow", "MLflow", "Docker", "Feature Store", "Deep Learning"],
            "experience_years": 3,
            "responsibilities": [
                "Build classification, regression, and clustering pipelines.",
                "Manage training datasets and chronologically split validation targets.",
                "Optimize model inferences for low latency systems.",
                "Track ML experiments and evaluate classification confusion matrices."
            ],
            "description_text": "We are hiring an ML Engineer to deploy core intelligence pipelines, maintain features, and tune data models."
        },
        {
            "title": "Data Analyst",
            "required_skills": ["SQL", "Python", "Pandas", "Tableau", "PowerBI", "Excel", "Data Visualization"],
            "preferred_skills": ["Recharts", "R", "BigQuery", "A/B Testing", "Statistics"],
            "experience_years": 2,
            "responsibilities": [
                "Extract structured data logs and build analytical dashboards.",
                "Identify outliers, unusual trends, and generate insights reports.",
                "Collaborate with HR managers to design screening thresholds.",
                "Maintain data integrity and compile SQL metrics."
            ],
            "description_text": "Looking for a Data Analyst to compile metrics, visualize recruitment statistics, and build reports."
        },
        {
            "title": "UI UX Designer",
            "required_skills": ["Figma", "Sketch", "Wireframing", "User Research", "Prototyping", "Adobe XD"],
            "preferred_skills": ["Framer", "CSS", "Tailwind CSS", "HTML", "Product Design"],
            "experience_years": 2,
            "responsibilities": [
                "Design wireframes, user flows, and glassmorphic mockups.",
                "Build interactive prototypes and conduct candidate usability interviews.",
                "Maintain design systems, colors, fonts, and dark mode toggles.",
                "Collaborate with React engineers to ensure high-fidelity layouts."
            ],
            "description_text": "Join us as a UI/UX Designer to design elegant interfaces, visual timelines, and dashboard cards."
        },
        {
            "title": "Cyber Security Engineer",
            "required_skills": ["Network Security", "Cryptography", "Penetration Testing", "Linux", "Firewalls", "Wireshark"],
            "preferred_skills": ["OAuth2", "JWT", "OWASP", "SIEM", "Python"],
            "experience_years": 3,
            "responsibilities": [
                "Audit system architecture, endpoints, and credentials storage.",
                "Configure firewalls, SSL encryptions, and token signatures.",
                "Monitor logs for brute force patterns or API injections.",
                "Implement secure multi-factor OTP validation rules."
            ],
            "description_text": "Seeking a Security Engineer to protect user datasets, encrypt profiles, and secure REST APIs."
        },
        {
            "title": "Cloud Engineer",
            "required_skills": ["AWS", "Terraform", "Linux", "Docker", "Git", "Networking", "IAM"],
            "preferred_skills": ["GCP", "Azure", "Kubernetes", "CI/CD", "CloudFormation"],
            "experience_years": 3,
            "responsibilities": [
                "Deploy backend containers to cloud clusters.",
                "Manage VPC networks, load balancers, and security roles.",
                "Monitor infrastructure costs and resource loads.",
                "Architect redundant storage for resumes and artifacts."
            ],
            "description_text": "Seeking a Cloud Engineer to scale server loads, configure database servers, and support scaling."
        },
        {
            "title": "DevOps Engineer",
            "required_skills": ["CI/CD", "Docker", "Kubernetes", "Git", "Jenkins", "Linux", "Shell Scripting"],
            "preferred_skills": ["Terraform", "Prometheus", "Grafana", "Python", "Ansible"],
            "experience_years": 3,
            "responsibilities": [
                "Configure automated test triggers and build runners.",
                "Maintain zero-downtime deployment pipelines.",
                "Monitor system performance and API health logs.",
                "Automate virtual environment configurations."
            ],
            "description_text": "We are seeking a DevOps Engineer to manage environment setups, build pipelines, and maintain backend uptime."
        },
        {
            "title": "QA Engineer",
            "required_skills": ["Selenium", "Automation Testing", "Python", "Git", "Unit Testing", "Jira"],
            "preferred_skills": ["Cypress", "Postman", "Load Testing", "API Testing"],
            "experience_years": 2,
            "responsibilities": [
                "Write automated test scripts to verify backend routes.",
                "Perform regression, regression slice, and load tests.",
                "Document bug logs and collaborate with developers to resolve errors.",
                "Validate input sanitization and password strength filters."
            ],
            "description_text": "Looking for a QA Engineer to automate testing frameworks and ensure application resilience."
        },
        {
            "title": "System Administrator",
            "required_skills": ["Linux", "Windows Server", "Active Directory", "Bash", "Networking", "Backup Systems"],
            "preferred_skills": ["PowerShell", "DNS/DHCP", "Virtualization", "Database Admin"],
            "experience_years": 3,
            "responsibilities": [
                "Maintain server operating systems, updates, and memory allocations.",
                "Monitor user permissions and configure firewall rules.",
                "Manage local database backups and storage limits.",
                "Troubleshoot host networking and connection latency."
            ],
            "description_text": "We are seeking a System Administrator to maintain local servers, manage user lists, and support hosting."
        },
        {
            "title": "Business Analyst",
            "required_skills": ["Requirements Gathering", "Agile", "UML", "SQL", "Excel", "User Stories"],
            "preferred_skills": ["Scrum", "Jira", "Tableau", "Process Mapping"],
            "experience_years": 2,
            "responsibilities": [
                "Translate business requirements into developer checklists.",
                "Coordinate with product managers to prioritize feature backlogs.",
                "Analyze user feedback to design feature improvements.",
                "Model workflows and map processes."
            ],
            "description_text": "Join us as a Business Analyst to coordinate user needs, write user stories, and evaluate project impact."
        }
    ]

    for role in roles_data:
        if not JobDescription.query.filter_by(title=role["title"]).first():
            jd = JobDescription(
                title=role["title"],
                required_skills=json.dumps(role["required_skills"]),
                preferred_skills=json.dumps(role["preferred_skills"]),
                experience_years=role["experience_years"],
                responsibilities=json.dumps(role["responsibilities"]),
                description_text=role["description_text"]
            )
            db.session.add(jd)
    db.session.commit()


def seed_questions():
    from app.models import QuestionBank, QuestionOption
    if QuestionBank.query.first():
        return

    questions_data = [
        # === LOGICAL REASONING ===
        {
            "category": "Logical Reasoning", "difficulty": "Easy",
            "text": "If all bloops are bleeps and all bleeps are blips, are all bloops definitely blips?",
            "options": ["Yes", "No", "Can't tell", "Only some"], "correct": 0
        },
        {
            "category": "Logical Reasoning", "difficulty": "Easy",
            "text": "Look at this series: 2, 1, 1/2, 1/4, ... What number should come next?",
            "options": ["1/3", "1/8", "2/8", "1/16"], "correct": 1
        },
        {
            "category": "Logical Reasoning", "difficulty": "Easy",
            "text": "Look at this series: 7, 10, 8, 11, 9, 12, ... What number should come next?",
            "options": ["7", "10", "12", "13"], "correct": 1
        },
        {
            "category": "Logical Reasoning", "difficulty": "Easy",
            "text": "Find the odd one out: Peach, Cherry, Apricot, Apple.",
            "options": ["Peach", "Cherry", "Apricot", "Apple"], "correct": 3
        },
        {
            "category": "Logical Reasoning", "difficulty": "Easy",
            "text": "A is the father of B. But B is not A's son. What is B to A?",
            "options": ["Daughter", "Nephew", "Cousin", "Uncle"], "correct": 0
        },
        {
            "category": "Logical Reasoning", "difficulty": "Medium",
            "text": "If South-East becomes North, North-East becomes West and so on. What will West become?",
            "options": ["North-East", "South-East", "North-West", "South-West"], "correct": 1
        },
        {
            "category": "Logical Reasoning", "difficulty": "Medium",
            "text": "Pointing to a photograph, a man said, 'I have no brother or sister, but that man's father is my father's son.' Whose photograph was it?",
            "options": ["His father's", "His nephew's", "His son's", "His own"], "correct": 2
        },
        {
            "category": "Logical Reasoning", "difficulty": "Medium",
            "text": "In a certain code, COMPUTER is written as OCREPMTU. How is MEDICINE written in that code?",
            "options": ["EOJDEJFM", "MDEICINE", "EDIMCNIE", "None of these"], "correct": 2
        },
        {
            "category": "Logical Reasoning", "difficulty": "Medium",
            "text": "Three of the following four are alike in a certain way and so form a group. Which is the one that does not belong to that group?",
            "options": ["Violin", "Guitar", "Flute", "Cello"], "correct": 2
        },
        {
            "category": "Logical Reasoning", "difficulty": "Medium",
            "text": "A sum of money is to be distributed among A, B, C, D in the proportion of 5:2:4:3. If C gets Rs. 1000 more than D, what is B's share?",
            "options": ["Rs. 500", "Rs. 1500", "Rs. 2000", "Rs. 1000"], "correct": 2
        },
        {
            "category": "Logical Reasoning", "difficulty": "Hard",
            "text": "Which number replaces the question mark in: 4, 9, 20, 43, 90, ?",
            "options": ["180", "185", "187", "195"], "correct": 2
        },
        {
            "category": "Logical Reasoning", "difficulty": "Hard",
            "text": "Find the missing character in the following: D-4, F-6, H-8, J-10, ?",
            "options": ["K-11", "L-12", "M-13", "N-14"], "correct": 1
        },
        {
            "category": "Logical Reasoning", "difficulty": "Hard",
            "text": "Six books are kept one on top of the other. The Physics book is just above the Chemistry book. The Maths book is between History and Geography. Biology is at the bottom, and History is at the top. Which book is between Maths and Physics?",
            "options": ["Geography", "History", "Chemistry", "None"], "correct": 0
        },
        {
            "category": "Logical Reasoning", "difficulty": "Hard",
            "text": "Under what condition is the statement 'Either A or B is true' false?",
            "options": ["When both A and B are true", "When A is true and B is false", "When A is false and B is true", "When both A and B are false"], "correct": 3
        },
        {
            "category": "Logical Reasoning", "difficulty": "Hard",
            "text": "If a clock strikes 12, taking 12 seconds to do so, how long will it take to strike 6?",
            "options": ["6 seconds", "5 seconds", "5.45 seconds", "6.5 seconds"], "correct": 2
        },

        # === QUANTITATIVE APTITUDE ===
        {
            "category": "Quantitative Aptitude", "difficulty": "Easy",
            "text": "What is 15% of 200?",
            "options": ["15", "30", "45", "60"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Easy",
            "text": "Solve: 120 / 6 + 4 * 3",
            "options": ["72", "32", "20", "50"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Easy",
            "text": "A train running at the speed of 60 km/hr crosses a pole in 9 seconds. What is the length of the train?",
            "options": ["120 metres", "150 metres", "180 metres", "324 metres"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Easy",
            "text": "A person crosses a 600 m long street in 5 minutes. What is his speed in km per hour?",
            "options": ["3.6", "7.2", "8.4", "10"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Easy",
            "text": "Find the average of first five prime numbers.",
            "options": ["5.6", "3.6", "5", "4.8"], "correct": 0
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Medium",
            "text": "A sum of money at simple interest amounts to Rs. 815 in 3 years and to Rs. 854 in 4 years. The sum is:",
            "options": ["Rs. 650", "Rs. 690", "Rs. 698", "Rs. 700"], "correct": 2
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Medium",
            "text": "Two numbers are in the ratio 3 : 5. If 9 is subtracted from each, the new numbers are in the ratio 12 : 23. The smaller number is:",
            "options": ["27", "33", "49", "55"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Medium",
            "text": "In how many different ways can the letters of the word 'LEADING' be arranged in such a way that the vowels always come together?",
            "options": ["360", "480", "720", "5040"], "correct": 2
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Medium",
            "text": "An accurate clock shows 8 o'clock in the morning. Through how many degrees will the hour hand rotate when the clock shows 2 o'clock in the afternoon?",
            "options": ["144 degrees", "150 degrees", "168 degrees", "180 degrees"], "correct": 3
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Medium",
            "text": "The cost price of 20 articles is the same as the selling price of x articles. If the profit is 25%, then the value of x is:",
            "options": ["15", "16", "18", "25"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Hard",
            "text": "If 3^(x-y) = 27 and 3^(x+y) = 243, then x is equal to:",
            "options": ["0", "2", "4", "6"], "correct": 2
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Hard",
            "text": "Three pipes A, B and C can fill a tank from empty to full in 30 minutes, 20 minutes and 10 minutes respectively. When the tank is empty, all three pipes are opened. A, B and C discharge chemical solutions P, Q and R respectively. What is the proportion of solution R in the liquid in the tank after 3 minutes?",
            "options": ["5/11", "6/11", "7/11", "8/11"], "correct": 1
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Hard",
            "text": "A bag contains 2 red, 3 green and 2 blue balls. Two balls are drawn at random. What is the probability that none of the balls drawn is blue?",
            "options": ["10/21", "11/21", "2/7", "5/7"], "correct": 0
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Hard",
            "text": "A man can row 15 km/h in still water and he finds that it takes him twice as much time to row up than as to row down the same distance in the river. The speed of the current is:",
            "options": ["5 km/h", "6 km/h", "7.5 km/h", "10 km/h"], "correct": 0
        },
        {
            "category": "Quantitative Aptitude", "difficulty": "Hard",
            "text": "If log10 2 = 0.3010, then the number of digits in 2^64 is:",
            "options": ["18", "19", "20", "21"], "correct": 2
        },

        # === VERBAL ABILITY ===
        {
            "category": "Verbal Ability", "difficulty": "Easy",
            "text": "Choose the word closest in meaning to: 'Fragile'",
            "options": ["Strong", "Delicate", "Heavy", "Warm"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Easy",
            "text": "Choose the antonym of: 'Generous'",
            "options": ["Kind", "Greedy", "Mean", "Selfish"], "correct": 2
        },
        {
            "category": "Verbal Ability", "difficulty": "Easy",
            "text": "Fill in the blank: 'He ________ to the gym every morning.'",
            "options": ["go", "goes", "going", "gone"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Easy",
            "text": "Identify the correct spelling:",
            "options": ["Recieve", "Receive", "Receve", "Recive"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Easy",
            "text": "Fill in the blank: 'Neither of the two candidates ________ selected.'",
            "options": ["was", "were", "are", "have been"], "correct": 0
        },
        {
            "category": "Verbal Ability", "difficulty": "Medium",
            "text": "Choose the synonym of: 'Adversity'",
            "options": ["Chance", "Crisis", "Misfortune", "Failure"], "correct": 2
        },
        {
            "category": "Verbal Ability", "difficulty": "Medium",
            "text": "Choose the word that best completes: 'The speaker's ________ tone alienated many in the audience.'",
            "options": ["conciliatory", "patronizing", "enthusiastic", "empathetic"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Medium",
            "text": "Identify the grammatical error: 'He is one of those men who is never satisfied.'",
            "options": ["'He is'", "'one of those'", "'who is'", "'never satisfied'"], "correct": 2
        },
        {
            "category": "Verbal Ability", "difficulty": "Medium",
            "text": "Change the active sentence to passive: 'They are building a new road.'",
            "options": ["'A new road is built.'", "'A new road was being built.'", "'A new road is being built.'", "'A new road has been built.'"], "correct": 2
        },
        {
            "category": "Verbal Ability", "difficulty": "Medium",
            "text": "Choose the correct idiom meaning: 'To burn the candle at both ends'",
            "options": ["To be very rich", "To work extremely hard day and night", "To waste money", "To be foolish"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Hard",
            "text": "Choose the antonym of: 'Capricious'",
            "options": ["Whimsical", "Steadfast", "Volatile", "Impulsive"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Hard",
            "text": "Read the statement and select the correct inference: 'Although the corporate earnings reports were generally positive, investor anxiety remained high due to impending regulatory shifts.'",
            "options": ["Investors only care about regulations.", "Regulatory shifts always decrease earnings.", "Positive earnings reports are not always sufficient to calm investor concerns.", "Corporate earnings are expected to fall."], "correct": 2
        },
        {
            "category": "Verbal Ability", "difficulty": "Hard",
            "text": "Choose the option that best replaces the underlined phrase: 'Had I known about the schedule change, I would have attended the lecture.'",
            "options": ["I will attend", "I would attend", "I would have attended", "I had attended"], "correct": 2
        },
        {
            "category": "Verbal Ability", "difficulty": "Hard",
            "text": "Which word describes a person who is reserved or uncommunicative in speech?",
            "options": ["Loquacious", "Taciturn", "Garrulous", "Effusive"], "correct": 1
        },
        {
            "category": "Verbal Ability", "difficulty": "Hard",
            "text": "Fill in the blanks: 'His arguments were so ________ that even his critics had to ________ their validity.'",
            "options": ["specious... concede", "cogent... admit", "tenuous... confirm", "logical... reject"], "correct": 1
        },

        # === ANALYTICAL THINKING ===
        {
            "category": "Analytical Thinking", "difficulty": "Easy",
            "text": "Which of the following is a primary reason to use clean code?",
            "options": ["To make code run faster", "To make code easier to read and maintain", "To confuse other developers", "To use less disk space"], "correct": 1
        },
        {
            "category": "Analytical Thinking", "difficulty": "Easy",
            "text": "If A is taller than B, and B is taller than C, who is the shortest?",
            "options": ["A", "B", "C", "Can't tell"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Easy",
            "text": "Under what condition is a system considered 'fault-tolerant'?",
            "options": ["When it never fails", "When it continues operating despite component failures", "When it is cheap to build", "When it runs on multiple computers"], "correct": 1
        },
        {
            "category": "Analytical Thinking", "difficulty": "Easy",
            "text": "A car travels 50 miles in the first hour and 60 miles in the second hour. What is the average speed?",
            "options": ["50 mph", "55 mph", "60 mph", "110 mph"], "correct": 1
        },
        {
            "category": "Analytical Thinking", "difficulty": "Easy",
            "text": "If 5 machines can make 5 widgets in 5 minutes, how long will it take 100 machines to make 100 widgets?",
            "options": ["100 minutes", "20 minutes", "5 minutes", "1 minute"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Medium",
            "text": "A factory's production increases by 10% in Year 1 and decreases by 10% in Year 2. What is the net percentage change over 2 years?",
            "options": ["0% change", "1% increase", "1% decrease", "2% decrease"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Medium",
            "text": "A cubical block of side 4 cm is painted green on all faces. It is cut into 64 small cubes of 1 cm. How many small cubes will have exactly two faces painted?",
            "options": ["8", "16", "24", "32"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Medium",
            "text": "In a group of 6 people, what is the minimum number of people who must share the same birth-month?",
            "options": ["1", "2", "6", "None of these"], "correct": 0
        },
        {
            "category": "Analytical Thinking", "difficulty": "Medium",
            "text": "If 3 salespeople can sign 6 clients in 4 days, how many clients can 6 salespeople sign in 8 days?",
            "options": ["12", "18", "24", "36"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Medium",
            "text": "The average score of 10 students is 80. If the highest and lowest scores are excluded, the average becomes 81. If the highest score is 95, what is the lowest score?",
            "options": ["50", "52", "57", "60"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Hard",
            "text": "A security system has 3 independent locks. The probability of each lock failing is 0.1. What is the probability that all 3 locks fail simultaneously?",
            "options": ["0.3", "0.01", "0.001", "0.0001"], "correct": 2
        },
        {
            "category": "Analytical Thinking", "difficulty": "Hard",
            "text": "In a binary classification system, if the True Positive Rate is 0.8 and the False Positive Rate is 0.1, what is the Precision of the system if 10% of the population is positive?",
            "options": ["0.44", "0.47", "0.50", "0.80"], "correct": 1
        },
        {
            "category": "Analytical Thinking", "difficulty": "Hard",
            "text": "If A says B is lying, B says C is lying, and C says A and B are both lying, who is telling the truth?",
            "options": ["A", "B", "C", "None"], "correct": 1
        },
        {
            "category": "Analytical Thinking", "difficulty": "Hard",
            "text": "A database cluster has 5 nodes. A transaction is committed if a majority of nodes approve it. What is the maximum number of failed nodes the cluster can tolerate to remain write-operational?",
            "options": ["1", "2", "3", "4"], "correct": 1
        },
        {
            "category": "Analytical Thinking", "difficulty": "Hard",
            "text": "If a sequence is defined as a1 = 1, an = 2a{n-1} + 3, what is a4?",
            "options": ["13", "29", "31", "35"], "correct": 1
        },

        # === CODING APTITUDE (TECHNICAL MCQ) ===
        {
            "category": "Coding Aptitude", "difficulty": "Easy",
            "text": "What is the time complexity of searching in a sorted array using Binary Search?",
            "code_snippet": None,
            "options": ["O(N)", "O(log N)", "O(N log N)", "O(1)"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Easy",
            "text": "Which data structure operates on a Last In First Out (LIFO) basis?",
            "code_snippet": None,
            "options": ["Queue", "Stack", "Heap", "Linked List"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Easy",
            "text": "Trace the output of this Python expression.",
            "code_snippet": "print(\"Hello\" + 3 * \"!\")",
            "options": ["Hello!!!", "Hello!Hello!Hello!", "Hello", "TypeError"], "correct": 0
        },
        {
            "category": "Coding Aptitude", "difficulty": "Easy",
            "text": "What does the 'continue' statement do inside a loop?",
            "code_snippet": None,
            "options": ["Terminates the loop", "Skips current iteration and moves to next", "Pauses execution", "Resets loop index"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Easy",
            "text": "Which keyword is used to declare a constant in modern JavaScript?",
            "code_snippet": None,
            "options": ["var", "let", "const", "static"], "correct": 2
        },
        {
            "category": "Coding Aptitude", "difficulty": "Medium",
            "text": "Trace the output of this Python snippet.",
            "code_snippet": "x = [1, 2, 3]\ny = x\ny.append(4)\nprint(len(x))",
            "options": ["3", "4", "0", "TypeError"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Medium",
            "text": "What is the time complexity of inserting an element at the beginning of a Singly Linked List of size N?",
            "code_snippet": None,
            "options": ["O(1)", "O(N)", "O(log N)", "O(N^2)"], "correct": 0
        },
        {
            "category": "Coding Aptitude", "difficulty": "Medium",
            "text": "In database normalization, which form eliminates transitive functional dependencies?",
            "code_snippet": None,
            "options": ["First Normal Form (1NF)", "Second Normal Form (2NF)", "Third Normal Form (3NF)", "Boyce-Codd Normal Form (BCNF)"], "correct": 2
        },
        {
            "category": "Coding Aptitude", "difficulty": "Medium",
            "text": "Trace the output of this JavaScript snippet.",
            "code_snippet": "console.log(typeof NaN);",
            "options": ["nan", "number", "undefined", "object"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Medium",
            "text": "What is the output of the following Python list comprehension?",
            "code_snippet": "[i for i in range(5) if i % 2 == 0]",
            "options": ["[0, 2, 4]", "[2, 4]", "[1, 3]", "[0, 1, 2, 3, 4]"], "correct": 0
        },
        {
            "category": "Coding Aptitude", "difficulty": "Hard",
            "text": "What is the worst-case time complexity of the Quick Sort algorithm?",
            "code_snippet": None,
            "options": ["O(N log N)", "O(N)", "O(N^2)", "O(2^N)"], "correct": 2
        },
        {
            "category": "Coding Aptitude", "difficulty": "Hard",
            "text": "What is the output of this Python snippet?",
            "code_snippet": "def foo(x=[]):\n    x.append(1)\n    return x\nprint(foo())\nprint(foo())",
            "options": ["[1] and [1]", "[1] and [1, 1]", "[1] and Error", "None"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Hard",
            "text": "In HTTP, which response status code represents 'Internal Server Error'?",
            "code_snippet": None,
            "options": ["400 Bad Request", "403 Forbidden", "404 Not Found", "500 Internal Server Error"], "correct": 3
        },
        {
            "category": "Coding Aptitude", "difficulty": "Hard",
            "text": "Which design pattern restricts a class from instantiating more than one object instance?",
            "code_snippet": None,
            "options": ["Factory Method Pattern", "Singleton Pattern", "Observer Pattern", "Decorator Pattern"], "correct": 1
        },
        {
            "category": "Coding Aptitude", "difficulty": "Hard",
            "text": "What will be the output of this expression: bool('False') in Python?",
            "code_snippet": None,
            "options": ["True", "False", "Error", "None"], "correct": 0
        }
    ]

    for q in questions_data:
        question = QuestionBank(
            category=q["category"],
            difficulty=q["difficulty"],
            question_text=q["text"],
            code_snippet=q.get("code_snippet")
        )
        db.session.add(question)
        db.session.flush() # Populate question.id
        
        for idx, opt_text in enumerate(q["options"]):
            option = QuestionOption(
                question_id=question.id,
                option_text=opt_text,
                is_correct=(idx == q["correct"])
            )
            db.session.add(option)
            
    db.session.commit()


