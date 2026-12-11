# Design brief: Daylight Field & Clinical

**Status: draft, awaiting owner approval.** Per `CLAUDE.md`, it does not count until approved.

Inputs: the six screenshots in `design-refs/clean-utilitarian/`, the three in `design-refs/editorial/`, and `api-contract.md`. `design-refs/tactile-dark/` is **not** used.

Where this brief and `api-contract.md` disagree, the contract wins. Every screen below is limited to data the backend really provides; section 7 lists what was asked for but does not exist yet.

## 1. Direction

One calm, daylight system shared by three very different users:

| Portal | User and scene | Density | Primary device |
|---|---|---|---|
| Farmer | In the shed or field, one hand free, bright sun, patchy network, may read Kannada first | Low | Phone, 360–430 px |
| Veterinarian | Working through a queue of reports between visits | Medium | Laptop or tablet, also phone |
| District and State Admin | Office, monitoring and acting across many districts | High | Desktop, 1280 px+ |

**Mood:** a well-run government veterinary clinic on a clear morning. Stone-white surfaces, deep leaf green for action, colour reserved for health status. Trustworthy, quiet, legible in sunlight. Never playful about animal disease.

**Direction rule:** `clean-utilitarian` is the base for every screen. `editorial` is used **only** for photo and map overlays (glass panels, map pins). Do not blend in anything else.

### 1.1 What we take from the references

| Reference | Take | Leave |
|---|---|---|
| Web dashboard (Farmering) | Left sidebar with light-green active row; white cards on off-white; KPI cards with a small "from last month" line; table with status text and icon; one green primary button per area | Rainbow gauge, yield and revenue metrics, weather widget, greeting copy, emoji |
| Mobile home (My Fields) | Photo-led list cards with small pill facts; horizontal category row; bottom navigation | 3D weather icons, emoji category bubbles, black floating centre button |
| Field detail (Grape Field) | White info card overlapping the top of a photo; three-up metric tiles; timed checklist rows with a big checkbox | Pastel tile backgrounds per metric, made-up percentages |
| Photo scan (Apple Field) | Camera view with a framing guide, back button, result card, full-width action at the bottom | The "AI" sparkle styling |
| PreciseAG screens | Nothing visual | **Blue gradient bars and blue/orange gradient icons (banned)**, orange gradient button, social sign-in (no backend for it) |
| Editorial aerial map | Muted aerial base, white-outlined regions, frosted pins and a frosted stat panel | Dark glass everywhere, decorative crop pins |
| Editorial hero screens | Frosted chips sitting over a photograph | All-caps marketing hero, "Welcome to" copy, swipe-to-start control |

## 2. Shared tokens

All values live in **one** tokens file on `:root`. Components use `var(--…)` only.

### 2.1 Colour

Contrast figures are against the surface named, checked by calculation (WCAG 2.x).

```css
:root {
  /* Surfaces */
  --color-canvas:        #F7F8F5;  /* warm stone page */
  --color-surface:       #FFFFFF;  /* cards, panels, tables */
  --color-surface-sunk:  #EEF0EC;  /* table header, filter track, skeletons */
  --color-border:        #DDE1DA;  /* card and divider lines (decorative) */
  --color-border-strong: #7C857F;  /* inputs, checkboxes: 3.8:1 on white */

  /* Text */
  --color-ink:           #1C2420;  /* 14.9:1 on canvas */
  --color-ink-2:         #4A5550;  /* secondary, 7.3:1 on canvas */
  --color-ink-3:         #6B756F;  /* meta and placeholders, 4.8:1 on white; never under 14px */
  --color-ink-inverse:   #FFFFFF;

  /* Brand and action */
  --color-forest:        #1B4332;  /* primary button, active nav text; white on it 11.1:1 */
  --color-leaf:          #2D6A4F;  /* hover, links, focus fill; white on it 6.4:1 */
  --color-leaf-tint:     #E4F0E8;  /* active nav row, selected chip */
  --color-focus:         #B45309;  /* focus ring, 5.0:1 on white, distinct from all greens */

  /* Status (section 2.5) */
  --color-healthy:       #2F7D45;  --color-healthy-bg:  #E4F2E7;  --color-healthy-ink:  #1E5631;
  --color-monitor:       #B07A00;  --color-monitor-bg:  #FBF0D2;  --color-monitor-ink:  #6E4A00;
  --color-urgent:        #C2410C;  --color-urgent-bg:   #FCE3D8;  --color-urgent-ink:   #9A2D10;
  --color-outbreak:      #A61B1B;  --color-outbreak-bg: #A61B1B;  --color-outbreak-ink: #FFFFFF;

  /* Overlay glass: map and photo overlays ONLY */
  --color-glass:         rgb(255 255 255 / 0.72);
  --color-glass-border:  rgb(255 255 255 / 0.55);
  --color-glass-solid:   #F3F5F1;  /* fallback when blur is unsupported or transparency is reduced */
  --color-scrim:         rgb(28 36 32 / 0.45);  /* behind text on photos */
}
```

