import os
import json
import math
import requests
from datetime import datetime
from flask import Blueprint, render_template, request, redirect, url_for, flash, send_from_directory, current_app, jsonify, Response, abort
from flask_login import login_required, current_user
from werkzeug.utils import secure_filename
from models import db, User, FarmerProfile, VetProfile, Incident, VaccinationRecord, Message, get_ist
from data import BIOSAFETY_TIPS, DISEASES
from backend.services.ai_service import AIService
from backend.permissions import user_can_view_photo, messages_visible_to
from backend.services.supabase_storage import SupabaseStorageService, StorageNotConfigured
from backend.rag.animal_filter import normalize_animal

farmer_bp = Blueprint('farmer', __name__)

ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@farmer_bp.route('/farmer/dashboard')
@login_required
def farmer_dashboard():
    if current_user.role != 'farmer':
        flash('Access denied', 'danger')
        return redirect(url_for('auth.index'))

    profile = current_user.farmer_profile
    if not profile:
        flash('Profile not found', 'danger')
        return redirect(url_for('auth.index'))

    incidents = Incident.query.filter_by(farmer_id=profile.id).order_by(Incident.created_at.desc()).all()
    vaccinations = VaccinationRecord.query.filter_by(farmer_id=profile.id).all()
    messages = Message.query.filter(
        messages_visible_to(current_user, 'farmer', profile.district_id)
    ).order_by(Message.created_at.desc()).limit(10).all()

    return render_template('farmer_dashboard.html', 
                         profile=profile, 
                         incidents=incidents, 
                         vaccinations=vaccinations,
                         messages=messages,
                         tips=BIOSAFETY_TIPS)

