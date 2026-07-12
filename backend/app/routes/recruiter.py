from flask import Blueprint, request, jsonify, make_response
from app.models import db, User, InterviewSession, History, Report, ActivityLog, Notification, JobDescription, Resume, ResumeAnalysis, ATSResult, QuestionBank, AssessmentSession, AssessmentResult, WarningLog, InterviewQuestion, InterviewAnswer, BehavioralQuestion, BehavioralAnswer, BehavioralWarningLog
from app.utils import token_required
from app.pdf_generator import generate_pdf_report
import csv
from io import StringIO
import json

recruiter_bp = Blueprint('recruiter', __name__)

@recruiter_bp.route('/dashboard', methods=['GET'])
@token_required
def get_recruiter_dashboard_stats(current_user):
    """
    Returns summarized widgets metrics for recruiter homepage.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    total_candidates = User.query.filter_by(role='candidate').count()
    
    # Completed interviews (Stage 7 sessions)
    completed_interviews = InterviewSession.query.filter_by(current_stage=7).count()
    
    # Pending interviews (Stage 1 to 6 sessions)
    pending_interviews = InterviewSession.query.filter(
        InterviewSession.current_stage < 7, 
        InterviewSession.status == 'active'
    ).count()

    # Selected candidates (final_decision shortlisted)
    selected_candidates = Report.query.filter(Report.final_decision.in_(['Highly Recommended', 'Recommended'])).count()

    # Rejected candidates (final_decision == 'Not Recommended')
    rejected_candidates = Report.query.filter_by(final_decision='Not Recommended').count()

    return jsonify({
        'total_candidates': total_candidates,
        'completed_interviews': completed_interviews,
        'pending_interviews': pending_interviews,
        'selected_candidates': selected_candidates,
        'rejected_candidates': rejected_candidates
    }), 200


@recruiter_bp.route('/candidates', methods=['GET'])
@token_required
def get_recruiter_candidates_list(current_user):
    """
    Returns list of candidate status summaries, supporting sorting, filtering, and searches.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    search_query = request.args.get('search', '').strip()
    role_filter = request.args.get('role', '').strip()
    status_filter = request.args.get('status', '').strip()
    sort_by = request.args.get('sort_by', '').strip()

    query = User.query.filter_by(role='candidate')

    if search_query:
        query = query.filter(User.username.like(f"%{search_query}%"))

    candidates = query.all()
    records = []

    for c in candidates:
        session = InterviewSession.query.filter_by(user_id=c.id).order_by(InterviewSession.created_at.desc()).first()
        report = Report.query.filter_by(session_id=session.id).first() if session else None
        
        # Apply role filter
        if role_filter and (not session or session.job_role != role_filter):
            continue

        # Apply status filter
        if status_filter:
            rec_status = report.final_decision if report else 'Pending'
            if status_filter != rec_status:
                continue

        records.append({
            'user_id': c.id,
            'username': c.username,
            'email': c.email,
            'job_role': session.job_role if session else 'Not Started',
            'current_stage': session.current_stage if session else 1,
            'session_status': session.status if session else 'idle',
            'overall_score': report.overall_score if report else 0.0,
            'ats_score': report.ats_score if report else 0.0,
            'final_decision': report.final_decision if report else 'Pending',
            'completed_at': report.created_at.isoformat() if report and report.created_at else None
        })

    # Sort logic
    if sort_by == 'score_desc':
        records.sort(key=lambda x: x['overall_score'], reverse=True)
    elif sort_by == 'score_asc':
        records.sort(key=lambda x: x['overall_score'])
    elif sort_by == 'name':
        records.sort(key=lambda x: x['username'])

    return jsonify(records), 200


