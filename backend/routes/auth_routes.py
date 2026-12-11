import os
from backend.security import client_ip, login_throttle
import re
import math
from urllib.parse import urlparse

import requests
from flask import Blueprint, render_template, request, redirect, url_for, flash, session
from flask_login import login_user, logout_user, login_required, current_user
from models import db, User, District, FarmerProfile, VetProfile, Incident

auth_bp = Blueprint('auth', __name__)

# Roles anyone may register for. District and state heads must be created by an operator.
PUBLIC_SIGNUP_ROLES = ('farmer', 'vet')
OTP_EMAIL_SESSION_KEY = 'pending_supabase_otp_email'


def _supabase_auth_config():
    """Return the public Supabase Auth settings, never a service-role key."""
    project_url = os.environ.get('SUPABASE_URL', '').strip().rstrip('/')
    api_key = (os.environ.get('SUPABASE_PUBLISHABLE_KEY') or
               os.environ.get('SUPABASE_ANON_KEY') or '').strip()
    parsed_url = urlparse(project_url)
    is_local_http = parsed_url.scheme == 'http' and parsed_url.hostname in ('localhost', '127.0.0.1')
    if (not api_key or not parsed_url.netloc or
            (parsed_url.scheme != 'https' and not is_local_http)):
        return None
    return project_url, api_key


def _supabase_auth_headers(api_key):
    return {'apikey': api_key, 'Content-Type': 'application/json'}


def _redirect_for_user(user):
    destinations = {
        'farmer': 'farmer.farmer_dashboard',
        'vet': 'vet.vet_dashboard',
        'district_head': 'district.district_dashboard',
        'state_head': 'state.state_dashboard',
    }
    endpoint = destinations.get(user.role)
    return redirect(url_for(endpoint)) if endpoint else redirect(url_for('auth.index'))

@auth_bp.route('/')
def index():
    stats = {
        'total_farms': FarmerProfile.query.count(),
        'active_cases': Incident.query.filter(Incident.status.in_(['pending', 'assigned', 'in_progress'])).count(),
        'resolved_cases': Incident.query.filter_by(status='resolved').count(),
        'total_vets': VetProfile.query.count(),
        'districts_covered': District.query.count()
    }
    return render_template('index.html', stats=stats)

@auth_bp.route('/about')
def about():
    return render_template('about.html')

@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        username = request.form.get('username')
        password = request.form.get('password')
        ip = client_ip()
        if login_throttle.blocked(ip, username):
            flash('Too many failed sign-in attempts. Wait ten minutes and try again.', 'danger')
            return render_template('login.html', otp_pending_email=session.get(OTP_EMAIL_SESSION_KEY)), 429
        user = User.query.filter_by(username=username).first()

        if user and password and user.check_password(password):
            login_throttle.clear(ip, username)
            login_user(user)
            flash('Login successful!', 'success')
            return _redirect_for_user(user)
        else:
            login_throttle.record_failure(ip, username)
            flash('Invalid username or password', 'danger')

    return render_template('login.html', otp_pending_email=session.get(OTP_EMAIL_SESSION_KEY))


@auth_bp.route('/login/send-otp', methods=['POST'])
def send_login_otp():
    email = request.form.get('email', '').strip().lower()
    if login_throttle.blocked(client_ip(), 'otp-send:' + email):
        flash('Too many code requests. Wait a few minutes before trying again.', 'danger')
        return redirect(url_for('auth.login'))
    login_throttle.record_failure(client_ip(), 'otp-send:' + email)
    if len(email) > 254 or not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email):
        flash('Enter a valid email address.', 'danger')
        return redirect(url_for('auth.login'))

    config = _supabase_auth_config()
    if not config:
        flash('Email code login is not configured yet. Set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY.', 'danger')
        return redirect(url_for('auth.login'))

    app_user = User.query.filter(db.func.lower(User.email) == email).first()
    if not app_user or not app_user.is_active:
        session.pop(OTP_EMAIL_SESSION_KEY, None)
        # Keep the response identical for registered and unregistered addresses.
        flash('If this email belongs to an active PashuSetu account, a code has been sent.', 'success')
        return redirect(url_for('auth.login'))

    project_url, api_key = config
    try:
        response = requests.post(
            f'{project_url}/auth/v1/otp',
            headers=_supabase_auth_headers(api_key),
            json={'email': email, 'create_user': True},
            timeout=12,
        )
    except requests.RequestException:
        flash('Could not reach Supabase Auth. Please try again.', 'danger')
        return redirect(url_for('auth.login'))

    if response.status_code not in (200, 201, 204):
        if response.status_code == 429:
            message = 'Too many code requests. Wait a little before trying again.'
        else:
            message = 'Could not send an email code. Check the Supabase Auth and email settings.'
        flash(message, 'danger')
        return redirect(url_for('auth.login'))

    session[OTP_EMAIL_SESSION_KEY] = email
    flash('If the email can receive sign-in codes, one has been sent. Check your inbox.', 'success')
    return redirect(url_for('auth.login'))


