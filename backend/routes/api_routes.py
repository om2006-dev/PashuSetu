from flask import Blueprint, request, jsonify
from flask_login import login_required, current_user
from backend.services.ai_service import AIService
from backend.services.incident_service import IncidentService
from backend.services.dashboard_service import DashboardService
from backend.services.voice_service import VoiceService
from backend.rag.animal_filter import normalize_animal
from backend.permissions import vet_can_act_on
from models import db, Incident
import base64
import os
import tempfile

api_bp = Blueprint('api', __name__)
ai_service = AIService()

# Reference to global RAG service set on app startup
_rag_service = None

def init_api_rag_service(rag_service_instance):
    global _rag_service
    _rag_service = rag_service_instance

@api_bp.route('/analyze-image', methods=['POST'])
@login_required
def analyze_image_endpoint():
    """
    POST /analyze-image
    Analyzes an uploaded image using Gemma Vision API and runs Agentic RAG pipeline.
    """
    if 'image' not in request.files:
        return jsonify({'success': False, 'error': 'No image file provided'}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({'success': False, 'error': 'No selected file'}), 400

    try:
        image_bytes = file.read()
        mime_type = file.content_type or 'image/jpeg'
        target_lang = request.form.get('language') or request.args.get('language') or 'en'

        # Step 1: Gemma Vision Analysis
        gemma_json = ai_service.analyze_image_with_gemma(image_bytes, mime_type)

        # Do not let an empty or out-of-scope prediction fall through to the
        # image agent, whose general-purpose fallback is cattle.
        analysis_available = gemma_json.pop('_analysis_available', True)
        if not analysis_available:
            return jsonify({
                'success': False,
                'error_code': 'image_analysis_unavailable',
                'error': 'Image analysis is unavailable right now. Please try again later or fill out the report manually.'
            }), 503

        animal = gemma_json.get('animal_type') or gemma_json.get('animal')
        model_says_no_animal = gemma_json.get('is_animal') is False or str(
            gemma_json.get('is_animal', '')
        ).strip().lower() in {'false', 'no', '0'}
        if model_says_no_animal or not normalize_animal(animal):
            return jsonify({
                'success': False,
                'error_code': 'animal_not_detected',
                'error': 'We could not identify a livestock animal in this photo. Please upload a clear image of an actual animal.'
            }), 422

        # Step 2: Run Agentic RAG Pipeline
        if _rag_service:
            rag_output = _rag_service.run_pipeline(gemma_json)
        else:
            rag_output = {"gemma_raw": gemma_json}

        incident_data = rag_output.get("incident", {})

        # Step 3: If target language is Kannada, translate auto-fill text fields to Kannada
        if target_lang == 'kn':
            if gemma_json.get("possible_concern"):
                gemma_json["possible_concern"] = ai_service.translate_text_to_kannada(gemma_json["possible_concern"])
            if gemma_json.get("farmer_action"):
                gemma_json["farmer_action"] = ai_service.translate_text_to_kannada(gemma_json["farmer_action"])
            if isinstance(gemma_json.get("visible_abnormalities"), list):
                gemma_json["visible_abnormalities"] = [ai_service.translate_text_to_kannada(s) for s in gemma_json["visible_abnormalities"]]
            elif isinstance(gemma_json.get("visible_abnormalities"), str):
                gemma_json["visible_abnormalities"] = ai_service.translate_text_to_kannada(gemma_json["visible_abnormalities"])

            if incident_data.get("issue_title"):
                incident_data["issue_title"] = ai_service.translate_text_to_kannada(incident_data["issue_title"])
            if incident_data.get("symptoms"):
                incident_data["symptoms"] = ai_service.translate_text_to_kannada(incident_data["symptoms"])
            if incident_data.get("description"):
                incident_data["description"] = ai_service.translate_text_to_kannada(incident_data["description"])

        return jsonify({
            'success': True,
            'gemma_output': gemma_json,
            'analysis': incident_data,
            'rag_response': rag_output
        })

    except Exception as e:
        print(f"Error in /analyze-image: {e}")
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/rag/query', methods=['POST'])
@login_required
def rag_query_endpoint():
    """
    POST /rag/query
    Direct Agentic RAG semantic search and reasoning query.
    Body JSON: { "animal_type": "cattle", "symptoms": "Fever, tongue blisters", "severity": "high" }
    """
    data = request.get_json() or {}
    animal_type = data.get("animal_type", "cattle")
    symptoms = data.get("symptoms", "Fever and skin lesions")
    severity = data.get("severity", "high")

    try:
        if _rag_service:
            result = _rag_service.direct_rag_query(animal_type, symptoms, severity)
        else:
            return jsonify({'error': 'RAG service not initialized'}), 500

        return jsonify({'success': True, 'data': result})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/vet/verify', methods=['POST'])
@login_required
def vet_verify_endpoint():
    """
    POST /vet/verify
    Processes Vet action (✓ Verify, ✗ Reject, ✎ Edit + Comment Box).
    Body JSON or Form: { "incident_id": 1, "action": "verify"|"reject"|"edit", "vet_notes": "...", "edited_fields": {...} }
    """
    if current_user.role != 'vet':
        return jsonify({'error': 'Unauthorized. Vet role required.'}), 403

    data = request.get_json() if request.is_json else request.form.to_dict()
    
    incident_id = data.get("incident_id")
    action = data.get("action")  # 'verify', 'reject', 'save_changes', 'edit'
    ai_rating = data.get("ai_assessment_rating", "correct")
    vet_notes = data.get("vet_notes", "")
    edited_fields = data.get("edited_fields") or {}

    if not incident_id or not action:
        return jsonify({'error': 'Missing incident_id or action'}), 400

    try:
        incident_id = int(incident_id)
    except (TypeError, ValueError):
        return jsonify({'error': 'Invalid incident_id'}), 400
    target = db.session.get(Incident, incident_id)
    if not target:
        return jsonify({'error': 'Incident not found'}), 404
    vet_profile, perm_error = vet_can_act_on(target)
    if perm_error:
        return jsonify({'error': perm_error}), 403
    if not isinstance(edited_fields, dict):
        edited_fields = {}

    incident, err = IncidentService.vet_verify_incident(
        incident_id=int(incident_id),
        vet_id=vet_profile.id,
        action=action,
        ai_assessment_rating=ai_rating,
        vet_notes=vet_notes,
        edited_fields=edited_fields
    )

    if err:
        return jsonify({'error': err}), 400

    return jsonify({
        'success': True,
        'message': f'Incident #{incident.id} report successfully processed ({action.replace("_", " ").title()})!',
        'incident_status': incident.status,
        'vet_verified': incident.vet_verified,
        'district_alert_triggered': incident.severity in ['high', 'critical'],
        'farmer_notified': True
    })


@api_bp.route('/vet/incidents', methods=['GET'])
@login_required
def vet_incidents_endpoint():
    """
    GET /vet/incidents
    Returns list of incidents for vet's district with RAG details.
    """
    if current_user.role != 'vet':
        return jsonify({'error': 'Unauthorized'}), 403

    profile = current_user.vet_profile
    status_filter = request.args.get('status')
    
    incidents = DashboardService.get_vet_incidents(profile.district_id, status_filter)

    results = []
    for inc in incidents:
        results.append({
            "id": inc.id,
            "title": inc.title,
            "animal_type": inc.animal_type,
            "symptoms": inc.symptoms,
            "severity": inc.severity,
            "status": inc.status,
            "vet_verified": inc.vet_verified,
            "created_at": inc.created_at.strftime('%Y-%m-%d %H:%M:%S'),
            "images": inc.get_images_list(),
            "rag_data": inc.get_rag_data(),
            "vet_correction": inc.get_vet_correction_data()
        })

    return jsonify({'success': True, 'incidents': results})


def _district_scope(requested_id=None):
    """District ids the signed-in user may read: a district head their own, the state head any."""
    if current_user.role == 'district_head' and current_user.district_profile:
        return current_user.district_profile.district_id
    if current_user.role == 'state_head':
        return requested_id if requested_id else 1
    return None


@api_bp.route('/district/dashboard', methods=['GET'])
@login_required
def district_dashboard_endpoint():
    """
    GET /district/dashboard
    Outbreak events, risk levels and map markers. District heads see their own district;
    the state head may pass ?district_id=. Other roles are refused.
    """
    requested = request.args.get('district_id', type=int)
    district_id = _district_scope(requested)
    if district_id is None:
        return jsonify({'error': 'Unauthorized'}), 403

    data = DashboardService.get_district_dashboard(district_id)
    if not data:
        return jsonify({'error': 'District not found'}), 404

    return jsonify({'success': True, 'data': data})


@api_bp.route('/state/dashboard', methods=['GET'])
@login_required
def state_dashboard_endpoint():
    """
    GET /state/dashboard
    Aggregated heatmap points, disease trends and verification stats. State head only.
    """
    if current_user.role != 'state_head':
        return jsonify({'error': 'Unauthorized'}), 403
    data = DashboardService.get_state_dashboard()
    return jsonify({'success': True, 'data': data})


@api_bp.route('/voice/stt', methods=['POST'])
@login_required
def voice_stt_endpoint():
    """
    POST /api/voice/stt
    Transcribes audio with Gnani Vachana STT (auto language detection),
    falling back to OpenAI Whisper if Gnani is unavailable.
    """
    if 'audio' not in request.files:
        return jsonify({'error': 'No audio file provided', 'success': False}), 400

    audio_file = request.files['audio']
    lang = request.form.get('language', 'kn')

    with tempfile.NamedTemporaryFile(delete=False, suffix=".wav") as tmp:
        audio_file.save(tmp.name)
        tmp_path = tmp.name

    try:
        res = VoiceService.transcribe_audio_gnani(tmp_path)
        if not res.get('success'):
            fallback = VoiceService.transcribe_audio_whisper(tmp_path, language=lang)
            if fallback.get('success'):
                res = fallback
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)

    return jsonify(res), (200 if res.get('success') else 502)


