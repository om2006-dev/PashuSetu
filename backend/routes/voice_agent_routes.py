"""
Endpoints called by the Sarvam phone agent (not by browsers).

  POST /api/voice-agent/context   caller details + knowledge base facts, used to fill the agent prompt
  POST /api/voice-agent/incident  save the case the agent collected, so the district vets see it

Both need the shared secret in the VOICE_AGENT_SECRET environment variable, sent as
"Authorization: Bearer <secret>" or "X-Webhook-Secret: <secret>". Without the variable
the endpoints answer 503 and do nothing.
"""
import hashlib
import hmac
import os
import re
import secrets
import time
from functools import wraps

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy.exc import IntegrityError

from backend.rag.animal_filter import normalize_animal
from backend.services.ai_service import AIService
from models import District, FarmerProfile, Incident, Message, User, VetProfile, VoiceCallEvent, db

voice_agent_bp = Blueprint('voice_agent', __name__)

SEVERITIES = ('low', 'medium', 'high', 'critical')
GUEST_USERNAME = 'phone_call_guest'
KB_CONTEXT_MAX_CHARS = 2500
MAX_TRANSCRIPT_CHARS = 8000


def require_agent_secret(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        expected = os.environ.get('VOICE_AGENT_SECRET', '').strip()
        if len(expected) < 32:
            return jsonify({'success': False, 'error': 'Voice agent endpoint is not configured'}), 503

        header = request.headers.get('Authorization', '')
        given = header[7:] if header.lower().startswith('bearer ') else request.headers.get('X-Webhook-Secret', '')
        if not hmac.compare_digest(given.strip().encode(), expected.encode()):
            return jsonify({'success': False, 'error': 'Unauthorized'}), 401
        return view(*args, **kwargs)
    return wrapper


def clean_text(value, limit):
    """Plain text only: no control characters, bounded length."""
    if value is None:
        return ''
    if isinstance(value, (list, tuple)):
        value = ', '.join(str(item) for item in value if item is not None)
    text = re.sub(r'[\x00-\x08\x0b-\x1f\x7f]', ' ', str(value)).strip()
    return text[:limit]


def clean_count(value, default, maximum=100000):
    try:
        return min(max(int(value), 0), maximum)
    except (TypeError, ValueError):
        return default


def phone_digits(value):
    """Last 10 digits, so +91 98450 12345 and 09845012345 match."""
    return re.sub(r'\D', '', str(value or ''))[-10:]


def find_farmer_by_phone(phone):
    digits = phone_digits(phone)
    if len(digits) < 10:
        return None
    for user in User.query.filter(User.role == 'farmer', User.phone.isnot(None)).all():
        if phone_digits(user.phone) == digits and user.farmer_profile:
            return user.farmer_profile
    return None


def guest_farmer_profile():
    """Shared record for callers who have no account. It cannot sign in."""
    user = User.query.filter_by(username=GUEST_USERNAME).first()
    if not user:
        user = User(username=GUEST_USERNAME, email='phone-call-guest@invalid.local',
                    role='farmer', language='en', is_active=False)
        user.set_password(secrets.token_urlsafe(32))
        db.session.add(user)
        db.session.flush()
    profile = FarmerProfile.query.filter_by(user_id=user.id).first()
    if not profile:
        profile = FarmerProfile(user_id=user.id, farm_name='Phone call caller',
                                livestock_type='mixed', animal_count=0)
        db.session.add(profile)
        db.session.flush()
    return profile


def find_district(name):
    name = clean_text(name, 60).lower()
    if not name:
        return None
    for district in District.query.all():
        if name in (district.name.lower(), (district.name_kn or '').lower()):
            return district
    return None


def knowledge_base_context(animal, symptoms):
    """
    Facts for the agent prompt, from the same knowledge base the web app uses.
    Searches with the farmer's own words only: the web form's extra query words
    ("treatment", "isolation", ...) pull in unrelated sections for short phone descriptions.
    """
    rag_service = current_app.config.get('RAG_SERVICE')
    if not rag_service or not symptoms:
        return ''
    rag_service.ensure_ready()
    store = rag_service.vector_store
    try:
        hits = store.search(symptoms, top_k=12, animal=animal)
    except Exception as exc:
        print(f'[VOICE AGENT] Knowledge base lookup failed: {exc}')
        return ''
    sections = {c['chunk_id']: c.get('section') for c in store.chunks}

    # Short spoken phrases confuse the embedding model, so also reward shared words
    # ("blisters", "drooling"): word stems of 5+ letters that appear in the section.
    stems = {w[:5] for w in re.findall(r'[a-z]{4,}', symptoms.lower())}
    candidates = {}
    for hit in hits:
        text = sections.get(hit['chunk_id']) or hit['content']
        words = {w[:5] for w in re.findall(r'[a-z]{4,}', text.lower())}
        score = hit['confidence'] + 0.08 * len(stems & words)
        candidates[text] = max(score, candidates.get(text, 0))

    best = sorted(candidates, key=candidates.get, reverse=True)[:3]
    return '\n\n'.join(best)[:KB_CONTEXT_MAX_CHARS]


@voice_agent_bp.route('/context', methods=['POST'])
@require_agent_secret
def agent_context():
    """Body: {"phone": "...", "animal_type": "...", "symptoms": "..."}. All optional."""
    data = request.get_json(silent=True) or {}
    animal = normalize_animal(data.get('animal_type', ''))

    caller = {'known': False}
    profile = find_farmer_by_phone(data.get('phone'))
    if profile:
        caller = {
            'known': True,
            'name': profile.user.username,
            'village': profile.village or '',
            'taluk': profile.taluka or '',
            'district': profile.district.name if profile.district else '',
            'language': profile.user.language or 'en',
        }

    return jsonify({
        'success': True,
        'caller': caller,
        'kb_context': knowledge_base_context(animal, clean_text(data.get('symptoms'), 500)),
    })


@voice_agent_bp.route('/incident', methods=['POST'])
@require_agent_secret
def agent_save_incident():
    """Body: the save_incident tool fields. Only title or symptoms is needed to save."""
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'success': False, 'error': 'JSON object expected'}), 400

    title = clean_text(data.get('title'), 200)
    symptoms = clean_text(data.get('symptoms'), 1000)
    if not title and not symptoms:
        return jsonify({'success': False, 'error': 'title or symptoms is required'}), 400

    return _save_voice_incident(data)