@farmer_bp.route('/farmer/report-emergency', methods=['GET', 'POST'])
@login_required
def report_emergency():
    if current_user.role != 'farmer':
        flash('Access denied', 'danger')
        return redirect(url_for('auth.index'))

    if request.method == 'POST':
        profile = current_user.farmer_profile

        title = request.form.get('title')
        description = request.form.get('description')
        symptoms = request.form.get('symptoms')
        animal_type = request.form.get('animal_type')
        try:
            affected_count = int(request.form.get('affected_count', 1))
        except (TypeError, ValueError):
            flash('Enter a valid number of affected animals.', 'danger')
            return redirect(url_for('farmer.report_emergency'))
        if not 1 <= affected_count <= 100000:
            flash('The number of affected animals must be between 1 and 100,000.', 'danger')
            return redirect(url_for('farmer.report_emergency'))
        photo_urgency = ''

        # A photo is optional. If one is supplied, verify every accepted image
        # before saving anything so rejected images never become case evidence.
        files = [
            file for file in request.files.getlist('images')
            if file and file.filename and allowed_file(file.filename)
        ]
        if files:
            image_service = AIService()
            for file in files:
                prediction = image_service.analyze_image_with_gemma(
                    file.read(), file.mimetype or 'image/jpeg'
                )
                file.seek(0)

                analysis_available = prediction.pop('_analysis_available', True)
                animal = prediction.get('animal_type') or prediction.get('animal')
                model_says_no_animal = prediction.get('is_animal') is False or str(
                    prediction.get('is_animal', '')
                ).strip().lower() in {'false', 'no', '0'}

                if not analysis_available:
                    error_code = 'image_analysis_unavailable'
                    error_message = (
                        'We could not check this photo right now. Please try another photo, '
                        'or remove it and submit the report without a photo.'
                    )
                    status_code = 503
                elif model_says_no_animal or not normalize_animal(animal):
                    error_code = 'animal_not_detected'
                    error_message = (
                        'We could not identify a livestock animal in this photo. Please upload '
                        'a clear photo of an actual animal, or remove it and submit the report without a photo.'
                    )
                    status_code = 422
                else:
                    photo_urgency = photo_urgency or str(prediction.get('urgency') or '')
                    continue

                if 'application/json' in request.headers.get('Accept', ''):
                    return jsonify({
                        'success': False,
                        'error_code': error_code,
                        'error': error_message,
                    }), status_code

                flash(error_message, 'warning')
                return redirect(url_for('farmer.report_emergency'))

        # The AI model rates severity; the farmer is not asked to.
        triage = AIService().classify_severity(
            animal_type, symptoms, description, affected_count,
            title=title, photo_urgency=photo_urgency,
        )
        severity = triage['severity']

        # Store incident photos durably on Vercel; local development keeps its
        # existing filesystem behavior. Database rows store only the object key.
        images = []
        storage = SupabaseStorageService()
        storage_required = bool(os.environ.get('VERCEL'))
        uploaded_keys = []
        try:
            if storage_required and not storage.configured:
                raise StorageNotConfigured('Production photo storage is not configured')
            for file in files:
                safe_name = secure_filename(file.filename) or 'animal-photo'
                filename = f"incident_{datetime.now().strftime('%Y%m%d_%H%M%S_%f')}_{safe_name}"
                if storage.configured:
                    storage.upload(filename, file.read(), file.mimetype or 'application/octet-stream')
                    uploaded_keys.append(filename)
                else:
                    file.seek(0)
                    file.save(os.path.join(current_app.config['UPLOAD_FOLDER'], filename))
                images.append(filename)
        except (StorageNotConfigured, requests.RequestException, RuntimeError) as exc:
            for key in uploaded_keys:
                try:
                    storage.delete(key)
                except Exception:
                    current_app.logger.exception('Could not clean up a partial photo upload')
            current_app.logger.warning('Incident photo storage unavailable: %s', type(exc).__name__)
            message = 'Photo storage is unavailable. Please try again, or remove the photo and submit without one.'
            if 'application/json' in request.headers.get('Accept', ''):
                return jsonify({'success': False, 'error_code': 'photo_storage_unavailable', 'error': message}), 503
            flash(message, 'warning')
            return redirect(url_for('farmer.report_emergency'))

        incident = Incident(
            farmer_id=profile.id,
            district_id=profile.district_id,
            title=title,
            description=description,
            symptoms=symptoms,
            animal_type=animal_type,
            affected_count=affected_count,
            severity=severity,
            status='pending',
            village=profile.village,
            taluka=profile.taluka
        )
        if images:
            incident.set_images_list(images)

        db.session.add(incident)
        db.session.commit()

        # Run Agentic RAG Pipeline
        mock_gemma = {
            "animal_type": animal_type,
            "title": title,
            "symptoms": symptoms,
            "description": description,
            "severity": severity,
            "confidence": 0.90,
            "needs_vet_visit": True
        }
        raw_form = {
            "title": title,
            "description": description,
            "symptoms": symptoms,
            "animal_type": animal_type,
            "affected_count": affected_count,
            "severity": severity
        }
        
        try:
            from backend.services.rag_service import RAGService
            rag_service = current_app.config.get('RAG_SERVICE')
            if rag_service:
                rag_output = rag_service.run_pipeline(mock_gemma, raw_form)
                incident.set_rag_data(rag_output)
                
                # Format legacy ai_solution string for backward compatibility
                farmer_recs = "\n".join([f"• {r}" for r in rag_output.get("farmer_response", {}).get("recommended", [])])
                vet_adv = rag_output.get("vet_summary", {}).get("vet_advisory", "Clinical examination advised.")
                incident.ai_solution = f"[Source: Agentic RAG Pipeline]\n\nFARMER ADVISORY:\n{farmer_recs}\n\nVETERINARY ADVISORY:\n{vet_adv}"
            else:
                raise Exception("RAG service not available")
        except Exception as ex:
            print(f"Error running Agentic RAG pipeline in report_emergency: {ex}")
            ai_service = AIService()
            incident.ai_solution = ai_service.generate_ai_solution(description, symptoms, animal_type, images, current_app.config['UPLOAD_FOLDER'])

        # Notify Veterinary Doctor(s) of the newly submitted emergency report
        vets = []
        if profile and profile.district_id:
            vets = VetProfile.query.filter_by(district_id=profile.district_id).all()
            for vet in vets:
                if vet.user:
                    vet_msg = Message(
                        sender_id=current_user.id,
                        recipient_id=vet.user.id,
                        recipient_role='vet',
                        district_id=profile.district_id,
                        title=f"🚨 EMERGENCY REPORT: {animal_type.title()} in {profile.village or 'District'} (Case #{incident.id})",
                        content=f"Farmer {current_user.username} reported an emergency livestock case (#{incident.id}).\n\n"
                                f"• Location: {profile.village or 'N/A'}, {profile.taluka or 'N/A'}\n"
                                f"• Animal Type: {animal_type.title()}\n"
                                f"• Symptoms: {symptoms}\n"
                                f"• Severity (AI-assessed): {severity.upper()} - {triage['reason']}\n"
                                f"• Affected Count: {affected_count}\n\n"
                                f"Please review, examine, and verify this report.",
                        message_type='emergency' if severity in ['high', 'critical'] else 'alert'
                    )
                    db.session.add(vet_msg)
        if not vets:
            vet_msg = Message(
                sender_id=current_user.id,
                recipient_role='vet',
                district_id=profile.district_id if profile else None,
                title=f"🚨 EMERGENCY REPORT: {animal_type.title()} (Case #{incident.id})",
                content=f"Farmer {current_user.username} reported an emergency livestock case (#{incident.id}).\n\n"
                        f"• Animal Type: {animal_type.title()}\n"
                        f"• Symptoms: {symptoms}\n"
                        f"• Severity: {severity.upper()}\n\n"
                        f"Please review and verify this report.",
                message_type='emergency' if severity in ['high', 'critical'] else 'alert'
            )
            db.session.add(vet_msg)

        db.session.commit()

        flash(f"Emergency reported successfully! AI rated this case {severity.upper()}: {triage['reason']}", 'success')
        return redirect(url_for('farmer.view_incident', incident_id=incident.id))

    return render_template('report_emergency.html', diseases=DISEASES)

