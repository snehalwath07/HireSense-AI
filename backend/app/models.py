from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import bcrypt

db = SQLAlchemy()

def safe_json_list(val):
    if not val:
        return []
    import json
    try:
        parsed = json.loads(val)
        if isinstance(parsed, list):
            return [str(item) for item in parsed]
        if isinstance(parsed, str):
            val = parsed
        else:
            return [str(parsed)]
    except Exception:
        pass

    if isinstance(val, str):
        val = val.strip()
        if not val:
            return []
        if ',' in val:
            return [item.strip() for item in val.split(',') if item.strip()]
        if '\n' in val:
            return [item.strip() for item in val.split('\n') if item.strip()]
        return [val]
    
    return []

class User(db.Model):
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    mobile_number = db.Column(db.String(20), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='candidate') # 'candidate', 'recruiter', 'hr'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = db.Column(db.DateTime, nullable=True)

    # Relationships
    profile = db.relationship('Profile', backref='user', uselist=False, cascade="all, delete-orphan")
    settings = db.relationship('Setting', backref='user', uselist=False, cascade="all, delete-orphan")
    notifications = db.relationship('Notification', backref='user', lazy=True, cascade="all, delete-orphan")
    activity_logs = db.relationship('ActivityLog', backref='user', lazy=True, cascade="all, delete-orphan")
    interview_sessions = db.relationship('InterviewSession', backref='user', lazy=True, cascade="all, delete-orphan")
    history = db.relationship('History', backref='user', lazy=True, cascade="all, delete-orphan")
    reports = db.relationship('Report', backref='user', lazy=True, cascade="all, delete-orphan")

    def set_password(self, password):
        salt = bcrypt.gensalt()
        self.password_hash = bcrypt.hashpw(password.encode('utf-8'), salt).decode('utf-8')

    def check_password(self, password):
        return bcrypt.checkpw(password.encode('utf-8'), self.password_hash.encode('utf-8'))

    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'mobile_number': self.mobile_number,
            'role': self.role,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }


class Profile(db.Model):
    __tablename__ = 'profiles'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    full_name = db.Column(db.String(100), nullable=False)
    profile_image = db.Column(db.String(255), nullable=True)
    bio = db.Column(db.Text, nullable=True)
    resume_url = db.Column(db.String(255), nullable=True)
    job_role = db.Column(db.String(100), nullable=True)
    skills = db.Column(db.String(255), nullable=True) # comma separated
    experience_years = db.Column(db.Integer, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'full_name': self.full_name,
            'profile_image': self.profile_image,
            'bio': self.bio,
            'resume_url': self.resume_url,
            'job_role': self.job_role,
            'skills': self.skills,
            'experience_years': self.experience_years
        }


class Notification(db.Model):
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(50), nullable=False, default='system') # 'login_alert', 'assessment_update', 'interview_invite', 'system'
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type,
            'is_read': self.is_read,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class Setting(db.Model):
    __tablename__ = 'settings'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), unique=True, nullable=False)
    language = db.Column(db.String(10), default='en')
    notifications_enabled = db.Column(db.Boolean, default=True)
    privacy_profile_visible = db.Column(db.Boolean, default=True)
    security_two_factor = db.Column(db.Boolean, default=False)
    theme = db.Column(db.String(10), default='dark')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'language': self.language,
            'notifications_enabled': self.notifications_enabled,
            'privacy_profile_visible': self.privacy_profile_visible,
            'security_two_factor': self.security_two_factor,
            'theme': self.theme
        }


