# PashuSetu frontend

Warm field-to-command UI (English, Hindi, Kannada), inspired by the supplied Vetra reference and adapted to PashuSetu's existing role workflows. Flask serves the Jinja pages from the project root, so there is no separate frontend build step.

## Run

From the project root (not from this folder):

```powershell
python app.py
```

Then open http://localhost:5000. The app serves `templates/` and `static/` from the project root.

## What is in this folder

- `templates/` and `static/`: reference copies only; Flask does not serve these paths.
- `static/css/tokens.css`: every colour, font, size, spacing and radius.
- `static/css/glass.css` and `static/css/vetra.css`: legacy utilities plus the PashuSetu visual layer on top of Bootstrap 5.3.
- `static/js/i18n.js`: the EN / HI / KN dictionary and language switch.
- `static/img/`: logo (`pashusetu-logo.png`, `pashusetu-mark.png`) and background art.
- `design-brief.md`, `api-contract.md`, `CLAUDE.md`, `design-refs/`: design rules and references.

## Served application files

The app reads `../templates` and `../static` from the project root. Make UI changes there.