@farmer_bp.route('/incident/<int:incident_id>')
@login_required
def view_incident(incident_id):
    incident = Incident.query.get_or_404(incident_id)

    # Authorization check
    if current_user.role == 'farmer':
        if not current_user.farmer_profile or incident.farmer_id != current_user.farmer_profile.id:
            flash('Access denied', 'danger')
            return redirect(url_for('farmer.farmer_dashboard'))

    elif current_user.role == 'vet':
        if not current_user.vet_profile:
            flash('Access denied', 'danger')
            return redirect(url_for('auth.index'))
        
        # Allow vet to view if in their district OR assigned to them
        if incident.district_id and incident.district_id != current_user.vet_profile.district_id and incident.vet_id != current_user.vet_profile.id:
            flash('Access denied. Incident is outside your assigned district.', 'danger')
            return redirect(url_for('vet.vet_dashboard'))
        
        # Auto-assign unassigned pending incident to this reviewing vet
        if not incident.vet_id and current_user.vet_profile.is_verified:
            incident.vet_id = current_user.vet_profile.id
            if incident.status == 'pending':
                incident.status = 'assigned'
            db.session.commit()

    elif current_user.role == 'district_head':
        if not current_user.district_profile or (incident.district_id and incident.district_id != current_user.district_profile.district_id):
            flash('Access denied', 'danger')
            return redirect(url_for('district.district_dashboard'))

    return render_template('view_incident.html', incident=incident)

@farmer_bp.route('/uploads/<filename>')
@login_required
def uploaded_file(filename):
    # Photos are private: only people who may see the incident they belong to.
    owner = Incident.query.filter(Incident.images.contains(filename, autoescape=True)).all()
    if not any(f'"{filename}"' in (inc.images or '') and user_can_view_photo(inc) for inc in owner):
        abort(404)
    storage = SupabaseStorageService()
    if storage.configured:
        try:
            content, content_type = storage.download(filename)
        except requests.RequestException:
            current_app.logger.exception('Incident photo download failed')
            abort(503)
        except RuntimeError:
            abort(404)
        return Response(content, mimetype=content_type, headers={'Cache-Control': 'private, max-age=300', 'X-Content-Type-Options': 'nosniff'})
    if os.environ.get('VERCEL'):
        abort(503)
    return send_from_directory(current_app.config['UPLOAD_FOLDER'], filename)