def _save_voice_incident(data, rag_output=None, interaction_id=None):
    """Persist one phone incident and its vet alert, optionally with Agentic RAG output."""
    title = clean_text(data.get('title'), 200)
    symptoms = clean_text(data.get('symptoms'), 1000)
    animal = normalize_animal(data.get('animal_type', '')) or 'unknown'
    severity = clean_text(data.get('severity'), 20).lower()
    ai_chose_severity = severity in SEVERITIES
    if not ai_chose_severity:
        severity = 'high'  # unclear urgency is treated as urgent, never as low

    phone = clean_text(data.get('caller_phone'), 20)
    profile = find_farmer_by_phone(phone)
    district = find_district(data.get('district')) or (profile.district if profile else None)
    village = clean_text(data.get('village'), 100) or (profile.village if profile else '') or ''
    taluk = clean_text(data.get('taluk'), 100) or (profile.taluka if profile else '') or ''

    farmer = profile or guest_farmer_profile()
    language = clean_text(data.get('call_language'), 10) or 'unknown'
    dead = clean_count(data.get('dead_count'), 0)
    missing = data.get('info_missing')
    missing = ', '.join(clean_text(m, 60) for m in missing[:10]) if isinstance(missing, list) else ''

    description = '\n'.join(filter(None, [
        clean_text(data.get('description'), 2000),
        f'Dead animals reported: {dead}.' if dead else '',
        f'Reason for urgency (AI): {clean_text(data.get("severity_reason"), 300)}' if data.get('severity_reason') else '',
        f'Farmer said (original language): {clean_text(data.get("original_text"), 1500)}' if data.get('original_text') else '',
        f'Details not collected: {missing}' if missing else '',
        f'Caller phone: {phone or "not available"}. Call language: {language}.',
    ]))

    incident = Incident(
        farmer_id=farmer.id,
        district_id=district.id if district else None,
        title=title or f'{animal.title()} health problem (phone call)',
        description=description,
        symptoms=symptoms,
        animal_type=animal,
        affected_count=max(clean_count(data.get('affected_count'), 1), 1),
        severity=severity,
        status='pending',
        village=village,
        taluka=taluk,
        ai_solution='[Source: AI phone assistant]\n\n' + clean_text(data.get('first_aid_given'), 1500),
    )
    if rag_output:
        incident.set_rag_data(rag_output)
        recommendations = rag_output.get('farmer_response', {}).get('recommended', [])
        vet_advisory = rag_output.get('vet_summary', {}).get('vet_advisory', 'Clinical examination advised.')
        incident.ai_solution = (
            '[Source: Sarvam call transcript + Agentic RAG Pipeline]\n\n'
            + 'FARMER ADVISORY:\n' + '\n'.join(f'• {item}' for item in recommendations)
            + '\n\nVETERINARY ADVISORY:\n' + vet_advisory
        )
    db.session.add(incident)
    db.session.flush()

    # Same alert the web form sends: district vets if there are any, otherwise all vets
    vets = VetProfile.query.filter_by(district_id=district.id).all() if district else []
    where = ', '.join(filter(None, [village, taluk, district.name if district else ''])) or 'location not given'
    body = (f'Reported by phone call (case #{incident.id}).\n\n'
            f'- Location: {where}\n- Animal: {animal.title()}\n- Symptoms: {symptoms or "not given"}\n'
            f'- Urgency set by AI: {severity.upper()}{"" if ai_chose_severity else " (not stated, treated as high)"}\n'
            f'- Caller phone: {phone or "not available"}\n\nPlease review, call the farmer and verify.')
    kind = 'emergency' if severity in ('high', 'critical') else 'alert'
    title_line = f'PHONE REPORT: {animal.title()} (Case #{incident.id})'
    for vet in vets or [None]:
        db.session.add(Message(
            sender_id=farmer.user_id,
            recipient_id=vet.user.id if vet and vet.user else None,
            recipient_role='vet',
            district_id=district.id if district else None,
            title=title_line, content=body, message_type=kind))

    if interaction_id:
        db.session.add(VoiceCallEvent(interaction_id=interaction_id, incident_id=incident.id))

    db.session.commit()
    return jsonify({
        'success': True,
        'incident_id': incident.id,
        'severity': severity,
        'vets_notified': len(vets),
        'known_caller': profile is not None,
    }), 201


