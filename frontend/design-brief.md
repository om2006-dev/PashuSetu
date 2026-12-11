# PashuSetu field-to-command UI

**Status: approved by the owner in this task.** Visual reference: [Vetra](https://www.vetra.co.in/#cooperatives). The instruction is to match its look closely while keeping PashuSetu's features, with a farmer-first landing page and the full vet-to-district flow.

## Architecture and scope

- Flask serves the Jinja pages from root `templates/` and assets from root `static/`.
- Preserve Flask-Login, roles, routes, backend data shapes, template variables, form actions, field names, and JavaScript element IDs. Do not create a new frontend app or new endpoints.
- Restyle the public home/about/auth pages, farmer dashboard/report/incident pages, and vet/district/state dashboards.
- Existing logo, language switch, maps, charts, and workflow controls remain functional.

## Audience and use

Farmers may be outdoors with one hand free on a phone and may prefer Kannada or Hindi. Vets handle an incident queue between visits. District and state staff scan denser operational information on desktop. Prioritize sunlight contrast, clear statuses, and comfortable touch targets.

## Visual direction

Use a warm cream ground, rounded white panels, charcoal typography, and restrained olive/forest green accents inspired by the supplied reference. Use the existing Bricolage Grotesque and Figtree faces plus the existing Hindi/Kannada faces. Keep the existing PashuSetu identity; do not reproduce Vetra assets, brand, names, or sample data. Avoid decorative glass/blur and gradients. All colors, fonts, spacing, radii, and type sizes live in `static/css/tokens.css`.

## Product truth

Build with existing endpoint data only. Farmer reports can be submitted with no photo; uploaded non-animal photos should trigger the existing image rejection state and let the farmer retry with an animal photo or continue without one. Vet review remains the authoritative diagnosis flow. District and state views show current backend summaries; do not present random chart values as real trends. No UI should imply animal passports, adding animals, vet discovery/booking, offline sync, a farm-radius alert system, or live outbreak forecasting.

## Language and accessibility

Keep English, Hindi, and Kannada selection, script-aware font stacks, visible keyboard focus, semantic status labels, readable contrast, and responsive layouts. Preserve backend-entered and AI-generated text without claiming automatic translation.
