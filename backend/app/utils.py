import jwt
from functools import wraps
from flask import request, jsonify, current_app
from datetime import datetime, timedelta
import random
from app.models import User

# In-memory OTP store for verification (OTP: (code, expiry_time))
# In production, this would be stored in Redis/Memcached or a DB table
otp_store = {}

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        # Check if authorization header is present
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            try:
                # Expecting "Bearer <token>"
                token = auth_header.split(" ")[1]
            except IndexError:
                return jsonify({'message': 'Invalid token format.'}), 401
        elif 'token' in request.args:
            token = request.args.get('token')

        if not token:
            return jsonify({'message': 'Token is missing.'}), 401

        try:
            data = jwt.decode(token, current_app.config['JWT_SECRET_KEY'], algorithms=["HS256"])
            current_user = User.query.filter_by(id=data['user_id']).first()
            if not current_user:
                return jsonify({'message': 'User not found.'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired.'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Token is invalid.'}), 401

        return f(current_user, *args, **kwargs)

    return decorated

def generate_jwt_token(user_id, role, secret_key, expires_in_hours=24):
    payload = {
        'exp': datetime.utcnow() + timedelta(hours=expires_in_hours),
        'iat': datetime.utcnow(),
        'user_id': user_id,
        'role': role
    }
    return jwt.encode(payload, secret_key, algorithm='HS256')

def generate_otp(email):
    """
    Generates a 6-digit OTP code, stores it with a 10-minute expiry,
    and returns it (in a real system, it would be emailed/texted).
    """
    code = f"{random.randint(100000, 999999)}"
    expiry = datetime.utcnow() + timedelta(minutes=10)
    otp_store[email] = {
        'code': code,
        'expiry': expiry
    }
    print(f"[OTP DEBUG] Generated OTP {code} for {email}")
    return code

def verify_otp(email, code):
    """
    Verifies the OTP code for the given email.
    """
    if email not in otp_store:
        return False, "OTP has not been requested or has expired."
    
    stored = otp_store[email]
    if datetime.utcnow() > stored['expiry']:
        del otp_store[email]
        return False, "OTP has expired."
    
    if stored['code'] != code:
        return False, "Invalid OTP code."
    
    # OTP is verified and consumed
    del otp_store[email]
    return True, "OTP successfully verified."