def _verify_sarvam_delivery(raw_body):
    secret = os.environ.get('SARVAM_WEBHOOK_SECRET', '').strip()
    if len(secret) < 32:
        return 'unconfigured'

    timestamp = request.headers.get('Sarvam-Timestamp', '').strip()
    signature = request.headers.get('Sarvam-Signature', '').strip()
    try:
        timestamp_seconds = int(timestamp)
    except (TypeError, ValueError):
        return 'invalid'
    if abs(time.time() - timestamp_seconds) > 300:
        return 'expired'

    digest = hmac.new(
        secret.encode(), f'{timestamp}.'.encode() + raw_body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(f'sha256={digest}', signature):
        return 'invalid'
    return None


def _transcript_text(turns):
    if not isinstance(turns, list):
        return ''
    utterances = []
    for turn in turns:
        if not isinstance(turn, dict) or str(turn.get('role', '')).lower() not in ('user', 'caller'):
            continue
        # Prefer the original Indic transcript; fall back to Sarvam's English text.
        utterance = clean_text(turn.get('indic_text') or turn.get('en_text'), 1500)
        if utterance:
            utterances.append(utterance)
    return clean_text('\n'.join(utterances), MAX_TRANSCRIPT_CHARS)


def _agent_variable(variables, *names):
    normalized = {re.sub(r'[^a-z0-9]+', '_', str(key).lower()).strip('_'): value
                  for key, value in variables.items()}
    for name in names:
        value = normalized.get(name)
        if value is None:
            value = normalized.get(name.replace('_', ''))
        if isinstance(value, dict):
            value = value.get('value') or value.get('text')
        if value is not None and str(value).strip():
            return value
    return None


@voice_agent_bp.route('/webhook', methods=['POST'])
def sarvam_call_webhook():
    """Receive signed Sarvam call-completion events and run caller text through Agentic RAG."""
    raw_body = request.get_data(cache=True)
    verification = _verify_sarvam_delivery(raw_body)
    if verification == 'unconfigured':
        return jsonify({'success': False, 'error': 'Sarvam webhook is not configured'}), 503
    if verification:
        return jsonify({'success': False, 'error': 'Invalid or expired Sarvam signature'}), 401

    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({'success': False, 'error': 'JSON object expected'}), 400

    interaction_id = clean_text(data.get('interaction_id'), 160)
    if not interaction_id:
        return jsonify({'success': False, 'error': 'interaction_id is required'}), 400

    existing = db.session.get(VoiceCallEvent, interaction_id)
    if existing:
        return jsonify({'success': True, 'duplicate': True, 'incident_id': existing.incident_id}), 200

    transcript = _transcript_text(data.get('interaction_transcript'))
    if not transcript:
        return jsonify({'success': True, 'ignored': True, 'reason': 'No caller transcript'}), 200

    output_variables = data.get('output_agent_variables')
    final_variables = data.get('final_agent_variables')
    variables = {}
    if isinstance(output_variables, dict):
        variables.update(output_variables)
    if isinstance(final_variables, dict):
        variables.update(final_variables)

    extracted = {
        'is_livestock_incident': _agent_variable(variables, 'is_livestock_incident', 'livestock_incident'),
        'animal_type': _agent_variable(variables, 'animal_type', 'animal', 'species'),
        'title': _agent_variable(variables, 'title', 'issue_title', 'problem'),
        'symptoms': _agent_variable(variables, 'symptoms', 'symptoms_observed', 'health_issue'),
        'description': _agent_variable(variables, 'description', 'incident_description'),
        'severity': _agent_variable(variables, 'severity', 'urgency'),
        'affected_count': _agent_variable(variables, 'affected_count', 'animals_affected'),
        'village': _agent_variable(variables, 'village'),
        'taluk': _agent_variable(variables, 'taluk', 'taluka'),
        'district': _agent_variable(variables, 'district'),
        'dead_count': _agent_variable(variables, 'dead_count', 'animals_dead'),
        'call_language': _agent_variable(variables, 'call_language', 'language'),
        'first_aid_given': _agent_variable(variables, 'first_aid_given', 'action_taken'),
        'severity_reason': _agent_variable(variables, 'severity_reason'),
        'info_missing': _agent_variable(variables, 'info_missing', 'missing_information'),
    }

    # Sarvam agent variables win. If it only sends a transcript, extract structured
    # details first, then feed those details into the existing four-agent RAG pipeline.
    if not normalize_animal(extracted['animal_type']) or not extracted['symptoms']:
        model_result = AIService().extract_livestock_incident_from_text(transcript)
        if model_result:
            for key, value in model_result.items():
                if key not in extracted or extracted[key] in (None, '', []):
                    extracted[key] = value

    is_incident = extracted.get('is_livestock_incident')
    if is_incident is False or str(is_incident).strip().lower() in ('false', 'no', '0'):
        return jsonify({'success': True, 'ignored': True, 'reason': 'Not a livestock health report'}), 200

    animal = normalize_animal(extracted.get('animal_type'))
    symptoms = clean_text(extracted.get('symptoms'), 1000)
    if not animal or not symptoms:
        # Acknowledge the event to prevent endless webhook retries; no incident is fabricated.
        return jsonify({'success': True, 'ignored': True,
                        'reason': 'Could not extract animal type and symptoms from call'}), 200

    severity = clean_text(extracted.get('severity'), 20).lower()
    if severity not in SEVERITIES:
        severity = 'high'
    title = clean_text(extracted.get('title'), 200) or f'{animal.title()} health problem (phone call)'
    description = clean_text(extracted.get('description'), 2000) or transcript
    original_text = transcript
    caller_phone = clean_text(data.get('user_phone_number'), 20)
    analysis_input = {
        'animal_type': animal,
        'title': title,
        'issue_title': title,
        'symptoms': symptoms,
        'symptoms_observed': symptoms,
        'description': description,
        'severity': severity,
        'confidence': 0.9,
        'needs_vet_visit': True,
    }
    raw_form = {
        'source': 'phone_call', 'animal_type': animal, 'title': title,
        'symptoms': symptoms, 'description': description, 'severity': severity,
        'affected_count': clean_count(extracted.get('affected_count'), 1),
    }
    rag_service = current_app.config.get('RAG_SERVICE')
    if not rag_service:
        return jsonify({'success': False, 'error': 'Agentic RAG service is unavailable'}), 503

    try:
        rag_output = rag_service.run_pipeline(analysis_input, raw_form)
    except Exception as exc:
        db.session.rollback()
        current_app.logger.exception('Sarvam call transcript processing failed')
        return jsonify({'success': False, 'error': 'Call transcript processing failed; retry delivery'}), 503

    incident_data = {
        **extracted,
        'animal_type': animal,
        'title': title,
        'symptoms': symptoms,
        'description': description,
        'original_text': original_text,
        'caller_phone': caller_phone,
        'severity': severity,
        'affected_count': raw_form['affected_count'],
    }
    try:
        response, status = _save_voice_incident(incident_data, rag_output, interaction_id)
        return response, status
    except IntegrityError:
        db.session.rollback()
        existing = db.session.get(VoiceCallEvent, interaction_id)
        if existing:
            return jsonify({'success': True, 'duplicate': True, 'incident_id': existing.incident_id}), 200
        current_app.logger.exception('Could not save Sarvam call incident')
        return jsonify({'success': False, 'error': 'Call incident could not be saved'}), 503
