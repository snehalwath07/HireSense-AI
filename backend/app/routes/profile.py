from flask import Blueprint, request, jsonify
from app.models import db, User, Profile, ActivityLog
from app.utils import token_required
from app.routes.auth import validate_password_strength

profile_bp = Blueprint('profile', __name__)

@profile_bp.route('/update', methods=['PUT'])
@token_required
def update_profile(current_user):
    profile = current_user.profile
    if not profile:
        return jsonify({'message': 'Profile not found.'}), 404

    data = request.get_json() or {}
    
    profile.full_name = data.get('full_name', profile.full_name)
    profile.bio = data.get('bio', profile.bio)
    profile.skills = data.get('skills', profile.skills)
    
    # Safely convert experience
    exp = data.get('experience_years')
    if exp is not None:
        try:
            profile.experience_years = int(exp)
        except ValueError:
            return jsonify({'message': 'Experience years must be a valid integer.'}), 400

    profile.job_role = data.get('job_role', profile.job_role)

    # Allow changing mobile_number
    mobile_number = data.get('mobile_number')
    if mobile_number and mobile_number != current_user.mobile_number:
        # Check duplicate
        if User.query.filter(User.mobile_number == mobile_number, User.id != current_user.id).first():
            return jsonify({'message': 'Mobile number is already in use.'}), 409
        current_user.mobile_number = mobile_number

    # Allow changing email
    email = data.get('email')
    if email and email != current_user.email:
        # Check duplicate
        if User.query.filter(User.email == email, User.id != current_user.id).first():
            return jsonify({'message': 'Email address is already in use.'}), 409
        current_user.email = email

    try:
        log = ActivityLog(
            user_id=current_user.id,
            action="Updated Profile Details",
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({
            'message': 'Profile updated successfully!',
            'user': current_user.to_dict(),
            'profile': profile.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Failed to update profile.'}), 500


@profile_bp.route('/upload-image', methods=['POST'])
@token_required
def upload_image(current_user):
    profile = current_user.profile
    if not profile:
        return jsonify({'message': 'Profile not found.'}), 404

    data = request.get_json() or {}
    image_url = data.get('image_url') # can accept avatar URL or data url

    if not image_url:
        # Check file upload if any
        file = request.files.get('image')
        if file:
            # Mock file upload path
            image_url = f"uploads/profile_{current_user.id}_{file.filename}"
        else:
            return jsonify({'message': 'No image URL or file provided.'}), 400

    profile.profile_image = image_url
    
    try:
        log = ActivityLog(
            user_id=current_user.id,
            action="Updated Profile Image",
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({
            'message': 'Profile image updated successfully!',
            'profile': profile.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Failed to update profile image.'}), 500


@profile_bp.route('/change-password', methods=['PUT'])
@token_required
def change_password(current_user):
    data = request.get_json() or {}
    old_password = data.get('old_password')
    new_password = data.get('new_password')
    confirm_new = data.get('confirm_new_password')

    if not old_password or not new_password or not confirm_new:
        return jsonify({'message': 'All fields are required.'}), 400

    if not current_user.check_password(old_password):
        return jsonify({'message': 'Incorrect current password.'}), 401

    if new_password != confirm_new:
        return jsonify({'message': 'New passwords do not match.'}), 400

    # Validate strength
    strong, strength_err = validate_password_strength(new_password)
    if not strong:
        return jsonify({'message': strength_err}), 400

    try:
        current_user.set_password(new_password)
        log = ActivityLog(
            user_id=current_user.id,
            action="Changed Password",
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        return jsonify({'message': 'Password changed successfully!'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Failed to change password.'}), 500


@profile_bp.route('/delete', methods=['DELETE'])
@token_required
def delete_account(current_user):
    # Verify password before deleting for safety
    data = request.get_json() or {}
    password = data.get('password')

    if not password:
        return jsonify({'message': 'Password is required to delete account.'}), 400

    if not current_user.check_password(password):
        return jsonify({'message': 'Incorrect password.'}), 401

    try:
        # SQLAlchemy cascade takes care of profiles, settings, history, reports, etc.
        db.session.delete(current_user)
        db.session.commit()
        return jsonify({'message': 'Your account has been deleted successfully.'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'An error occurred while deleting your account.'}), 500