class ActivityLog(db.Model):
    __tablename__ = 'activity_logs'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(255), nullable=False)
    ip_address = db.Column(db.String(50), nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'action': self.action,
            'ip_address': self.ip_address,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class InterviewSession(db.Model):
    __tablename__ = 'interview_sessions'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    current_stage = db.Column(db.Integer, default=1) # 1 to 7
    status = db.Column(db.String(50), default='active') # 'active', 'completed', 'failed'
    job_role = db.Column(db.String(100), nullable=True)
    resume_path = db.Column(db.String(255), nullable=True)
    attempt_number = db.Column(db.Integer, default=1, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    report = db.relationship('Report', backref='session', uselist=False, cascade="all, delete-orphan")
    interview_questions = db.relationship('InterviewQuestion', backref='session', lazy=True, cascade="all, delete-orphan")
    conversation_memories = db.relationship('ConversationMemory', backref='session', lazy=True, cascade="all, delete-orphan")
    behavioral_questions = db.relationship('BehavioralQuestion', backref='session', lazy=True, cascade="all, delete-orphan")
    behavioral_warning_logs = db.relationship('BehavioralWarningLog', backref='session', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'current_stage': self.current_stage,
            'status': self.status,
            'job_role': self.job_role,
            'resume_path': self.resume_path,
            'attempt_number': self.attempt_number,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class History(db.Model):
    __tablename__ = 'histories'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    assessment_name = db.Column(db.String(150), nullable=False)
    job_role = db.Column(db.String(100), nullable=False)
    completed_at = db.Column(db.DateTime, default=datetime.utcnow)
    score = db.Column(db.Integer, nullable=True)
    status = db.Column(db.String(50), nullable=False) # 'Passed', 'Failed', 'Completed'

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'assessment_name': self.assessment_name,
            'job_role': self.job_role,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'score': self.score,
            'status': self.status
        }


class Report(db.Model):
    __tablename__ = 'reports'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    session_id = db.Column(db.Integer, db.ForeignKey('interview_sessions.id'), nullable=False)
    summary = db.Column(db.Text, nullable=True)
    technical_rating = db.Column(db.Float, nullable=True)
    behavioral_rating = db.Column(db.Float, nullable=True)
    aptitude_score = db.Column(db.Integer, nullable=True)
    final_decision = db.Column(db.String(50), nullable=True) # 'Highly Recommended', 'Recommended', 'Needs Improvement', 'Not Recommended'
    ats_score = db.Column(db.Float, nullable=True)
    resume_match = db.Column(db.Float, nullable=True)
    coding_score = db.Column(db.Float, nullable=True)
    professionalism_score = db.Column(db.Float, nullable=True)
    communication_score = db.Column(db.Float, nullable=True)
    eye_contact_score = db.Column(db.Float, nullable=True)
    confidence_score = db.Column(db.Float, nullable=True)
    integrity_score = db.Column(db.Float, nullable=True)
    overall_score = db.Column(db.Float, nullable=True)
    strengths = db.Column(db.Text, nullable=True) # JSON list
    weaknesses = db.Column(db.Text, nullable=True) # JSON list
    missing_skills = db.Column(db.Text, nullable=True) # JSON list
    recommended_learning = db.Column(db.Text, nullable=True) # JSON list
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'session_id': self.session_id,
            'summary': self.summary,
            'technical_rating': self.technical_rating,
            'behavioral_rating': self.behavioral_rating,
            'aptitude_score': self.aptitude_score,
            'final_decision': self.final_decision,
            'ats_score': self.ats_score,
            'resume_match': self.resume_match,
            'coding_score': self.coding_score,
            'professionalism_score': self.professionalism_score,
            'communication_score': self.communication_score,
            'eye_contact_score': self.eye_contact_score,
            'confidence_score': self.confidence_score,
            'integrity_score': self.integrity_score,
            'overall_score': self.overall_score,
            'strengths': safe_json_list(self.strengths),
            'weaknesses': safe_json_list(self.weaknesses),
            'missing_skills': safe_json_list(self.missing_skills),
            'recommended_learning': safe_json_list(self.recommended_learning),
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class JobDescription(db.Model):
    __tablename__ = 'job_descriptions'

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(100), unique=True, nullable=False)
    required_skills = db.Column(db.Text, nullable=False) # JSON list
    preferred_skills = db.Column(db.Text, nullable=True) # JSON list
    experience_years = db.Column(db.Integer, nullable=False)
    responsibilities = db.Column(db.Text, nullable=False) # JSON list
    description_text = db.Column(db.Text, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'required_skills': safe_json_list(self.required_skills),
            'preferred_skills': safe_json_list(self.preferred_skills),
            'experience_years': self.experience_years,
            'responsibilities': safe_json_list(self.responsibilities),
            'description_text': self.description_text
        }


class Resume(db.Model):
    __tablename__ = 'resumes'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    filename = db.Column(db.String(255), nullable=False)
    filepath = db.Column(db.String(255), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)
    uploaded_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    analysis = db.relationship('ResumeAnalysis', backref='resume', uselist=False, cascade="all, delete-orphan")
    ats_results = db.relationship('ATSResult', backref='resume', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'filename': self.filename,
            'file_size': self.file_size,
            'uploaded_at': self.uploaded_at.isoformat() if self.uploaded_at else None
        }


class ResumeAnalysis(db.Model):
    __tablename__ = 'resume_analyses'

    id = db.Column(db.Integer, primary_key=True)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), unique=True, nullable=False)
    candidate_name = db.Column(db.String(100), nullable=True)
    email = db.Column(db.String(120), nullable=True)
    phone = db.Column(db.String(50), nullable=True)
    skills = db.Column(db.Text, nullable=True) # JSON list
    education = db.Column(db.Text, nullable=True) # JSON list or string
    projects = db.Column(db.Text, nullable=True) # JSON list
    experience = db.Column(db.Text, nullable=True) # JSON list or string
    certifications = db.Column(db.Text, nullable=True) # JSON list
    languages = db.Column(db.Text, nullable=True) # JSON list (prog languages)
    tools = db.Column(db.Text, nullable=True) # JSON list
    soft_skills = db.Column(db.Text, nullable=True) # JSON list
    resume_quality_score = db.Column(db.Float, nullable=True)
    resume_completeness = db.Column(db.Float, nullable=True)
    experience_years = db.Column(db.Integer, nullable=True)

    def to_dict(self):
        return {
            'id': self.id,
            'resume_id': self.resume_id,
            'candidate_name': self.candidate_name,
            'email': self.email,
            'phone': self.phone,
            'skills': safe_json_list(self.skills),
            'education': safe_json_list(self.education),
            'projects': safe_json_list(self.projects),
            'experience': safe_json_list(self.experience),
            'certifications': safe_json_list(self.certifications),
            'languages': safe_json_list(self.languages),
            'tools': safe_json_list(self.tools),
            'soft_skills': safe_json_list(self.soft_skills),
            'resume_quality_score': self.resume_quality_score,
            'resume_completeness': self.resume_completeness,
            'experience_years': self.experience_years
        }