@api_bp.route('/voice/tts', methods=['POST'])
@login_required
def voice_tts_endpoint():
    """
    POST /api/voice/tts
    Synthesizes Kannada / English text into audio using Murf AI.
    """
    data = request.get_json() if request.is_json else request.form.to_dict()
    text = data.get('text', '')
    lang = data.get('language', 'kn')

    if not text:
        return jsonify({'error': 'No text provided', 'success': False}), 400

    res = VoiceService.generate_speech_murf(text, language=lang)
    return jsonify(res)


@api_bp.route('/translate', methods=['POST'])
@login_required
def translate_endpoint():
    """
    POST /api/translate
    Translates text dynamically using AIService / Gemma.
    """
    data = request.get_json() if request.is_json else request.form.to_dict()
    text = data.get('text', '')
    if not text:
        return jsonify({'translated': '', 'success': False})

    translated = ai_service.translate_text_to_kannada(text)
    return jsonify({'translated': translated, 'success': True})


@api_bp.route('/district/<int:district_id>/stats')
@login_required
def district_stats_api(district_id):
    """Real per-month incident counts for the last 6 months (no generated data)."""
    from models import District, FarmerProfile, Incident, get_ist

    allowed = _district_scope(district_id)
    if allowed is None or (current_user.role == 'district_head' and allowed != district_id):
        return jsonify({'error': 'Unauthorized'}), 403

    district = db.session.get(District, district_id)
    if not district:
        return jsonify({'error': 'District not found'}), 404

    now = get_ist()
    buckets = []
    year, month = now.year, now.month
    for _ in range(6):
        buckets.append((year, month))
        month -= 1
        if month == 0:
            month, year = 12, year - 1
    buckets.reverse()
    counts = {key: 0 for key in buckets}
    for (created,) in db.session.query(Incident.created_at).filter(Incident.district_id == district_id):
        if created and (created.year, created.month) in counts:
            counts[(created.year, created.month)] += 1

    month_names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return jsonify({
        'months': [month_names[m - 1] for _, m in buckets],
        'incidents': [counts[key] for key in buckets],
        'vaccination_coverage': district.vaccination_coverage,
        'total_farms': FarmerProfile.query.filter_by(district_id=district_id).count(),
        'active_cases': Incident.query.filter(
            Incident.district_id == district_id,
            Incident.status.in_(['pending', 'assigned', 'in_progress'])
        ).count()
    })


@api_bp.route('/mark-messages-read', methods=['POST'])
@login_required
def mark_messages_read():
    from models import Message
    Message.query.filter_by(recipient_id=current_user.id).update({'is_read': True})
    from models import db
    db.session.commit()
    return jsonify({'status': 'success'})