Rules:
- Green means **action or healthy**, never decoration. One `--color-forest` filled button per view region.
- No gradients of any kind on UI chrome. Blue and purple appear nowhere.
- Status is never colour alone: every badge has an icon and a word.

### 2.2 Typography

Humanist sans for everything readable, monospace for identifiers and measurements. Kannada falls back to Noto Sans Kannada, which the app already loads.

```css
:root {
  --font-sans: "Fira Sans", "Noto Sans Kannada", "Noto Sans", sans-serif;
  --font-mono: "Fira Mono", "Noto Sans Kannada", monospace;

  --text-xs:   0.8125rem;  /* 13px: table meta only, admin portal */
  --text-sm:   0.875rem;   /* 14px */
  --text-base: 1rem;       /* 16px: minimum body size on phones */
  --text-md:   1.125rem;   /* 18px: farmer body */
  --text-lg:   1.375rem;   /* 22px: card titles */
  --text-xl:   1.75rem;    /* 28px: page titles */
  --text-2xl:  2.25rem;    /* 36px: KPI figures */

  --leading-tight: 1.2;    /* headings, KPI figures */
  --leading-body:  1.5;
  --leading-kn:    1.7;    /* any Kannada text block: taller ascenders and vowel signs */

  --weight-regular: 400;
  --weight-medium:  500;
  --weight-bold:    600;
}
```

- Load from Google Fonts: Fira Sans 400, 500, 600; Fira Mono 400, 500. Keep Noto Sans Kannada 400, 600.
- When `<html lang="kn">`, switch body line-height to `--leading-kn` and avoid letter-spacing.
- Never use all caps for Kannada. Small English caps labels are allowed in the admin portal only.
- **Monospace is for:** incident numbers (`#0042`), vet registration numbers, coordinates, timestamps in tables, counts in tables, confidence values. Use `font-variant-numeric: tabular-nums` on all numeric columns and KPI figures.

### 2.3 Space, radius, elevation, motion

```css
:root {
  --space-1: 0.25rem;  --space-2: 0.5rem;  --space-3: 0.75rem;  --space-4: 1rem;
  --space-5: 1.5rem;   --space-6: 2rem;    --space-7: 3rem;     --space-8: 4rem;

  --radius-sm:   6px;    /* inputs, table cells, small chips in admin */
  --radius-md:   12px;   /* cards */
  --radius-lg:   20px;   /* farmer photo cards, bottom sheets */
  --radius-pill: 999px;  /* filter chips, status badges */

  --shadow-card:    0 1px 2px rgb(28 36 32 / 0.06);
  --shadow-raised:  0 6px 20px rgb(28 36 32 / 0.10);  /* sheets, popovers, overlap cards */

  --blur-glass: 14px;

  --tap-min:     48px;   /* all portals */
  --tap-farmer:  56px;   /* primary farmer actions */

  --duration-fast: 120ms;
  --duration-base: 200ms;
  --ease-out: cubic-bezier(0.2, 0.7, 0.2, 1);
}
```

- Motion only for state changes (selection, sheet open, row update). Respect `prefers-reduced-motion`: no transitions except opacity.
- Shadows stay faint. Cards separate from the canvas by colour and a 1 px `--color-border`, not by heavy shadow.

### 2.4 Glass, strictly for overlays

Allowed on: panels and pins over the map, info cards and chips over a photo, the camera controls in the scan flow. **Not** allowed on cards, sidebars, navigation, modals or tables.