@auth_bp.route('/login/verify-otp', methods=['POST'])
def verify_login_otp():
    email = session.get(OTP_EMAIL_SESSION_KEY, '')
    token = request.form.get('token', '').strip()
    if not email:
        flash('Request an email code first.', 'danger')
        return redirect(url_for('auth.login'))
    if login_throttle.blocked(client_ip(), 'otp-verify:' + email):
        flash('Too many attempts. Request a new code in a few minutes.', 'danger')
        return redirect(url_for('auth.login'))
    login_throttle.record_failure(client_ip(), 'otp-verify:' + email)
    if not re.fullmatch(r'\d{6}', token):
        flash('Enter the six-digit code from your email.', 'danger')
        return redirect(url_for('auth.login'))

    config = _supabase_auth_config()
    if not config:
        flash('Email code login is not configured yet.', 'danger')
        return redirect(url_for('auth.login'))

    project_url, api_key = config
    try:
        response = requests.post(
            f'{project_url}/auth/v1/verify',
            headers=_supabase_auth_headers(api_key),
            json={'email': email, 'token': token, 'type': 'email'},
            timeout=12,
        )
    except requests.RequestException:
        flash('Could not reach Supabase Auth. Please try again.', 'danger')
        return redirect(url_for('auth.login'))

    if response.status_code != 200:
        flash('That code is invalid or expired. Request a new code and try again.', 'danger')
        return redirect(url_for('auth.login'))

    try:
        verified_email = (response.json().get('user') or {}).get('email', '').strip().lower()
    except (ValueError, AttributeError):
        verified_email = ''
    if verified_email != email:
        flash('Supabase did not confirm this email. Request a new code and try again.', 'danger')
        return redirect(url_for('auth.login'))

    user = User.query.filter(db.func.lower(User.email) == email).first()
    session.pop(OTP_EMAIL_SESSION_KEY, None)
    if not user:
        flash('Email verified, but no PashuSetu account uses this email. Sign up first.', 'warning')
        return redirect(url_for('auth.signup'))
    if not user.is_active:
        flash('This PashuSetu account is inactive. Contact your administrator.', 'danger')
        return redirect(url_for('auth.login'))

    login_throttle.clear(client_ip(), 'otp-verify:' + email)
    login_user(user)
    flash('Email verified. You are signed in.', 'success')
    return _redirect_for_user(user)

@auth_bp.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username', '').strip()
        email = request.form.get('email', '').strip().lower()
        password = request.form.get('password')
        role = request.form.get('role')
        phone = request.form.get('phone')
        language = request.form.get('language', 'en')

        if role not in PUBLIC_SIGNUP_ROLES:
            flash('You can only sign up as a farmer or veterinarian', 'danger')
            return redirect(url_for('auth.signup'))

        if not username or len(username) > 80 or not email or len(email) > 120 or not password:
            flash('Enter a username, a valid email address, and a password.', 'danger')
            return redirect(url_for('auth.signup'))
        if len(password) < 8 or len(password) > 128 or password.lower() in (username.lower(), email.split('@')[0]):
            flash('Use a password of at least 8 characters that is not your username or email name.', 'danger')
            return redirect(url_for('auth.signup'))
        if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email):
            flash('Enter a valid email address.', 'danger')
            return redirect(url_for('auth.signup'))

        try:
            district_raw = request.form.get('district_id', '').strip()
            district_id = int(district_raw) if district_raw else None
        except (TypeError, ValueError):
            flash('Select a valid district.', 'danger')
            return redirect(url_for('auth.signup'))
        if district_id is None or not db.session.get(District, district_id):
            flash('Select a valid district.', 'danger')
            return redirect(url_for('auth.signup'))

        profile_numbers = None
        if role == 'farmer':
            try:
                farm_size = float(request.form.get('farm_size', '0') or 0)
                animal_count = int(request.form.get('animal_count', '0') or 0)
                latitude = float(request.form.get('latitude', '0') or 0)
                longitude = float(request.form.get('longitude', '0') or 0)
            except (TypeError, ValueError, OverflowError):
                flash('Enter valid numbers for farm size, animal count, and coordinates.', 'danger')
                return redirect(url_for('auth.signup'))
            if (not all(map(math.isfinite, (farm_size, latitude, longitude))) or
                    farm_size < 0 or not 0 <= animal_count <= 10000000 or
                    not -90 <= latitude <= 90 or not -180 <= longitude <= 180):
                flash('Farm size and animal count must be non-negative, and coordinates must be valid.', 'danger')
                return redirect(url_for('auth.signup'))
            profile_numbers = (farm_size, animal_count, latitude, longitude)

        if User.query.filter((User.username == username) | (User.email == email)).first():
            flash('Username or email already exists', 'danger')
            return redirect(url_for('auth.signup'))

        user = User(username=username, email=email, role=role, phone=phone, language=language)
        user.set_password(password)
        db.session.add(user)
        db.session.flush()

        # Create role-specific profile
        if role == 'farmer':
            profile = FarmerProfile(
                user_id=user.id,
                farm_name=request.form.get('farm_name'),
                village=request.form.get('village'),
                taluka=request.form.get('taluka'),
                district_id=district_id,
                farm_size=profile_numbers[0],
                livestock_type=request.form.get('livestock_type'),
                animal_count=profile_numbers[1],
                latitude=profile_numbers[2],
                longitude=profile_numbers[3]
            )
            db.session.add(profile)

        elif role == 'vet':
            profile = VetProfile(
                user_id=user.id,
                registration_number=request.form.get('registration_number'),
                qualification=request.form.get('qualification'),
                specialization=request.form.get('specialization'),
                district_id=district_id,
                taluka=request.form.get('taluka'),
                is_verified=False
            )
            db.session.add(profile)

        db.session.commit()
        flash('Account created successfully! Please login.', 'success')
        return redirect(url_for('auth.login'))

    districts = District.query.all()
    return render_template('signup.html', districts=districts)

@auth_bp.route('/logout')
@login_required
def logout():
    logout_user()
    flash('Logged out successfully', 'info')
    return redirect(url_for('auth.index'))
