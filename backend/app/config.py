import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'hiresense_super_secret_key_12345')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'hiresense_jwt_signing_key_abcde')
    # Use SQLite in the instance folder or app folder
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'DATABASE_URL', 
        f"sqlite:///{os.path.join(os.path.dirname(BASE_DIR), 'instance', 'hiresense.db')}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