```css
.overlay-glass {
  background: var(--color-glass);
  border: 1px solid var(--color-glass-border);
  backdrop-filter: blur(var(--blur-glass));
}
@supports not (backdrop-filter: blur(1px)) { .overlay-glass { background: var(--color-glass-solid); } }
@media (prefers-reduced-transparency: reduce) { .overlay-glass { background: var(--color-glass-solid); } }
```

Text on glass is always `--color-ink`. White text over a photo needs `--color-scrim` behind it.

### 2.5 Status badges

Four health states, shared by every portal. They are a **view** of backend values; the backend has no field called "Healthy" or "Outbreak".

| Badge | Icon | Incident (`severity`, while not resolved) | Area (`District.risk_level`) | Farm |
|---|---|---|---|---|
| **Healthy** | check-circle | — | `green` | no unresolved incidents |
| **Monitor** | eye | `low`, `medium` | `yellow` | worst unresolved incident is low or medium |
| **Urgent** | alert-triangle | `high`, `critical` | — | worst unresolved incident is high or critical |
| **Outbreak** | radiation-style hazard or siren | — | `red` | — |

- **Outbreak is area-level only.** Never put it on a single animal or incident.
- Resolved incidents show their outcome instead: **Verified** (`vet_verified: true`) or **Rejected** (`false`), in neutral style.
- Workflow `status` (`pending`, `assigned`, `in_progress`, `resolved`) is a separate neutral chip (`--color-surface-sunk`, `--color-ink-2`). Never colour it like health.
- District risk only rises at runtime, so an admin may see Outbreak long after cases are resolved. Show "Risk last changed" only if the backend adds that date; until then, show the active-case count beside the badge.
- Pill shape, icon 16 px, text `--text-sm` `--weight-medium`. Height 28 px in admin tables, 32 px elsewhere.

### 2.6 Shared components

| Component | Notes |
|---|---|
| Button | Primary: forest fill, white text. Secondary: white with `--color-border-strong`. Danger: urgent-ink text on white for Reject. Min height `--tap-min`. One primary per region. |
| Filter chips | Horizontal, scrollable, `--radius-pill`, 48 px tall on touch. Selected: `--color-leaf-tint` + forest text + check icon. |
| Card | White, `--radius-md`, 1 px border, `--space-4` padding (farmer `--space-5`). |
| KPI card | Label (`--text-sm`, ink-2), figure (`--text-2xl`, mono tabular), one supporting line. No sparkline unless the series is real. |
| Data table | Sticky header on `--color-surface-sunk`, sortable headers with a visible arrow and `aria-sort`, zebra off, row hover `--color-canvas`, numbers right-aligned. |
| Toast and flash | Map Flask flash categories: `success` → Healthy colours, `danger` → Urgent, `warning` → Monitor, `info` → neutral. |
| Empty, loading, error | Every data view has all three (`CLAUDE.md`). Loading uses skeleton blocks in `--color-surface-sunk`, not spinners, except the AI busy state. |
| AI block | Neutral card, label "AI suggestion, not a diagnosis", always shows `farmer_response.disclaimer`. Confidence shown only as text with the caveat, never as a gauge. |

## 3. Farmer portal (mobile-first, low density)

Built at 375 px first. Single column, `--space-4` side gutters, content max 560 px on larger screens. Bottom navigation with four items: **Home, Report, Cases, Messages**. Language switch stays visible in the header.

### 3.1 Home

1. Header: farm name, village and taluka, language toggle, notification bell.
2. **Farm status card** (photo-led, like the field cards): farm photo or `public/images/farm-ploughing.jpg` as a placeholder the owner approves, overlapping white card with farm name, farm-level badge (2.5), pill facts: `livestock_type`, `animal_count` (mono), "Biosecure" or "Not yet biosecure" from `is_biosecure`.
3. **Report a sick animal**: full-width primary button, 56 px, camera icon. The most prominent action on the screen.
4. **Category filter row**: All, Poultry, Pig, Cattle, Goat. Filters the incident list below by `animal_type` (client-side; no server filter exists).
5. **My cases**: one card per incident, newest first: title, animal type icon, health or outcome badge, workflow chip, `#id` in mono, relative date. Tap opens the case.
6. **Today**: read-only reminders derived from real data (section 7.2). No checkboxes until the backend can save them.
7. **Biosecurity tips**: the existing `tips` list, Kannada or English per language, one at a time in a swipeable row.

