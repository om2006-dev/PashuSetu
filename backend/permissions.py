"""Shared role/ownership checks, so routes cannot act on data outside a user's scope."""

from flask_login import current_user

SEVERITIES = ('low', 'medium', 'high', 'critical')


def vet_can_act_on(incident):
    """A verified vet may act on incidents in their own district or already assigned to them.

    Returns (vet_profile, None) when allowed, or (None, message) when not.
    """
    if not current_user.is_authenticated or current_user.role != 'vet':
        return None, 'Veterinarian role required.'
    profile = current_user.vet_profile
    if not profile:
        return None, 'Veterinarian profile not found.'
    if not profile.is_verified:
        return None, 'Your veterinarian account is awaiting verification by your district head.'
    if incident.vet_id != profile.id and incident.district_id != profile.district_id:
        return None, 'This incident is outside your district.'
    return profile, None


def user_can_view_photo(incident):
    """Who may see an incident's photos: owner farmer, vets/district head of that district, state head."""
    if not current_user.is_authenticated:
        return False
    role = current_user.role
    if role == 'state_head':
        return True
    if role == 'farmer':
        profile = current_user.farmer_profile
        return bool(profile and incident.farmer_id == profile.id)
    if role == 'vet':
        profile = current_user.vet_profile
        return bool(profile and (incident.vet_id == profile.id or incident.district_id == profile.district_id))
    if role == 'district_head':
        profile = current_user.district_profile
        return bool(profile and incident.district_id == profile.district_id)
    return False


def messages_visible_to(user, role, district_id):
    """Filter for the messages a user should see.

    Personal messages (recipient_id), plus broadcasts for the user's role -- or for everyone
    (recipient_role empty) -- that are for the user's district or sent statewide (no district).
    """
    from sqlalchemy import and_, or_
    from models import Message

    broadcast = and_(
        Message.recipient_id.is_(None),
        or_(Message.recipient_role == role, Message.recipient_role.is_(None)),
        or_(Message.district_id == district_id, Message.district_id.is_(None)),
    )
    return or_(Message.recipient_id == user.id, broadcast)

ALERT_TYPES = ('alert', 'emergency', 'general')
ALERT_ROLES = ('all', 'farmer', 'vet')


def clean_alert_form(form):
    """Validated (title, content, recipient_role, message_type) or an error message."""
    title = (form.get('title') or '').strip()
    content = (form.get('content') or '').strip()
    recipient_role = form.get('recipient_role', 'all')
    message_type = form.get('message_type', 'alert')
    if not title or not content:
        return None, 'Enter a title and a message for the alert.'
    if len(title) > 200 or len(content) > 4000:
        return None, 'The alert is too long. Keep the title under 200 and the message under 4000 characters.'
    if recipient_role not in ALERT_ROLES or message_type not in ALERT_TYPES:
        return None, 'Choose a valid recipient and alert type.'
    return (title, content, recipient_role, message_type), None
