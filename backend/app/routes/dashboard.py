from flask import Blueprint, jsonify
from app.models import db, User, Profile, Notification, ActivityLog, InterviewSession, History
from app.utils import token_required

dashboard_bp = Blueprint('dashboard', __name__)

@dashboard_bp.route('/summary', methods=['GET'])
@token_required
def get_summary(current_user):
    # Fetch latest interview session (active, failed, or completed)
    latest_session = InterviewSession.query.filter_by(
        user_id=current_user.id
    ).order_by(InterviewSession.created_at.desc()).first()

    current_stage_info = None
    if latest_session:
        stages_map = {
            1: "Upload Resume",
            2: "Select Job Role",
            3: "AI Resume Screening",
            4: "Aptitude Round",
            5: "Technical Interview",
            6: "Behavioral Interview",
            7: "Final AI Report"
        }
        current_stage_info = {
            'session_id': latest_session.id,
            'stage_number': latest_session.current_stage,
            'stage_name': stages_map.get(latest_session.current_stage, "Unknown"),
            'status': latest_session.status,
            'job_role': latest_session.job_role,
            'updated_at': latest_session.updated_at.isoformat() if latest_session.updated_at else None
        }

    # Counts
    unread_notifications = Notification.query.filter_by(
        user_id=current_user.id, 
        is_read=False
    ).count()

    total_assessments = History.query.filter_by(
        user_id=current_user.id
    ).count()

    # Recent activities (last 5)
    activities = ActivityLog.query.filter_by(
        user_id=current_user.id
    ).order_by(ActivityLog.created_at.desc()).limit(5).all()

    activity_list = [act.to_dict() for act in activities]

    # Quick profile details
    full_name = current_user.profile.full_name if current_user.profile else current_user.username

    return jsonify({
        'welcome_message': f"Welcome back, {full_name}!",
        'current_stage': current_stage_info,
        'stats': {
            'unread_notifications': unread_notifications,
            'total_assessments': total_assessments,
            'completed_rounds': total_assessments # in Phase 1, these match
        },
        'recent_activities': activity_list
    }), 200