### 3.2 Photo-scan report flow

Four steps, one per screen, progress shown as "Step 2 of 4".

1. **Capture.** Full-bleed camera or file picker; glass framing guide and back button (editorial overlay). Optional, with a clear "Skip photo" link.
2. **Analysing.** Calls `POST /api/analyze-image`. Show the photo with a scrim and plain text: "Checking the photo. This can take up to a minute." Cancelable. On error or `success: false`, go to step 3 with an empty form and a Monitor-coloured note.
3. **Review.** Form pre-filled from `analysis` (never from raw `gemma_output`): title, animal type (4 large radio tiles), affected count (stepper, mono), severity (4 large radio tiles with badge colours), symptoms, description. Each pre-filled field shows a small "Suggested by AI, please check" tag until edited. Voice input is not offered (no UI wired to `voice/stt` and it needs keys).
4. **Submit.** Posts to `/farmer/report-emergency`. The request runs the AI pipeline and can take minutes: disable the button after one tap, show progress text, never allow a second submit. On success the user lands on the case page.

Because the backend may return canned analysis that looks like success (contract section 6), the review step always tells the farmer to check every field.

### 3.3 Case detail

Top: photo(s) with an overlapping white card (title, badge, `#id`, date). Then, in order: **What to do now** (`farmer_response.recommended`, max 4, numbered, `--text-md`), disclaimer, **Vet review** (outcome, vet notes, verified date from `vet_correction.verified_at`), and the timeline (3.4). Falls back to `ai_solution` text when `rag_result` is null.

### 3.4 Case timeline (shared with vet portal)

Built only from real fields: Reported (`created_at`) → Vet assigned (when `vet_id` set; no timestamp) → Visit scheduled (`VetSchedule.scheduled_date`, vet portal only) → Verified or Rejected (`vet_correction.verified_at`) → Resolved (`resolved_at`). Steps without a timestamp show no time rather than a guessed one.

### 3.5 Farmer rules

- Every tappable target at least 48 × 48 px; primary actions 56 px; 8 px minimum between targets.
- Body text 18 px; nothing below 16 px.
- Icons always paired with words.
- Must work one-handed: primary actions in the bottom half of the screen.
- Sunlight: rely on the ink-on-white contrast above; no thin weights below 400.

## 4. Veterinarian portal (clinical triage, medium density)

Layout ≥ 1024 px: **split master–detail**. Left queue 380 px, detail fills the rest. Under 1024 px the queue is full screen and the detail opens as its own page with a back button.

Top bar: name, district, verification state of the vet (`is_verified`), notifications.

### 4.1 Triage queue (master)

Source: `GET /api/vet/incidents` (district, unpaginated).

- **Default sort:** unresolved first; then severity `critical` → `high` → `medium` → `low`; then oldest first (waiting longest).
- Tabs with counts: **Needs review** (`vet_verified` null and not resolved), **Mine** (assigned to me), **Resolved**.
- Filter chips: animal type, severity.
- Row (72 px): severity badge, title (1 line), animal type, `#id` mono, age ("3 h"), photo thumbnail if `images` is not empty. Selected row: leaf-tint background and a 3 px forest bar on the left.
- Keyboard: ↑/↓ move, Enter opens. The list keeps its scroll position when the detail changes.

**Opening the full case page (`/incident/<id>`) assigns it to that vet** (contract 3.2). The detail pane must be built from the JSON list, which does not assign. Assigning is an explicit "Take this case" button (`POST /vet/assign/<id>`).

### 4.2 Case detail

Sticky header: title, severity badge, workflow chip, `#id`, reported age, "Take this case" or "Assigned to you".

Sections, in order:
1. **Photos**: thumbnails; click to enlarge. Images come from `/uploads/<name>`.
2. **AI summary**: `vet_summary` fields (possible concern, precautions, isolation, vet advisory), rendered as **plain text**, not markdown, until the XSS issue (contract section 7) is fixed. Collapsible **Sources** listing `retrieved_context` titles and confidence.
3. **Timeline**: 3.4, plus scheduled visits.
4. **Decision form** (4.3).

Data the JSON list lacks (description, village, taluka, farmer) is shown only where the backend provides it; see 7.1.

