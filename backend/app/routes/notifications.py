from flask import Blueprint, jsonify
from app.models import db, Notification
from app.utils import token_required

notifications_bp = Blueprint('notifications', __name__)

@notifications_bp.route('', methods=['GET'])
@token_required
def get_notifications(current_user):
    notifications = Notification.query.filter_by(
        user_id=current_user.id
    ).order_by(Notification.created_at.desc()).all()
    
    return jsonify([notif.to_dict() for notif in notifications]), 200


@notifications_bp.route('/<int:notif_id>/read', methods=['PUT'])
@token_required
def mark_read(current_user, notif_id):
    notif = Notification.query.filter_by(id=notif_id, user_id=current_user.id).first()
    if not notif:
        return jsonify({'message': 'Notification not found.'}), 404
        
    notif.is_read = True
    db.session.commit()
    return jsonify({'message': 'Notification marked as read.', 'notification': notif.to_dict()}), 200


@notifications_bp.route('/read-all', methods=['PUT'])
@token_required
def mark_all_read(current_user):
    unread = Notification.query.filter_by(user_id=current_user.id, is_read=False).all()
    for notif in unread:
        notif.is_read = True
    db.session.commit()
    return jsonify({'message': 'All notifications marked as read.'}), 200


@notifications_bp.route('/<int:notif_id>', methods=['DELETE'])
@token_required
def delete_notification(current_user, notif_id):
    notif = Notification.query.filter_by(id=notif_id, user_id=current_user.id).first()
    if not notif:
        return jsonify({'message': 'Notification not found.'}), 404
        
    db.session.delete(notif)
    db.session.commit()
    return jsonify({'message': 'Notification deleted successfully.'}), 200
