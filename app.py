import os
from dotenv import load_dotenv
from flask import Flask, send_from_directory
from flask_login import LoginManager
from sqlalchemy.engine import make_url
from sqlalchemy.pool import NullPool
from models import db, User, get_ist, RequestLease
from data import seed_database, apply_admin_passwords, demo_logins_enabled, KARNATAKA_DISTRICTS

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
    raise RuntimeError('DATABASE_URL must be configured on Vercel; local SQLite is not persistent or shared.')
else:
    app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///biosecurity_karnataka.db'

app.config['UPLOAD_FOLDER'] = '/tmp/uploads' if IS_VERCEL else 'static/uploads'

app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['MAX_CONTENT_LENGTH'] = (4 * 1024 * 1024 if IS_VERCEL else 16 * 1024 * 1024)

# CSRF tokens, secure cookies and security headers
from backend.security import install_security
install_security(app)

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

vector_store_path = (
    '/tmp/pashusetu/vector_db.json'
    if IS_VERCEL else 'backend/vector_store/vector_db.json'
)
rag_service = RAGService("backend/knowledge_base", vector_store_path=vector_store_path)
# On Vercel the index is built lazily on the first RAG request (fast cold starts);
# locally it is built at startup as before.
if not IS_VERCEL:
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
# ERROR PAGES (JSON for /api/ calls, a friendly page otherwise)
# ============================================================
from flask import jsonify, render_template, request as flask_request

ERROR_COPY = {
    400: ('Request could not be verified', 'Your session may have expired. Reload the page and try again.'),
    403: ('Access denied', 'Your account is not allowed to open this page.'),
    404: ('Page not found', 'We could not find that page. It may have moved, or you may not have access to it.'),
    413: ('File too large', 'The upload is too large. Use smaller photos and try again.'),
    429: ('Too many requests', 'Please wait a moment and try again.'),
    500: ('Something went wrong', 'The server hit a problem. Your data was not changed. Please try again shortly.'),
}

def _handle_error(error):
    code = getattr(error, 'code', 500) or 500
    if code >= 500:
        db.session.rollback()
        app.logger.exception('Unhandled server error')
    title, message = ERROR_COPY.get(code, ERROR_COPY[500])
    if flask_request.path.startswith('/api/') or flask_request.is_json or \
            'application/json' in flask_request.headers.get('Accept', ''):
        return jsonify({'success': False, 'error': message}), code
    return render_template('error.html', code=code, title=title, message=message), code

for _code in ERROR_COPY:
    app.register_error_handler(_code, _handle_error)

# ============================================================
# CONTEXT PROCESSORS
# ============================================================
@app.context_processor
def inject_globals():
    return {
        'now': get_ist(),
        'KARNATAKA_DISTRICTS': KARNATAKA_DISTRICTS,
        'demo_login_enabled': demo_logins_enabled()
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
