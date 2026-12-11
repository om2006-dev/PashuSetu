---
world: Vetra-inspired field-to-command
reference: https://www.vetra.co.in/#cooperatives
---

# PashuSetu visual system

## Direction

Adapt the reference's warm, approachable product presentation to PashuSetu's real workflows. Public pages use a clear field-response story. Operational pages remain recognizable dashboards with familiar navigation, forms, tables, maps, and queues. The reference contributes a warm paper ground, rounded white work surfaces, bold rounded display type, and quiet olive/forest accents. It does not contribute its product claims, sample data, imagery, or product identity.

## Scene and modes

Farmers may read and act outdoors in bright light on a phone; prioritize contrast, short instructions, and easy touch targets. Vets work through cases. District/state staff need scannable, denser summaries. The home page is Persuade; authenticated dashboards and forms are Operate.

## Palette and surfaces

Use the tokens in `static/css/tokens.css`: warm cream background, white panels, dark charcoal text, olive/forest actions, and distinct semantic status colors. Panels have a fine neutral border, generous rounded corners, and a soft offset shadow. Avoid decorative blur and gradients. Status color always accompanies a label or icon.

## Typography

Use the existing Bricolage Grotesque and Figtree families for English display/body, with the existing Hindi and Kannada script faces switched by language. Keep the text scale and spacing in CSS tokens.

## Content and product truth

Keep the PashuSetu name and existing logos. Use real server-provided values. Do not imply animal passports, adding animals, nearby vet booking, offline synchronization, a farm-radius alert engine, or live outbreak forecasting; those features are not provided by current endpoints. Label AI outputs as assistance and preserve existing backend forms, field names, IDs, actions, and role-specific routes.

## Responsive behavior

At phone widths, stack forms and dashboard content, retain the farmer bottom navigation, and keep essential controls within comfortable touch reach. At desktop widths, preserve the sidebar and give maps, tables, and review queues enough room. Verify both sizes in the rendered app.
