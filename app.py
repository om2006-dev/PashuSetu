import os
from dotenv import load_dotenv
from flask import Flask, send_from_directory
from flask_login import LoginManager
from sqlalchemy.engine import make_url
from sqlalchemy.pool import NullPool
from models import db, User, get_ist
from data import seed_database, apply_admin_passwords, KARNATAKA_DISTRICTS

# Load environment variables from .env file
load_dotenv()

# Detect Vercel serverless environment
IS_VERCEL = os.environ.get('VERCEL', False)

app = Flask(__name__)

# The session cookie is signed with this key, so refuse to start without a private one
secret_key = os.environ.get('SECRET_KEY', '').strip()
if len(secret_key) < 32 or secret_key == 'karnataka-biosecurity-2025-default-dev-key':
    raise RuntimeError(
        'SECRET_KEY is missing or unsafe. Set a private random value of at least 32 characters '
        'in .env or in the host environment. See README.md.'
    )
app.config['SECRET_KEY'] = secret_key

# Use an external PostgreSQL database when DATABASE_URL is configured.
# Flask-SQLAlchemy still owns the session and models, so route/model logic stays unchanged.
database_url = os.environ.get('DATABASE_URL', '').strip()
if database_url:
    # Supabase examples may use postgres:// or postgresql://; explicitly select psycopg 3.
    if database_url.startswith('postgres://'):
        database_url = database_url.replace('postgres://', 'postgresql+psycopg://', 1)
    elif database_url.startswith('postgresql://'):
        database_url = database_url.replace('postgresql://', 'postgresql+psycopg://', 1)

    app.config['SQLALCHEMY_DATABASE_URI'] = database_url
    parsed_database_url = make_url(database_url)
    if parsed_database_url.drivername.startswith('postgresql'):
        engine_options = {'pool_pre_ping': True}
        # Vercel is serverless; Supabase's transaction pooler also uses port 6543.
        # Avoid stale app-side connections and psycopg prepared statements there.
        if IS_VERCEL or parsed_database_url.port == 6543:
            engine_options.update({
                'poolclass': NullPool,
                'connect_args': {'prepare_threshold': None}
            })
        app.config['SQLALCHEMY_ENGINE_OPTIONS'] = engine_options

# Fall back to the existing SQLite behavior when DATABASE_URL is unset.
elif IS_VERCEL:
    db_path = '/tmp/biosecurity_karnataka.db'
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
else:
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///biosecurity_karnataka.db'

app.config['UPLOAD_FOLDER'] = '/tmp/uploads' if IS_VERCEL else 'static/uploads'

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size

# Ensure upload directory exists
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Initialize extensions
db.init_app(app)
login_manager = LoginManager()
login_manager.init_app(app)
login_manager.login_view = 'auth.login'

# Prevent a single account from occupying too many server request workers at once.
from backend.request_limits import install_concurrent_request_limit
install_concurrent_request_limit(app, limit=3)

# Ensure Notification table is created by importing the model
from backend.models.notification import Notification

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

# ============================================================
# INITIALIZE AGENTIC RAG SERVICE
# ============================================================
from backend.services.rag_service import RAGService

rag_service = RAGService("backend/knowledge_base")
rag_service.initialize_knowledge_base()

# Store RAG service in app config so blueprints can access it
app.config['RAG_SERVICE'] = rag_service

# ============================================================
# REGISTER BLUEPRINTS
# ============================================================
from backend.routes.api_routes import api_bp, init_api_rag_service
init_api_rag_service(rag_service)
app.register_blueprint(api_bp, url_prefix='/api')

from backend.routes.notification_routes import notification_bp
app.register_blueprint(notification_bp)

from backend.routes.auth_routes import auth_bp
app.register_blueprint(auth_bp)

from backend.routes.farmer_routes import farmer_bp
app.register_blueprint(farmer_bp)

from backend.routes.vet_routes import vet_bp
app.register_blueprint(vet_bp)

from backend.routes.district_routes import district_bp
app.register_blueprint(district_bp)

from backend.routes.state_routes import state_bp
app.register_blueprint(state_bp)

from backend.routes.voice_agent_routes import voice_agent_bp
app.register_blueprint(voice_agent_bp, url_prefix='/api/voice-agent')

# ============================================================
# INITIALIZE SOCKET.IO (skip on Vercel — no WebSocket support)
# ============================================================
if not IS_VERCEL:
    from backend.socketio_events import init_socketio, socketio
    init_socketio(app)

# ============================================================
# ROOT-LEVEL API ALIASES (backward compatibility)
# ============================================================
from backend.routes.api_routes import (
    analyze_image_endpoint, rag_query_endpoint,
    vet_verify_endpoint, vet_incidents_endpoint
)
from flask_login import login_required

@app.route('/analyze-image', methods=['POST'])
@login_required
def root_analyze_image():
    return analyze_image_endpoint()

@app.route('/rag/query', methods=['POST'])
@login_required
def root_rag_query():
    return rag_query_endpoint()

@app.route('/vet/verify', methods=['POST'])
@login_required
def root_vet_verify():
    return vet_verify_endpoint()

@app.route('/vet/incidents', methods=['GET'])
@login_required
def root_vet_incidents():
    return vet_incidents_endpoint()

# ============================================================
# ROOT-LEVEL STATIC FILES (sw.js, favicon)
# ============================================================
@app.route('/sw.js')
def service_worker():
    return send_from_directory('static', 'sw.js', mimetype='application/javascript')

@app.route('/favicon.ico')
def favicon():
    return send_from_directory('static', 'favicon.ico', mimetype='image/x-icon')

# ============================================================
# CONTEXT PROCESSORS
# ============================================================
@app.context_processor
def inject_globals():
    return {
        'now': get_ist(),
        'KARNATAKA_DISTRICTS': KARNATAKA_DISTRICTS
    }

# ============================================================
# STARTUP — Initialize DB on Vercel cold start
# ============================================================
if IS_VERCEL:
    with app.app_context():
        db.create_all()
        from models import District
        if District.query.first() is None:
            seed_database()
        apply_admin_passwords()

# ============================================================
# LOCAL DEVELOPMENT
# ============================================================
if __name__ == '__main__':
    with app.app_context():
        db.create_all()
        from models import District
        if District.query.first() is None:
            seed_database()
        apply_admin_passwords()
    socketio.run(app, debug=True, host='0.0.0.0', port=5000)