class ATSResult(db.Model):
    __tablename__ = 'ats_results'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    resume_id = db.Column(db.Integer, db.ForeignKey('resumes.id'), nullable=False)
    job_description_id = db.Column(db.Integer, db.ForeignKey('job_descriptions.id'), nullable=False)
    
    keyword_match_score = db.Column(db.Float, nullable=False)
    skill_match_score = db.Column(db.Float, nullable=False)
    experience_match_score = db.Column(db.Float, nullable=False)
    education_match_score = db.Column(db.Float, nullable=False)
    project_relevance_score = db.Column(db.Float, nullable=False)
    certification_match_score = db.Column(db.Float, nullable=False)
    
    overall_ats_score = db.Column(db.Float, nullable=False)
    job_match_score = db.Column(db.Float, nullable=False)
    project_quality_score = db.Column(db.Float, nullable=False)
    
    summary = db.Column(db.Text, nullable=True)
    strengths = db.Column(db.Text, nullable=True) # JSON list
    weaknesses = db.Column(db.Text, nullable=True) # JSON list
    suggestions = db.Column(db.Text, nullable=True) # JSON list
    decision = db.Column(db.String(50), nullable=False) # 'Qualified', 'Not Qualified'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    skill_match = db.relationship('SkillMatch', backref='ats_result', uselist=False, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'resume_id': self.resume_id,
            'job_description_id': self.job_description_id,
            'keyword_match_score': self.keyword_match_score,
            'skill_match_score': self.skill_match_score,
            'experience_match_score': self.experience_match_score,
            'education_match_score': self.education_match_score,
            'project_relevance_score': self.project_relevance_score,
            'certification_match_score': self.certification_match_score,
            'overall_ats_score': self.overall_ats_score,
            'job_match_score': self.job_match_score,
            'project_quality_score': self.project_quality_score,
            'summary': self.summary,
            'strengths': safe_json_list(self.strengths),
            'weaknesses': safe_json_list(self.weaknesses),
            'suggestions': safe_json_list(self.suggestions),
            'decision': self.decision,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class SkillMatch(db.Model):
    __tablename__ = 'skill_matches'

    id = db.Column(db.Integer, primary_key=True)
    ats_result_id = db.Column(db.Integer, db.ForeignKey('ats_results.id'), unique=True, nullable=False)
    matched_skills = db.Column(db.Text, nullable=True) # JSON list
    missing_skills = db.Column(db.Text, nullable=True) # JSON list
    recommended_skills = db.Column(db.Text, nullable=True) # JSON list
    weak_areas = db.Column(db.Text, nullable=True) # JSON list
    strong_areas = db.Column(db.Text, nullable=True) # JSON list

    def to_dict(self):
        return {
            'id': self.id,
            'ats_result_id': self.ats_result_id,
            'matched_skills': safe_json_list(self.matched_skills),
            'missing_skills': safe_json_list(self.missing_skills),
            'recommended_skills': safe_json_list(self.recommended_skills),
            'weak_areas': safe_json_list(self.weak_areas),
            'strong_areas': safe_json_list(self.strong_areas)
        }