### 4.3 Fast decision entry

One form, keyboard-first, maps exactly to `POST /api/vet/verify`:

| Control | Field | Notes |
|---|---|---|
| AI was: Correct / Partly correct / Incorrect | `ai_assessment_rating` | Segmented control, defaults to Correct |
| Title | `edited_fields.title` | Pre-filled |
| Severity | `edited_fields.severity` | 4 radio tiles; changing to high or critical shows "This will alert the district" |
| Symptoms | `edited_fields.symptoms` | |
| Diagnosis | `edited_fields.diagnosis` | Sent to the farmer |
| Treatment and advice | `edited_fields.recommended_action` | Stored in the audit record only; say so under the field |
| Notes | `vet_notes` | |
| **Verify** (primary) / **Reject** (danger) | `action` | Both close the case. Confirm before submit, naming the consequence. |

- Send JSON only (a form post with `edited_fields` fails).
- On `district_alert_triggered: true`, show a toast: "District head alerted." Do not show "Farmer notified" from the hard-coded flag; say "Sent to the farmer's notifications."
- **Schedule visit** sits beside the form: date-time input (`YYYY-MM-DDTHH:MM`) and notes, posting to `/vet/schedule`.
- **Vitals** (temperature, heart rate, etc.) are **not** in the form: the backend has no field for them (7.1).

### 4.4 Also in the vet portal

- **Farms in my district**: table of `farmers` with biosecurity toggle (`/vet/verify-biosecurity`). It is a toggle, so the button label states the result: "Mark as biosecure" or "Mark as not biosecure".
- **Message a farmer**: simple compose sheet (`/vet/send-message`, user id).
- **Messages**: the 10 latest, read-only.

## 5. District and State admin portal (command centre, high density)

Desktop first, 1280–1920 px. Left sidebar 248 px (collapses to 72 px icons), content max 1600 px. Tablets get the same layout with the sidebar collapsed. Phones get a read-only summary (KPIs and district list); no map editing or alert composing below 768 px.

### 5.1 Navigation and drill-down

Sidebar: **Overview, Map, Districts, Cases, Vets (district only), Alerts, Insights (state only)**. Active row: leaf-tint background, forest text and icon, like the dashboard reference.

Breadcrumb at the top of every view: **Karnataka › District › Taluka**. The brief's "Block" level is **Taluka** in this product, the term Karnataka and the backend use.

| Level | Who | Data |
|---|---|---|
| State | state head | page `district_data`, `/api/state/dashboard`, `/state/ai-insights` |
| District | district head (own); state head (read-only, see 7.1) | page variables, `/api/district/dashboard` |
| Taluka | both | incidents grouped by the `taluka` text field. List and table only: talukas have no boundaries or coordinates, so they do not appear on the map. |

### 5.2 KPI row

Four to six cards in one row, figures in mono tabular.

- State: total farms, active cases, verified vets, vaccinations recorded, and one **Risk zones** card with red / yellow / green district counts as three badges.
- District: total farms, active cases, resolved cases, verified vets, vaccination coverage (%).
- No "vs last month" line: the backend has no history. No trend sparklines (the only series is random, contract section 6).

### 5.3 Outbreak map

- Base: muted, desaturated light map (grey roads and labels, pale water). The aerial-photo look from the editorial reference is **only** used if a licensed satellite layer is chosen; default is the muted vector base.
- Markers: **one per district at the district centre**, never per farm or incident (the backend only has district centres). Circle sized by active cases, filled with the risk colour, white 2 px ring, numeric label in mono. Red markers also carry the Outbreak icon so colour is not the only cue.
- Clicking a marker opens a glass panel (2.4) with district name (English and Kannada), badge, active and total cases, vaccination coverage, and "Open district".
- Legend fixed bottom-left on glass. Map is never the only view: the same data is always in the table below it.

### 5.4 Sortable tables

| Table | Columns | Default sort |
|---|---|---|
| Districts (state) | Name (+ Kannada), Risk, Active, Total cases, Farms, Biosecure / not, Vaccination % | Risk (red first), then Active desc |
| Cases (district) | `#id`, Title, Taluka, Village, Animal, Severity, Status, Vet verified, Reported | Unresolved first, severity, oldest |
| Talukas (district) | Taluka, Active, Total, Highest severity | Active desc |
| Unverified vets | Name, Registration no. (mono), Taluka, Action "Verify" | Name |

