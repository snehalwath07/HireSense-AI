from flask import Blueprint, request, jsonify, current_app
from app.models import db, User, Profile, Setting, ActivityLog
from app.utils import token_required, generate_jwt_token, generate_otp, verify_otp
import re
from datetime import datetime

auth_bp = Blueprint('auth', __name__)

def validate_password_strength(password):
    if len(password) < 8:
        return False, "Password must be at least 8 characters long."
    if not re.search(r"[a-z]", password):
        return False, "Password must contain at least one lowercase letter."
    if not re.search(r"[A-Z]", password):
        return False, "Password must contain at least one uppercase letter."
    if not re.search(r"[0-9]", password):
        return False, "Password must contain at least one number."
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        return False, "Password must contain at least one special character."
    return True, ""

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    
    # Required fields
    required_fields = ['full_name', 'username', 'email', 'mobile_number', 'password', 'confirm_password', 'role']
    for f in required_fields:
        if not data.get(f):
            return jsonify({'message': f'Field {f.replace("_", " ").title()} is required.'}), 400

    if data['password'] != data['confirm_password']:
        return jsonify({'message': 'Passwords do not match.'}), 400

    # Role validation
    role = data['role'].lower()
    if role not in ['candidate', 'recruiter', 'hr']:
        return jsonify({'message': 'Invalid role specified.'}), 400

    # Check password strength
    strong, strength_err = validate_password_strength(data['password'])
    if not strong:
        return jsonify({'message': strength_err}), 400

    # Duplicate Checks
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'message': 'Username is already taken.'}), 409
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'message': 'Email address is already registered.'}), 409
        
    if User.query.filter_by(mobile_number=data['mobile_number']).first():
        return jsonify({'message': 'Mobile number is already registered.'}), 409

    try:
        new_user = User(
            username=data['username'],
            email=data['email'],
            mobile_number=data['mobile_number'],
            role=role
        )
        new_user.set_password(data['password'])
        db.session.add(new_user)
        db.session.flush()  # to get new_user.id

        # Create linked profile and default settings
        new_profile = Profile(
            user_id=new_user.id,
            full_name=data['full_name'],
            job_role=""
        )
        new_settings = Setting(
            user_id=new_user.id,
            theme='dark',
            language='en',
            notifications_enabled=True,
            privacy_profile_visible=True,
            security_two_factor=False
        )
        
        # Log registration activity
        log = ActivityLog(
            user_id=new_user.id,
            action="Created Account",
            ip_address=request.remote_addr
        )

        db.session.add(new_profile)
        db.session.add(new_settings)
        db.session.add(log)
        db.session.commit()

        return jsonify({'message': 'Account created successfully! Please login.'}), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'An error occurred during account creation. Please try again.'}), 500


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username_or_email = data.get('username') or data.get('email')
    password = data.get('password')

    if not username_or_email or not password:
        return jsonify({'message': 'Username/Email and Password are required.'}), 400

    # Search by either username or email
    user = User.query.filter(
        (User.username == username_or_email) | (User.email == username_or_email)
    ).first()

    if not user or not user.check_password(password):
        return jsonify({'message': 'Invalid username/email or password.'}), 401

    # Update last login
    user.last_login = datetime.utcnow()
    
    # Log activity
    log = ActivityLog(
        user_id=user.id,
        action="Logged In",
        ip_address=request.remote_addr
    )
    db.session.add(log)
    db.session.commit()

    token = generate_jwt_token(user.id, user.role, current_app.config['JWT_SECRET_KEY'])

    return jsonify({
        'token': token,
        'user': user.to_dict(),
        'profile': user.profile.to_dict() if user.profile else None
    }), 200


@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    data = request.get_json() or {}
    email = data.get('email')

    if not email:
        return jsonify({'message': 'Email address is required.'}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        # In production, we might return a generic message to prevent account enumeration,
        # but since we want full validation/error states:
        return jsonify({'message': 'No account associated with this email address.'}), 404

    # Generate OTP (simulated via terminal log)
    otp = generate_otp(email)

    return jsonify({
        'message': f'OTP code successfully sent to {email}. Please check your inbox (or backend logs).',
        'email': email # pass back email to client for ease
    }), 200


@auth_bp.route('/verify-otp', methods=['POST'])
def verify_otp_route():
    data = request.get_json() or {}
    email = data.get('email')
    otp_code = data.get('otp')

    if not email or not otp_code:
        return jsonify({'message': 'Email and OTP code are required.'}), 400

    valid, msg = verify_otp(email, otp_code)
    if not valid:
        return jsonify({'message': msg}), 400

    # Return a temporary token or simple token representation for reset verification
    return jsonify({
        'message': 'OTP verified successfully. You can now reset your password.',
        'email': email,
        'verification_success': True
    }), 200


@auth_bp.route('/reset-password', methods=['POST'])
def reset_password():
    data = request.get_json() or {}
    email = data.get('email')
    password = data.get('password')
    confirm_password = data.get('confirm_password')

    if not email or not password or not confirm_password:
        return jsonify({'message': 'All fields are required.'}), 400

    if password != confirm_password:
        return jsonify({'message': 'Passwords do not match.'}), 400

    # Validate strength
    strong, strength_err = validate_password_strength(password)
    if not strong:
        return jsonify({'message': strength_err}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        return jsonify({'message': 'User not found.'}), 404

    try:
        user.set_password(password)
        
        # Log activity
        log = ActivityLog(
            user_id=user.id,
            action="Reset Password",
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()

        return jsonify({'message': 'Password reset successful. Please login with your new password.'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'An error occurred. Please try again.'}), 500


@auth_bp.route('/me', methods=['GET'])
@token_required
def get_me(current_user):
    return jsonify({
        'user': current_user.to_dict(),
        'profile': current_user.profile.to_dict() if current_user.profile else None,
        'settings': current_user.settings.to_dict() if current_user.settings else None
    }), 200