class QuestionBank(db.Model):
    __tablename__ = 'question_bank'
    id = db.Column(db.Integer, primary_key=True)
    category = db.Column(db.String(100), nullable=False) # e.g. "Logical Reasoning", "Quantitative Aptitude"
    difficulty = db.Column(db.String(20), nullable=False) # "Easy", "Medium", "Hard"
    question_text = db.Column(db.Text, nullable=False)
    code_snippet = db.Column(db.Text, nullable=True) # For coding MCQs
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    options = db.relationship('QuestionOption', backref='question', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'category': self.category,
            'difficulty': self.difficulty,
            'question_text': self.question_text,
            'code_snippet': self.code_snippet,
            'options': [opt.to_dict() for opt in self.options]
        }


class QuestionOption(db.Model):
    __tablename__ = 'question_options'
    id = db.Column(db.Integer, primary_key=True)
    question_id = db.Column(db.Integer, db.ForeignKey('question_bank.id'), nullable=False)
    option_text = db.Column(db.String(255), nullable=False)
    is_correct = db.Column(db.Boolean, default=False, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'option_text': self.option_text
        }


class AssessmentSession(db.Model):
    __tablename__ = 'assessment_sessions'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    interview_session_id = db.Column(db.Integer, db.ForeignKey('interview_sessions.id'), nullable=False)
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    expires_at = db.Column(db.DateTime, nullable=False)
    completed_at = db.Column(db.DateTime, nullable=True)
    status = db.Column(db.String(50), default='active') # 'active', 'completed', 'terminated'
    total_questions = db.Column(db.Integer, default=50)

    # Relationships
    answers = db.relationship('CandidateAnswer', backref='session', lazy=True, cascade="all, delete-orphan")
    warnings = db.relationship('WarningLog', backref='session', lazy=True, cascade="all, delete-orphan")
    result = db.relationship('AssessmentResult', backref='session', uselist=False, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'interview_session_id': self.interview_session_id,
            'started_at': self.started_at.isoformat() if self.started_at else None,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'completed_at': self.completed_at.isoformat() if self.completed_at else None,
            'status': self.status,
            'total_questions': self.total_questions
        }


class CandidateAnswer(db.Model):
    __tablename__ = 'candidate_answers'
    id = db.Column(db.Integer, primary_key=True)
    assessment_session_id = db.Column(db.Integer, db.ForeignKey('assessment_sessions.id'), nullable=False)
    question_id = db.Column(db.Integer, db.ForeignKey('question_bank.id'), nullable=False)
    selected_option_id = db.Column(db.Integer, db.ForeignKey('question_options.id'), nullable=True)
    is_marked_review = db.Column(db.Boolean, default=False)
    answered_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    question = db.relationship('QuestionBank')

    def to_dict(self):
        return {
            'id': self.id,
            'assessment_session_id': self.assessment_session_id,
            'question_id': self.question_id,
            'selected_option_id': self.selected_option_id,
            'is_marked_review': self.is_marked_review
        }