Rows are 44 px (32 px compact toggle). Sorting and filtering are client-side over the full list (no pagination exists); add a text filter above tables with more than 20 rows.

### 5.5 Alerts and insights

- **Alert composer**: title, message, audience, type (general, alert, emergency), with a preview of how the message appears. **Do not offer "All" as an audience** until the backend bug is fixed (contract 3.4): it reaches nobody. State alerts: the district picker is shown but labelled "Recorded only, does not limit who receives it."
- **Sent alerts**: the 10 latest, read-only.
- **Insights** (state): cards from `/state/ai-insights`, labelled "Rule-based summary" (they are not model output).
- `disease_trends` is a count per **animal type**, so label it "Verified cases by animal type", never "by disease".

## 6. Accessibility and language

- WCAG 2.2 AA minimum; colour pairs in 2.1 already meet it.
- Visible focus ring everywhere: 2 px `--color-focus` with 2 px offset.
- Every badge, marker and chart encodes meaning with icon or text as well as colour.
- All user-facing strings exist in English and Kannada; layouts must survive Kannada strings about 30% longer than English.
- Dates: `DD MMM YYYY`, times 24-hour, labelled IST (the backend sends IST without a zone marker).
- Touch targets 48 px across all portals, 56 px for primary farmer actions.

## 7. Gaps between this brief and the backend

These were requested but have **no data behind them today**. Do not mock them in the UI.

### 7.1 Not available

| Requested | Reality | Design response |
|---|---|---|
| Animal ear-tag IDs | No animal entity; incidents store only `affected_count` | Monospace is used for case numbers, registration numbers and coordinates. Ear-tag fields need a backend `Animal` model first. |
| Livestock health cards per animal | Only farm-level `livestock_type`, `animal_count`, `is_biosecure` | Health cards are per farm and per case (3.1). |
| Animal medical timeline | No animal history | Per-case timeline (3.4); per-farm history is the list of its cases and vaccinations. |
| Vital entry (temperature, pulse, etc.) | No fields | Left out of the vet form. Needs backend fields. |
| Treatment record | Only `recommended_action` in the audit JSON and `vet_notes` | Mapped as in 4.3, with honest helper text. |
| Daily task checklist that saves | No task model | Read-only "Today" list (7.2). |
| Block-level map | Talukas are free text with no coordinates | Taluka is table-only (5.1). |
| Farm-level map markers | Farm lat/lng exists but no JSON exposes it | District-centre markers only. |
| Month-on-month KPIs and trends | No history; the trend endpoint is random | Not shown. |
| State head opening a district view | Page routes only allow district heads; JSON allows anyone | State drill-down uses `/api/district/dashboard?district_id=`. Showing unverified vets or the vaccination split there needs backend work. |
| Vet case detail with location and description | `/api/vet/incidents` omits them | Shown only on the full case page, which assigns the case. Adding these fields to the JSON is the clean fix. |
| Notifications UI | JSON exists but leaks other users' notifications | Show only items where `recipient_id` equals the user, until the backend is fixed. |

### 7.2 The "Today" list for farmers (derived, read-only)

- Vaccinations with `next_due_date` today or overdue: "FMD vaccine due" with the date.
- For each unresolved case: its first two `farmer_response.recommended` steps.
- A scheduled vet visit for the farmer's case, **if** the backend exposes it (it does not yet).

No checkboxes until there is somewhere to save them.

## 8. Open decisions for the owner

1. **Where the UI is built.** Restyling the Flask templates in `../templates/` works with the backend as it is. A separate app in `frontend/` needs a JSON login, current-user endpoint, CORS or a proxy, and several new endpoints (contract section 0). This brief works for either; the recommendation is the templates first.
2. **Map base**: muted vector (recommended, free tiles available) or licensed aerial imagery.
3. **Photos**: `public/images/` holds three web photos whose usage rights are unconfirmed. Use owner-supplied or licensed farm photos before launch, and move served images under `../static/`.
4. **Fonts**: Fira Sans and Fira Mono are proposed. Confirm, or name a replacement that is not Inter or Roboto and pairs with Noto Sans Kannada.
