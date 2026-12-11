# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Farmers report livestock health issues, with or without a photo, and follow their incidents, messages, vaccination records, and biosecurity guidance.
- Veterinarians review district incidents, assign or schedule work, record outcomes, and message farmers.
- District heads monitor incidents, farms, verified veterinarians, vaccination summaries, and send district alerts.
- State heads monitor district-level summaries, maps, messages, and send state alerts.

## Product Purpose

PashuSetu is a Karnataka livestock health incident and response portal. It connects farmer reports to veterinary review and district and state monitoring. Success means a report can be submitted, reviewed, and followed through the existing role-based workflow.

## Positioning

The project combines farmer incident reporting, optional AI-assisted image analysis and guidance, vet incident workflows, and administrative district/state dashboards in one application.

## Operating Context

Farmers may use the service outdoors on a phone and may use English, Hindi, or Kannada. Veterinarians work through incident queues. District and state staff use denser dashboards for oversight. The running app is server-rendered by Flask using Jinja templates in the project root.

## Capabilities and Constraints

- Authentication is Flask-Login session based; roles are `farmer`, `vet`, `district_head`, and `state_head`.
- Existing server routes and form/API contracts are authoritative. This UI work does not introduce routes or alter backend business logic.
- Farmers can submit incident forms with optional images. Image analysis can prefill a draft; an uploaded image rejected as non-animal asks the farmer to upload an actual animal image, while the farmer can proceed without an image.
- Vets review, schedule, resolve, and message through the existing endpoints.
- District and state dashboards use current backend summaries, maps, alert forms, and state insights. The state insight endpoint returns fixed rule-based text. District chart endpoints containing random values are not suitable for reporting.
- There is no animal passport, add-animal workflow, vet booking/discovery, offline synchronization, farm-level outbreak radius, or live outbreak prediction in the backend.
- The site supports an English/Hindi/Kannada language switch. Stored user and model-generated content is not automatically translated.

## Brand Commitments

Keep the PashuSetu name and existing logo assets. The owner asked for a close visual adaptation of the Vetra reference while retaining PashuSetu features. Do not use Vetra's name, sample people, screenshots, or capability claims.

## Evidence on Hand

- Product behavior: `frontend/api-contract.md` and the route/template code in `backend/routes/` and `templates/`.
- Existing brand assets: `static/img/pashusetu-mark.png`, `static/img/pashusetu-logo.png`.
- External visual reference supplied by the owner: https://www.vetra.co.in/#cooperatives.
- No user-approved customer stories, measured impact, or live outbreak examples are on hand; do not invent them.

## Product Principles

- Keep farmer reporting simple and allow a report without a photo.
- Present AI image analysis as assistance, not a veterinary diagnosis.
- Make incident ownership and status understandable across the response roles.
- Use only backend-provided records and metrics as factual dashboard content.

## Accessibility & Inclusion

Keep the English, Hindi, and Kannada switch, clear labels, keyboard focus indicators, readable contrast in bright outdoor settings, and large touch targets on farmer-facing controls.