class WarningLog(db.Model):
    __tablename__ = 'warning_logs'
    id = db.Column(db.Integer, primary_key=True)
    assessment_session_id = db.Column(db.Integer, db.ForeignKey('assessment_sessions.id'), nullable=False)
    warning_type = db.Column(db.String(100), nullable=False) # e.g. 'tab_switch', 'fullscreen_exit', 'no_face'
    description = db.Column(db.String(255), nullable=True)
    logged_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'assessment_session_id': self.assessment_session_id,
            'warning_type': self.warning_type,
            'description': self.description,
            'logged_at': self.logged_at.isoformat() if self.logged_at else None
        }


class AssessmentResult(db.Model):
    __tablename__ = 'assessment_results'
    id = db.Column(db.Integer, primary_key=True)
    assessment_session_id = db.Column(db.Integer, db.ForeignKey('assessment_sessions.id'), nullable=False)
    correct_answers = db.Column(db.Integer, nullable=False)
    wrong_answers = db.Column(db.Integer, nullable=False)
    unanswered = db.Column(db.Integer, nullable=False)
    accuracy = db.Column(db.Float, nullable=False)
    time_taken_seconds = db.Column(db.Integer, nullable=False)
    section_scores = db.Column(db.Text, nullable=False) # JSON object mapping category -> float score
    overall_score = db.Column(db.Float, nullable=False) # Percentage (e.g. 74.5)
    decision = db.Column(db.String(50), nullable=False) # 'Passed', 'Failed'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        import json
        try:
            sec_scores = json.loads(self.section_scores)
            if not isinstance(sec_scores, dict):
                sec_scores = {}
        except Exception:
            sec_scores = {}
        return {
            'id': self.id,
            'assessment_session_id': self.assessment_session_id,
            'correct_answers': self.correct_answers,
            'wrong_answers': self.wrong_answers,
            'unanswered': self.unanswered,
            'accuracy': self.accuracy,
            'time_taken_seconds': self.time_taken_seconds,
            'section_scores': sec_scores,
            'overall_score': self.overall_score,
            'decision': self.decision,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class InterviewQuestion(db.Model):
    __tablename__ = 'interview_questions'
    id = db.Column(db.Integer, primary_key=True)
    interview_session_id = db.Column(db.Integer, db.ForeignKey('interview_sessions.id'), nullable=False)
    question_number = db.Column(db.Integer, nullable=False)
    category = db.Column(db.String(100), nullable=False) # e.g. 'Project', 'System Design', 'Coding'
    difficulty = db.Column(db.String(50), nullable=False) # 'Easy', 'Medium', 'Hard', 'Expert'
    question_text = db.Column(db.Text, nullable=False)
    code_snippet = db.Column(db.Text, nullable=True) # If it's a coding challenge
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    answers = db.relationship('InterviewAnswer', backref='question', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'interview_session_id': self.interview_session_id,
            'question_number': self.question_number,
            'category': self.category,
            'difficulty': self.difficulty,
            'question_text': self.question_text,
            'code_snippet': self.code_snippet,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class InterviewAnswer(db.Model):
    __tablename__ = 'interview_answers'
    id = db.Column(db.Integer, primary_key=True)
    interview_question_id = db.Column(db.Integer, db.ForeignKey('interview_questions.id'), nullable=False)
    answer_text = db.Column(db.Text, nullable=False) # Speech recognition transcript
    professionalism_rating = db.Column(db.Float, nullable=False, default=100.0) # 0 to 100
    evaluation_score = db.Column(db.Float, nullable=False) # 0 to 100
    evaluation_feedback = db.Column(db.Text, nullable=False)
    filler_words_count = db.Column(db.Integer, default=0)
    code_submitted = db.Column(db.Text, nullable=True)
    code_correctness = db.Column(db.Float, nullable=True)
    code_complexity = db.Column(db.String(100), nullable=True)
    answered_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'interview_question_id': self.interview_question_id,
            'answer_text': self.answer_text,
            'professionalism_rating': self.professionalism_rating,
            'evaluation_score': self.evaluation_score,
            'evaluation_feedback': self.evaluation_feedback,
            'filler_words_count': self.filler_words_count,
            'code_submitted': self.code_submitted,
            'code_correctness': self.code_correctness,
            'code_complexity': self.code_complexity,
            'answered_at': self.answered_at.isoformat() if self.answered_at else None
        }


class ConversationMemory(db.Model):
    __tablename__ = 'conversation_memories'
    id = db.Column(db.Integer, primary_key=True)
    interview_session_id = db.Column(db.Integer, db.ForeignKey('interview_sessions.id'), nullable=False)
    memory_key = db.Column(db.String(100), nullable=False) # e.g. 'used_flask'
    memory_value = db.Column(db.Text, nullable=False) # e.g. 'Used Flask for building rest APIs'
    logged_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'interview_session_id': self.interview_session_id,
            'memory_key': self.memory_key,
            'memory_value': self.memory_value,
            'logged_at': self.logged_at.isoformat() if self.logged_at else None
        }


