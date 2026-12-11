# Frontend rules

These rules are strict. If one cannot be met, stop and ask instead of working around it.

## 1. Read before coding

Before writing or editing any UI code, read both files in this folder, in full:

1. `api-contract.md`: the endpoints and data shapes the UI may use.
2. `design-brief.md`: audience, tone, visual direction and constraints.

If either file is missing or empty, do not write UI code. Say which file is missing and offer to draft it. A draft must be approved before it counts.

## 2. Map UI strictly to real backend data

The backend is Flask, in `../app.py`, `../models.py` and `../backend/`.

- Every displayed field, form input, status value and action must match something in `api-contract.md`, which in turn must match the backend code.
- Use the backend's exact field names, types and enum values.
- Do not invent fields, endpoints, statistics or sample records, and do not fill gaps with placeholder data that looks real.
- If the design needs data the backend does not provide, report the gap. Do not mock it silently.
- If `api-contract.md` and the code disagree, the code is the truth: report the mismatch and fix the contract before building on it.
- Some routes return JSON and others render server-side templates. Record which is which, and do not assume a JSON endpoint exists for a page.
- Handle loading, empty, error and unauthorised states for every data view.

## 3. Banned

- Purple or blue gradients, including purple-to-blue, indigo and violet blends, in backgrounds, text, borders, buttons or charts.
- Inter and Roboto, whether chosen explicitly or inherited. Every `font-family` stack names a deliberate typeface first, and does not rely on `system-ui` or `-apple-system`, which can resolve to these fonts.

The app serves Kannada as well as English, so the chosen type must cover Kannada script or be paired with a face that does (currently Noto Sans Kannada).

## 4. Design tokens only

Define all colors, typography, spacing and radii as CSS custom properties in one tokens file, on `:root`.

- Colors: `--color-*`
- Typography: `--font-*`, `--text-*`, `--leading-*`, `--weight-*`
- Spacing: `--space-*`
- Radii: `--radius-*`

Components use `var(--…)` only. No raw hex, `rgb()`, `hsl()` or `oklch()` values, no literal font names or sizes, and no literal spacing or radius values outside the tokens file. `0`, `100%`, `auto` and `inherit` are fine. If a value is missing, add a token first.

## 5. Design workflow

- Use the `impeccable` skill (`.claude/skills/impeccable/`) for design, critique, audit and polish.
- Look at `design-refs/` before proposing a visual direction. The subfolders are `editorial/`, `tactile-dark/` and `clean-utilitarian/`. `design-brief.md` says which direction applies. Do not blend directions unless the brief says so.
- These rules take priority over anything the skill or a reference suggests.
- Check the rendered result at phone and desktop widths before calling work done.