@recruiter_bp.route('/candidate/<int:user_id>', methods=['GET'])
@token_required
def get_recruiter_candidate_detail(current_user, user_id):
    """
    Returns full evaluation details, including transcripts and warnings log.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    candidate = User.query.get_or_404(user_id)
    
    session_id = request.args.get('session_id')
    if session_id:
        session = InterviewSession.query.filter_by(id=session_id, user_id=candidate.id).first_or_404()
    else:
        session = InterviewSession.query.filter_by(user_id=candidate.id).order_by(InterviewSession.created_at.desc()).first()
    
    if not session:
        return jsonify({'message': 'Candidate has not started assessment.'}), 404

    report = Report.query.filter_by(session_id=session.id).first()
    
    if session.resume_path:
        resume = Resume.query.filter_by(user_id=candidate.id, filepath=session.resume_path).first()
        if not resume:
            resume = Resume.query.filter_by(user_id=candidate.id).order_by(Resume.uploaded_at.desc()).first()
    else:
        resume = Resume.query.filter_by(user_id=candidate.id).order_by(Resume.uploaded_at.desc()).first()
        
    resume_analysis = resume.analysis.to_dict() if resume and resume.analysis else None

    # Fetch Technical Q&A list
    tech_questions = InterviewQuestion.query.filter_by(interview_session_id=session.id).order_by(InterviewQuestion.question_number.asc()).all()
    tech_qa = []
    for q in tech_questions:
        ans = q.answers[0] if q.answers else None
        tech_qa.append({
            'question_number': q.question_number,
            'category': q.category,
            'difficulty': q.difficulty,
            'question_text': q.question_text,
            'code_snippet': q.code_snippet,
            'answer_text': ans.answer_text if ans else None,
            'code_submitted': ans.code_submitted if ans else None,
            'evaluation_score': ans.evaluation_score if ans else 0.0,
            'evaluation_feedback': ans.evaluation_feedback if ans else None,
            'code_correctness': ans.code_correctness if ans else 0.0,
            'code_complexity': ans.code_complexity if ans else None
        })

    # Fetch Behavioral Q&A list
    beh_questions = BehavioralQuestion.query.filter_by(interview_session_id=session.id).order_by(BehavioralQuestion.question_number.asc()).all()
    beh_qa = []
    for q in beh_questions:
        ans = q.answers[0] if q.answers else None
        beh_qa.append({
            'question_number': q.question_number,
            'category': q.category,
            'question_text': q.question_text,
            'answer_text': ans.answer_text if ans else None,
            'professionalism_score': ans.professionalism_score if ans else 0.0,
            'behavior_score': ans.behavior_score if ans else 0.0,
            'communication_score': ans.communication_score if ans else 0.0,
            'speaking_speed': ans.speaking_speed if ans else 0,
            'filler_words_count': ans.filler_words_count if ans else 0,
            'confidence_score': ans.confidence_score if ans else 0.0
        })

    # Fetch Warnings
    warnings_list = []
    apt_sess = AssessmentSession.query.filter_by(interview_session_id=session.id).first()
    if apt_sess:
        for w in apt_sess.warnings:
            warnings_list.append({
                'round': 'Aptitude Assessment',
                'warning_type': w.warning_type,
                'description': w.description,
                'logged_at': w.logged_at.isoformat() if w.logged_at else None
            })

    for w in session.behavioral_warning_logs:
        warnings_list.append({
            'round': 'Behavioral HR Interview',
            'warning_type': w.warning_type,
            'description': w.description,
            'logged_at': w.logged_at.isoformat() if w.logged_at else None
        })

    # List all attempts
    all_sessions = InterviewSession.query.filter_by(user_id=candidate.id).order_by(InterviewSession.created_at.desc()).all()
    attempts_list = []
    for s in all_sessions:
        r = Report.query.filter_by(session_id=s.id).first()
        attempts_list.append({
            'session_id': s.id,
            'attempt_number': s.attempt_number,
            'job_role': s.job_role,
            'current_stage': s.current_stage,
            'status': s.status,
            'overall_score': r.overall_score if r else 0.0,
            'final_decision': r.final_decision if r else ('Failed' if s.status == 'failed' else 'Pending'),
            'created_at': s.created_at.isoformat() if s.created_at else None
        })

    # If report doesn't exist but they have ATSResult, load it as mock report
    report_data = None
    if report:
        report_data = report.to_dict()
    else:
        from app.models import ATSResult, SkillMatch
        # Find ATSResult specifically for this session's resume or the latest
        ats_res = None
        if resume:
            ats_res = ATSResult.query.filter_by(user_id=candidate.id, resume_id=resume.id).first()
        if not ats_res:
            ats_res = ATSResult.query.filter_by(user_id=candidate.id).order_by(ATSResult.created_at.desc()).first()
            
        if ats_res:
            gap = SkillMatch.query.filter_by(ats_result_id=ats_res.id).first()
            gap_dict = gap.to_dict() if gap else {}
            
            import json
            try:
                strengths_list = json.loads(ats_res.strengths) if ats_res.strengths else []
            except Exception:
                strengths_list = [ats_res.strengths] if ats_res.strengths else []
                
            try:
                weaknesses_list = json.loads(ats_res.weaknesses) if ats_res.weaknesses else []
            except Exception:
                weaknesses_list = [ats_res.weaknesses] if ats_res.weaknesses else []
                
            try:
                suggestions_list = json.loads(ats_res.suggestions) if ats_res.suggestions else []
            except Exception:
                suggestions_list = [ats_res.suggestions] if ats_res.suggestions else []

            report_data = {
                'id': ats_res.id,
                'created_at': ats_res.created_at.isoformat() if ats_res.created_at else '',
                'final_decision': ats_res.decision or 'Not Recommended',
                'ats_score': ats_res.overall_ats_score,
                'resume_match': ats_res.skill_match_score,
                'summary': ats_res.summary or 'ATS Screening failed. Resume does not meet requirements.',
                'strengths': strengths_list,
                'weaknesses': weaknesses_list,
                'missing_skills': gap_dict.get('missing_skills', []),
                'recommended_learning': suggestions_list,
                'aptitude_score': 0,
                'technical_rating': 0,
                'coding_score': 0,
                'behavioral_rating': 0,
                'communication_score': 0,
                'professionalism_score': 0,
                'confidence_score': 0,
                'eye_contact_score': 0,
                'integrity_score': 0,
                'overall_score': ats_res.overall_ats_score
            }

    return jsonify({
        'candidate': {
            'id': candidate.id,
            'username': candidate.username,
            'email': candidate.email,
            'profile': candidate.profile.to_dict() if candidate.profile else None
        },
        'session': {
            'id': session.id,
            'job_role': session.job_role,
            'current_stage': session.current_stage,
            'status': session.status,
            'attempt_number': session.attempt_number
        },
        'report': report_data,
        'resume_analysis': resume_analysis,
        'technical_qa': tech_qa,
        'behavioral_qa': beh_qa,
        'warnings': warnings_list,
        'attempts': attempts_list
    }), 200


@recruiter_bp.route('/candidate/<int:user_id>/action', methods=['POST'])
@token_required
def post_candidate_hiring_action(current_user, user_id):
    """
    Sets candidate status recommendation to Shortlisted or Rejected.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    data = request.get_json() or {}
    action = data.get('action')
    session_id = data.get('session_id')

    if action not in ['Shortlist', 'Reject']:
        return jsonify({'message': 'Invalid action parameter.'}), 400

    candidate = User.query.get_or_404(user_id)
    if session_id:
        session = InterviewSession.query.filter_by(id=session_id, user_id=candidate.id).first()
    else:
        session = InterviewSession.query.filter_by(user_id=candidate.id).order_by(InterviewSession.created_at.desc()).first()
    
    if not session:
        return jsonify({'message': 'Interview session not found.'}), 404

    report = Report.query.filter_by(session_id=session.id).first()
    if not report:
        return jsonify({'message': 'Report dossier not compiled yet.'}), 400

    try:
        report.final_decision = 'Highly Recommended' if action == 'Shortlist' else 'Not Recommended'
        
        message_body = (
            f"Congratulations! You have been shortlisted by the recruiting team for the {session.job_role} opening."
            if action == 'Shortlist' else
            f"Thank you for your time. The recruiting team has concluded review of your evaluation report for {session.job_role}."
        )
        notif = Notification(
            user_id=candidate.id,
            title="Recruitment Update",
            message=message_body,
            type="assessment_update"
        )
        db.session.add(notif)

        log = ActivityLog(
            user_id=current_user.id,
            action=f"Recruiter set Candidate {candidate.username} report decision to {action}",
            ip_address=request.remote_addr
        )
        db.session.add(log)

        db.session.commit()
        return jsonify({
            'message': f'Candidate successfully set to: {action}',
            'report': report.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Action failed: {str(e)}'}), 500


@recruiter_bp.route('/job-description', methods=['POST'])
@token_required
def create_job_opening(current_user):
    """
    Creates a new JobOpening.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    data = request.get_json() or {}
    title = data.get('title', '').strip()
    required_skills = data.get('required_skills', [])
    preferred_skills = data.get('preferred_skills', [])
    experience_years = data.get('experience_years')
    responsibilities = data.get('responsibilities', [])
    description_text = data.get('description_text', '').strip()

    if not title or not required_skills or not experience_years or not responsibilities:
        return jsonify({'message': 'Missing required fields.'}), 400

    existing = JobDescription.query.filter_by(title=title).first()
    if existing:
        return jsonify({'message': 'Job Opening with this title already exists.'}), 400

    try:
        jd = JobDescription(
            title=title,
            required_skills=json.dumps(required_skills),
            preferred_skills=json.dumps(preferred_skills),
            experience_years=int(experience_years),
            responsibilities=json.dumps(responsibilities),
            description_text=description_text
        )
        db.session.add(jd)
        
        log = ActivityLog(
            user_id=current_user.id,
            action=f"Recruiter created Job Opening: {title}",
            ip_address=request.remote_addr
        )
        db.session.add(log)

        db.session.commit()
        return jsonify({
            'message': 'Job Opening created successfully.',
            'job': jd.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to create job opening: {str(e)}'}), 500


@recruiter_bp.route('/invite', methods=['POST'])
@token_required
def invite_candidate_endpoint(current_user):
    """
    Logs an in-app invite warning canditate user.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    data = request.get_json() or {}
    email = data.get('email', '').strip()
    job_role = data.get('job_role', '').strip()

    if not email or not job_role:
        return jsonify({'message': 'Candidate email and job role are required.'}), 400

    candidate = User.query.filter_by(email=email).first()
    if not candidate:
        return jsonify({'message': 'No candidate user registered with this email.'}), 404

    try:
        notif = Notification(
            user_id=candidate.id,
            title="Recruitment Invitation",
            message=f"You have been invited by the recruiter to start the assessment process for the {job_role} role.",
            type="interview_invite"
        )
        db.session.add(notif)
        
        log = ActivityLog(
            user_id=current_user.id,
            action=f"Recruiter invited {email} for {job_role}",
            ip_address=request.remote_addr
        )
        db.session.add(log)

        db.session.commit()
        return jsonify({'message': f'Invitation successfully logged for {email}.'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': f'Failed to log invitation: {str(e)}'}), 500


@recruiter_bp.route('/export/excel', methods=['GET'])
@token_required
def export_candidates_csv(current_user):
    """
    Exports candidates data dossier into downloadable CSV.
    """
    if current_user.role not in ['recruiter', 'hr']:
        return jsonify({'message': 'Unauthorized access.'}), 403

    candidates = User.query.filter_by(role='candidate').all()
    
    si = StringIO()
    cw = csv.writer(si)
    
    cw.writerow([
        'Candidate ID', 'Username', 'Email', 'Job Role', 'Current Stage', 'Status',
        'ATS Score %', 'Aptitude Score %', 'Technical Score %', 'Coding Correctness %',
        'Behavioral Fit %', 'Communication %', 'Confidence %', 'Eye Contact %',
        'Integrity %', 'Overall Score %', 'Final Recommendation'
    ])
    
    for c in candidates:
        session = InterviewSession.query.filter_by(user_id=c.id).order_by(InterviewSession.created_at.desc()).first()
        report = Report.query.filter_by(session_id=session.id).first() if session else None
        
        if report:
            cw.writerow([
                c.id, c.username, c.email, session.job_role, session.current_stage, session.status,
                report.ats_score, report.aptitude_score, report.technical_rating, report.coding_score,
                report.behavioral_rating, report.communication_score, report.confidence_score,
                report.eye_contact_score, report.integrity_score, report.overall_score, report.final_decision
            ])
        else:
            cw.writerow([
                c.id, c.username, c.email, session.job_role if session else 'Not Started',
                session.current_stage if session else 1, session.status if session else 'idle',
                0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'Pending'
            ])

    output = make_response(si.getvalue())
    output.headers["Content-Disposition"] = "attachment; filename=candidates_export.csv"
    output.headers["Content-type"] = "text/csv"
    return output