class BehavioralQuestion(db.Model):
    __tablename__ = 'behavioral_questions'
    id = db.Column(db.Integer, primary_key=True)
    interview_session_id = db.Column(db.Integer, db.ForeignKey('interview_sessions.id'), nullable=False)
    question_number = db.Column(db.Integer, nullable=False)
    category = db.Column(db.String(100), nullable=False) # e.g. 'Leadership', 'Conflict Resolution'
    question_text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    answers = db.relationship('BehavioralAnswer', backref='question', lazy=True, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            'id': self.id,
            'interview_session_id': self.interview_session_id,
            'question_number': self.question_number,
            'category': self.category,
            'question_text': self.question_text,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class BehavioralAnswer(db.Model):
    __tablename__ = 'behavioral_answers'
    id = db.Column(db.Integer, primary_key=True)
    behavioral_question_id = db.Column(db.Integer, db.ForeignKey('behavioral_questions.id'), nullable=False)
    answer_text = db.Column(db.Text, nullable=False) # speech recognition transcript
    professionalism_score = db.Column(db.Float, nullable=False) # 0 to 100
    behavior_score = db.Column(db.Float, nullable=False) # 0 to 100
    communication_score = db.Column(db.Float, nullable=False) # 0 to 100
    speaking_speed = db.Column(db.Integer, nullable=False) # WPM
    filler_words_count = db.Column(db.Integer, default=0)
    confidence_score = db.Column(db.Float, nullable=False) # 0 to 100
    grammar_score = db.Column(db.Float, nullable=False) # 0 to 100
    vocabulary_score = db.Column(db.Float, nullable=False) # 0 to 100
    answered_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'behavioral_question_id': self.behavioral_question_id,
            'answer_text': self.answer_text,
            'professionalism_score': self.professionalism_score,
            'behavior_score': self.behavior_score,
            'communication_score': self.communication_score,
            'speaking_speed': self.speaking_speed,
            'filler_words_count': self.filler_words_count,
            'confidence_score': self.confidence_score,
            'grammar_score': self.grammar_score,
            'vocabulary_score': self.vocabulary_score,
            'answered_at': self.answered_at.isoformat() if self.answered_at else None
        }


class BehavioralWarningLog(db.Model):
    __tablename__ = 'behavioral_warning_logs'
    id = db.Column(db.Integer, primary_key=True)
    interview_session_id = db.Column(db.Integer, db.ForeignKey('interview_sessions.id'), nullable=False)
    warning_type = db.Column(db.String(100), nullable=False) # e.g. 'Looking Away', 'No Face', 'Tab Switch'
    description = db.Column(db.String(255), nullable=True)
    logged_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'interview_session_id': self.interview_session_id,
            'warning_type': self.warning_type,
            'description': self.description,
            'logged_at': self.logged_at.isoformat() if self.logged_at else None
        }




