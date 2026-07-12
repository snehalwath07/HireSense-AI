from flask import Blueprint, request, jsonify
from app.models import db, Setting, ActivityLog
from app.utils import token_required

settings_bp = Blueprint('settings', __name__)

@settings_bp.route('', methods=['GET'])
@token_required
def get_settings(current_user):
    settings = current_user.settings
    if not settings:
        return jsonify({'message': 'Settings not found.'}), 404
    return jsonify(settings.to_dict()), 200

@settings_bp.route('/update', methods=['PUT'])
@token_required
def update_settings(current_user):
    settings = current_user.settings
    if not settings:
        return jsonify({'message': 'Settings not found.'}), 404

    data = request.get_json() or {}

    settings.language = data.get('language', settings.language)
    
    if 'notifications_enabled' in data:
        settings.notifications_enabled = bool(data['notifications_enabled'])
        
    if 'privacy_profile_visible' in data:
        settings.privacy_profile_visible = bool(data['privacy_profile_visible'])
        
    if 'security_two_factor' in data:
        settings.security_two_factor = bool(data['security_two_factor'])
        
    settings.theme = data.get('theme', settings.theme)

    try:
        log = ActivityLog(
            user_id=current_user.id,
            action=f"Updated settings (Theme: {settings.theme})",
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({
            'message': 'Settings updated successfully!',
            'settings': settings.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Failed to update settings.'}), 500
