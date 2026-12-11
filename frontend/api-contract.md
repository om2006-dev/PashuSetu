# API contract: Karnataka BioSecurity Network

**Status: draft, awaiting owner approval.** Per `CLAUDE.md`, it does not count until approved.

Source: `app.py`, `models.py`, `data.py` and `backend/` at commit `073a61b`, plus the uncommitted signup, `SECRET_KEY` and admin password fixes. Status codes and JSON shapes marked in this file were observed by calling the routes on a throwaway copy of the app, with all AI keys removed, outbound HTTP disabled and the vector search stubbed. Behaviour that depends on a live AI provider, Vercel or a real browser comes from reading the code.

If this file and the code disagree, the code wins. Fix this file.

## 0. Read this first

1. **This is mostly a server-rendered Flask app, not a REST API.** Login, signup, all four dashboards, incident reporting, incident detail and every vet, district and state action except report verification take HTML form posts and answer with HTML or a redirect.
2. **A separate frontend app cannot be built against it today.** There is no JSON login, no "current user" endpoint, no CORS headers, and no JSON endpoint for a farmer's incidents, one incident, profiles, messages, vaccinations, schedules or the district list. Redesigning the Jinja templates in `../templates/` needs none of these.
3. **Some data is not real.** `/api/district/<id>/stats` returns random trend numbers, and the AI endpoints return canned text with `success: true` when no provider answers. See section 6.
4. **There are serious access-control problems.** See section 7.

## 1. Basics

| Item | Value |
|---|---|
| Local base URL | `http://localhost:5000` (`python app.py`, listens on `0.0.0.0`) |
| Production base URL | Not recorded in the repo. `vercel.json` exists. |
| Prefix | `/api` for the JSON blueprint only. Everything else is at the root. |
| Max request body | 16 MB |
| Required setting | `SECRET_KEY`, private, 32+ characters. The app refuses to start without it. |
| Database | SQLite. On Vercel it lives in `/tmp`, so data and uploads do not persist. |
| Timestamps | Indian Standard Time, **no timezone marker**. JSON format: `YYYY-MM-DD HH:MM:SS`. |
| API versioning | None |

### 1.1 Authentication

- **Mechanism:** Flask-Login with Flask's signed `session` cookie. **No JWT, no bearer token, no API key.**
- **Sign in:** `POST /login` (form). **Sign out:** `GET /logout`.
- **Sending it:** same-origin requests carry the cookie automatically.
- **CSRF:** no protection and no token.
- **"Remember me":** none. The cookie lasts for the browser session.
- **Not signed in:** every protected route, JSON ones included, answers `302` to `/login?next=<path>`, **not** `401`. `fetch` follows it and receives `200` HTML, so check `response.redirected` and the content type before parsing JSON.
- `next` is ignored after login. Users always land on their role's dashboard.

### 1.2 Roles

| Product name | `User.role` value | Profile | Lands on |
|---|---|---|---|
| Farmer | `farmer` | `FarmerProfile` | `/farmer/dashboard` |
| Veterinarian | `vet` | `VetProfile` | `/vet/dashboard` |
| District Admin | `district_head` | `DistrictHeadProfile` | `/district/dashboard` |
| State Admin | `state_head` | `StateHeadProfile` | `/state/dashboard` |

The code never says "admin". Use the `role` values above.

- Public signup accepts only `farmer` and `vet`. No route creates district or state heads; today they come from seed data. Their passwords come from `STATE_ADMIN_PASSWORD` and `DISTRICT_ADMIN_PASSWORD` (12+ characters), applied on each start by `python app.py` or on Vercel. Unset means locked.
- A new vet has `is_verified: false`, which a district head can set to `true`. **No route checks it**, so unverified vets have full vet access.

## 2. Types

`?` after a type means it can be `null`. Enum values are conventions: the database does not enforce them and most routes do not validate them.

```ts
type Role         = "farmer" | "vet" | "district_head" | "state_head";
type Language     = "en" | "kn";
type AnimalType   = "poultry" | "pig" | "cattle" | "goat";
type Livestock    = AnimalType | "mixed";
type Severity     = "low" | "medium" | "high" | "critical";
type Status       = "pending" | "assigned" | "in_progress" | "resolved";
type RiskLevel    = "green" | "yellow" | "red";
type MessageType  = "general" | "alert" | "emergency";
type Rating       = "correct" | "partially_correct" | "incorrect";
type Specialization = "Poultry" | "Swine" | "Cattle" | "Mixed Practice"; // capitalised
```

### 2.1 Entities

These are database models. Only `Notification` has a JSON serialiser; the rest reach the UI as template variables.

| Model | Fields |
|---|---|
| `User` | `id:int`, `username:str` (unique), `email:str` (unique), `password_hash:str` (never display), `role:Role`, `phone:str?`, `language:Language`, `is_active:bool`, `created_at:datetime` |
| `District` | `id:int`, `name:str`, `name_kn:str?`, `total_villages:int`, `total_livestock:int`, `total_poultry:int`, `total_pigs:int`, `risk_level:RiskLevel`, `latitude:float?`, `longitude:float?`, `vaccination_coverage:float` (percent), `vet_count:int`, `farmer_count:int` (the last two are never set, so always 0) |
| `FarmerProfile` | `id:int`, `user_id:int`, `farm_name:str?`, `village:str?`, `taluka:str?`, `district_id:int?`, `farm_size:float?` (acres), `livestock_type:Livestock?`, `animal_count:int`, `latitude:float?`, `longitude:float?`, `is_biosecure:bool` |
| `VetProfile` | `id:int`, `user_id:int`, `registration_number:str?` (unique), `qualification:str?`, `specialization:Specialization?`, `district_id:int?`, `taluka:str?`, `is_verified:bool` |
| `DistrictHeadProfile` | `id:int`, `user_id:int`, `district_id:int?`, `phone_office:str?`, `office_address:str?` |
| `StateHeadProfile` | `id:int`, `user_id:int`, `state_name:str`, `phone_office:str?`, `office_address:str?` |
| `Incident` | `id:int`, `farmer_id:int` (profile id), `vet_id:int?` (profile id), `district_id:int?`, `title:str`, `description:str?`, `symptoms:str?`, `animal_type:AnimalType?`, `affected_count:int`, `severity:Severity`, `images:str?` (JSON array of filenames), `status:Status`, `ai_solution:str?`, `vet_notes:str?`, `created_at:datetime`, `resolved_at:datetime?`, `village:str?`, `taluka:str?`, `rag_result:str?` (JSON `RagResult`), `vet_verified:bool?` (`null` not reviewed, `true` verified, `false` rejected), `vet_correction:str?` (JSON `VetCorrection`) |
| `VetSchedule` | `id:int`, `vet_id:int`, `incident_id:int?`, `scheduled_date:datetime`, `status:"scheduled"\|"completed"\|"cancelled"` (no route changes it), `notes:str?`, `created_at:datetime` |
| `Message` | `id:int`, `sender_id:int` (user id), `recipient_id:int?` (user id), `recipient_role:Role?`, `district_id:int?`, `title:str?`, `content:str`, `created_at:datetime`, `is_read:bool`, `message_type:MessageType` |
| `Notification` | `id:int`, `recipient_id:int?`, `recipient_role:Role?`, `title:str`, `message:str`, `report_id:int?` (incident id), `is_read:bool`, `created_at:str?` |
| `VaccinationRecord` | `id:int`, `farmer_id:int`, `animal_type:str` (may be `mixed`), `vaccine_name:str`, `date_given:date`, `next_due_date:date?`, `vet_id:int?`, `district_id:int?`, `notes:str?`, `status:"completed"\|"pending"\|"overdue"`. **No route creates or edits these**; only seed data. |

Incident helper methods usable in templates: `get_images_list()` returns `string[]`; `get_rag_data()` and `get_vet_correction_data()` return the parsed object or `null`.

### 2.2 Shared JSON shapes

```ts
interface IncidentDraft {
  animal_type: AnimalType;
  issue_title: string;
  symptoms: string;          // comma-joined
  description: string;
  severity: Severity;
  confidence: number;        // 0..1, see section 6
  needs_vet_visit: boolean;
}

interface RagResult {
  gemma_output: {
    animal: AnimalType;
    visible_abnormalities: string;   // a string here, not an array
    possible_concern: string;
    urgency: Severity;
    confidence: number;
    requires_vet_review: boolean;
    farmer_action: string;
  };
  incident: IncidentDraft;
  retrieved_context: { source: string; title: string; content: string; confidence: number }[]; // up to 4
  farmer_response: { observed: string; recommended: string[]; disclaimer: string };           // up to 4 steps
  vet_summary: {
    possible_concern: string;          // may contain markdown
    immediate_precautions: string;     // may contain markdown
    isolation_recommendation: string;  // may contain markdown
    vet_advisory: string;              // may contain markdown
    requires_vet_visit: boolean;
  };
  district_alert: { create_outbreak: boolean; risk_level: RiskLevel; recommendation: string };
}

interface VetCorrection {
  original_ai_response: RagResult | {};
  ai_assessment_rating: Rating;
  vet_corrected_fields: EditedFields;
  vet_notes: string | null;
  verified_at: string;               // YYYY-MM-DD HH:MM:SS
  vet_username: string;
  verification_status: "verified" | "rejected";
}

interface EditedFields {
  title?: string;               // overwrites the incident
  severity?: Severity;          // overwrites the incident
  symptoms?: string;            // overwrites the incident
  diagnosis?: string;           // only quoted in the farmer's notification
  recommended_action?: string;  // only stored in the audit record
}
```

## 3. Endpoints

Conventions: **JSON** returns JSON. **Page** returns HTML and lists the template variables. **Action** takes `application/x-www-form-urlencoded` and answers `302` with a one-time flash message.

### 3.1 Public and authentication

| Method and path | Kind | Notes |
|---|---|---|
| `GET /` | Page `index.html` | `stats: {total_farms, active_cases, resolved_cases, total_vets, districts_covered}` (all int) |
| `GET /about` | Page | No data |
| `GET /login` | Page | |
| `POST /login` | Action | `username`, `password`. Success: `302` to the role dashboard. Failure: **`200`** with the login page and a `danger` flash. |
| `GET /signup` | Page | `districts: District[]` |
| `POST /signup` | Action | Below. Success: `302 /login`. Duplicate username or email: `302 /signup` with flash. |
| `GET /logout` | Action | Signed in. `302 /`. |

Signup fields:

`role` must be `farmer` or `vet`. Anything else creates nothing and gets `302 /signup` with a `danger` flash.

| Roles | Fields |
|---|---|
| All | `username`, `email`, `password`, `role`, `phone`, `language` (default `en`) |
| Farmer | `farm_name`, `village`, `taluka`, `district_id`, `farm_size`, `livestock_type`, `animal_count`, `latitude`, `longitude` |
| Vet | `registration_number`, `qualification`, `specialization`, `district_id`, `taluka` |

Edge cases:
- Server validation is almost absent. A missing password is a `500`.
- A farmer signup with `farm_size`, `animal_count`, `latitude` or `longitude` **present but empty** is a `500`. Omitted numbers default to 0, so coordinates become `0, 0`.
- A duplicate `registration_number` is an unhandled database error.
- The signup form repeats `district_id` and `taluka` in the farmer and vet sections, and hidden fields are still submitted. The server reads the first one, so **a vet gets the farmer section's district and taluka**, not the ones they chose.

### 3.2 Farmer: incidents

| Method and path | Kind | Access |
|---|---|---|
| `GET /farmer/dashboard` | Page | farmer |
| `GET /farmer/report-emergency` | Page | farmer |
| `POST /farmer/report-emergency` | Action (multipart) | farmer |
| `GET /incident/<id>` | Page | see below |
| `GET /uploads/<filename>` | File | **public** |

Other roles on the farmer routes get `302 /` with "Access denied".

**`GET /farmer/dashboard`** variables: `profile: FarmerProfile`; `incidents: Incident[]` (own, newest first, all); `vaccinations: VaccinationRecord[]` (all); `messages: Message[]` (newest 10 where `recipient_role == "farmer"` or addressed to the user, from **any district**); `tips: {title_en, title_kn, desc_en, desc_kn}[]`.

**`GET /farmer/report-emergency`** variables: `diseases: string[]`.

**`POST /farmer/report-emergency`**

| Field | Type | Default | Notes |
|---|---|---|---|
| `title` | str | none | Required. Missing is a `500`. |
| `animal_type` | AnimalType | none | Required in practice. |
| `symptoms` | str | none | |
| `description` | str | none | |
| `affected_count` | int | 1 | Empty or non-numeric is a `500`. |
| `severity` | Severity | `medium` | |
| `images` | file, repeatable | none | Optional. `png`, `jpg`, `jpeg`, `gif`; supplied photos must show a recognized livestock animal. Others are silently dropped. |

- Success: `302 /incident/<id>`. New incidents are `status: "pending"`.
- Rejected/unchecked photo: `422 animal_not_detected` or `503 image_analysis_unavailable`. The farmer can upload a clear animal photo or remove the photo and submit without one.
- **Slow:** the AI pipeline runs inside the request, with 35 s timeouts per model attempt. Show a busy state and prevent double submission. The incident is saved before the pipeline runs, so a retry after a timeout can create a duplicate.
- Stored filenames are `incident_YYYYMMDD_HHMMSS_<sanitised original>`.
- Vets in the district get a `Message`. No `Notification` is created and the district risk level does not change.
- `ai_solution` is plain text starting with a `[Source: …]` line. If the pipeline fails, `rag_result` stays `null` and `ai_solution` holds fallback text. **Handle both.**

**`GET /incident/<id>`** variables: `incident: Incident`.
- Farmer: own incidents only.
- Vet: incidents in their district or assigned to them. **Viewing an unassigned incident assigns it to that vet** and moves `pending` to `assigned`.
- District head: own district only.
- State head: any.
- Denied is a `302` with flash. Unknown id is `404`.

### 3.3 Veterinarian

| Method and path | Kind | Body |
|---|---|---|
| `GET /vet/dashboard` | Page | |
| `GET /api/vet/incidents` (alias `GET /vet/incidents`) | JSON | query `status?` |
| `POST /api/vet/verify` (alias `POST /vet/verify`) | JSON | below |
| `POST /vet/assign/<incident_id>` | Action | none |
| `POST /vet/schedule` | Action | `incident_id`, `scheduled_date` (`YYYY-MM-DDTHH:MM`, required), `notes` |
| `POST /vet/resolve/<incident_id>` | Action | `vet_notes` |
| `POST /vet/send-message` | Action | `farmer_id` (**a user id**, not a profile id), `content` (required) |
| `POST /vet/verify-biosecurity/<farmer_profile_id>` | Action | none. **Toggles** `is_biosecure`. |

All are vet only. A wrong role gets `403 {"error": "Unauthorized"}` (the dashboard redirects instead).

**`GET /vet/dashboard`** variables: `profile: VetProfile`; `pending_incidents` (district, `pending`); `assigned_incidents` (this vet, **every status**); `schedules: VetSchedule[]` (by date); `farmers: FarmerProfile[]` (district); `messages: Message[]` (newest 10 where `recipient_role == "vet"` or addressed to the user, including messages sent to other vets).

**`GET /api/vet/incidents`** → `200`

```ts
{
  success: true,
  incidents: {
    id: number;
    title: string;
    animal_type: AnimalType | null;
    symptoms: string | null;
    severity: Severity;
    status: Status;
    vet_verified: boolean | null;
    created_at: string;
    images: string[];               // filenames; URL is /uploads/<name>
    rag_data: RagResult | null;     // null for seeded incidents
    vet_correction: VetCorrection | null;
  }[];                              // vet's district, newest first, unpaginated
}
```

An unknown `status` returns an empty list. No description, location or farmer details are included.

**`POST /api/vet/verify`** (send JSON)

```ts
// request
{
  incident_id: number;                                       // required
  action: "verify" | "reject" | "edit" | "save_changes";     // required
  ai_assessment_rating?: Rating;                             // default "correct"
  vet_notes?: string;
  edited_fields?: EditedFields;
}
// 200
{
  success: true;
  message: string;
  incident_status: "resolved";
  vet_verified: boolean;
  district_alert_triggered: boolean;  // true if severity is high/critical, even when rejected
  farmer_notified: true;              // hard-coded, not a delivery result
}
```

| Case | Response |
|---|---|
| Missing `incident_id` or `action` | `400 {"error": "Missing incident_id or action"}` |
| Unknown incident | `400 {"error": "Incident not found"}` |
| No vet profile | `400 {"error": "Vet profile not found"}` |
| Non-numeric `incident_id` | `500` HTML |
| `edited_fields` sent as a string (for example in a form post) | `500` HTML |
| Not a vet | `403 {"error": "Unauthorized. Vet role required."}` |

- **Every action resolves the incident**, including `edit` and `save_changes`.
- **Any unrecognised `action` is treated as a rejection** and returns `200`.
- No district or assignment check, and an already resolved incident can be processed again.
- Rejection notes are stored as `[REJECTED BY VET]: <notes>`.
- Side effects when verified: the farmer gets a `Notification`; `medium` and above also notify district heads and raise the district risk (`medium` to `yellow`, `high`/`critical` to `red`); two or more such verified cases in a district notify state heads.
- Notification failures are logged and swallowed, and the response still says `success`.

Action edge cases:
- `assign` has no district check and sets `assigned` even on a resolved incident. Unknown id is `404`.
- `schedule` sets the incident to `in_progress`. A missing or badly formatted date is a `500`. The incident id is not validated.
- `resolve` sets `resolved`, `resolved_at` and `vet_verified: true`, and sends the farmer a `Message`, **not** a `Notification`. No district or ownership check.
- `send-message` has no recipient check. Empty content is a `500`.
- `verify-biosecurity` for another district is `403 {"error": "Unauthorized for this district"}`.

### 3.4 District admin

| Method and path | Kind | Access |
|---|---|---|
| `GET /district/dashboard` | Page | district_head |
| `POST /district/verify-vet/<vet_profile_id>` | Action | district_head, own district (`403` otherwise, `404` unknown) |
| `POST /district/send-alert` | Action | district_head |
| `GET /api/district/dashboard?district_id=` | JSON | **any signed-in user** |
| `GET /api/district/<district_id>/stats` | JSON | **any signed-in user** |

**Page** variables: `district: District`; `total_farms`, `active_cases`, `resolved_cases`, `total_vets` (verified only); `incidents: Incident[]` (all in district); `unverified_vets: VetProfile[]`; `vax_data: [animal_type, count][]`; `messages: Message[]` (newest 10 **sent by** this user). Received messages are not shown. A user with no profile sees district 1.

**`send-alert`** fields: `title`, `content` (required), `recipient_role` (`all` default, `farmer`, `vet`), `message_type` (`alert` default, `emergency`, `general`). The district comes from the profile.

> **Bug:** choosing "all" stores `recipient_role = null` with no recipient, so **no farmer or vet ever sees it**. Alerts to one role are shown to that role in every district.

**`GET /api/district/dashboard`** → `200`. `district_id` defaults to the user's district for district heads, otherwise 1.

```ts
{
  success: true,
  data: {
    district_id: number;
    district_name: string;
    risk_level: RiskLevel;
    vaccination_coverage: number;
    total_incidents: number;
    active_outbreaks: number;   // count of medium+ incidents, INCLUDING resolved ones
    outbreak_events: {
      incident_id: number;
      district: string;
      village: string;          // "Unknown" if empty
      taluka: string;           // "Unknown" if empty
      animal_type: AnimalType | null;
      symptoms: string | null;
      severity: "medium" | "high" | "critical";
      risk_level: "yellow" | "red";
      status: Status;
      vet_verified: boolean | null;
      map_marker: { lat: number; lng: number };  // district centre, identical for every event
    }[];
  }
}
```

Unknown district: `404 {"error": "District not found"}` (no `success` key). Non-numeric `district_id`: `500`.

**`GET /api/district/<id>/stats`** → `200`, no `success` wrapper

```ts
{
  months: string[];              // 6 short month names, from 30-day steps
  incidents: number[];           // RANDOM mock values, different on every call
  vaccination_coverage: number;
  total_farms: number;
  active_cases: number;          // pending + assigned + in_progress
}
```

### 3.5 State admin

| Method and path | Kind | Access |
|---|---|---|
| `GET /state/dashboard` | Page | state_head |
| `POST /state/send-alert` | Action | state_head |
| `GET /state/ai-insights` | JSON | state_head (`403` otherwise) |
| `GET /api/state/dashboard` | JSON | **any signed-in user** |

**Page** variables: `total_farms`, `active_cases`, `total_vaccinations`, `total_vets` (verified); `red_zones`, `yellow_zones`, `green_zones`; `messages` (newest 10 sent by this user); `district_data`:

```ts
{ id: number; name: string; name_kn: string; farms: number; cases: number; active: number;
  vaccination: number; risk: RiskLevel; lat: number; lng: number; secure: number; insecure: number }[]
```

**`send-alert`** fields: `title`, `content` (required, empty is `500`), `district_id` (empty for all), `recipient_role` (`all`, `farmer`, `vet`, `district_head`), `message_type`. The "all" bug above applies. `district_id` is stored but does not limit who sees the message. District heads have no screen that shows it.

**`GET /state/ai-insights`** → `200`, a **bare array** of `{ title: string; content: string }`, possibly empty. These are fixed rule-based sentences, not model output.

**`GET /api/state/dashboard`** → `200`

```ts
{
  success: true,
  data: {
    total_districts: number;
    total_incidents: number;
    total_verified: number;
    red_zones_count: number;
    red_zone_districts: string[];
    yellow_zones_count: number;
    yellow_zone_districts: string[];
    disease_trends: Record<string, number>;  // verified incidents per ANIMAL TYPE, not per disease; may be {}
    heatmap_points: { district: string; lat: number; lng: number; risk: RiskLevel; cases: number }[];
  }
}
```

### 3.6 AI and voice (any signed-in user)

**`POST /api/analyze-image`** (alias `POST /analyze-image`), `multipart/form-data`: `image` (file, required), `language` (`en` default, `kn`; form or query).

```ts
// 200
{
  success: true;
  gemma_output: {            // raw model JSON: treat every key as optional and untrusted
    animal?: string;
    visible_abnormalities?: string[] | string;
    possible_concern?: string;
    urgency?: string;
    confidence?: number;
    requires_vet_review?: boolean;
    farmer_action?: string;
  };
  analysis: IncidentDraft;   // normalised; use this to pre-fill the form
  rag_response: RagResult;
}
```

Errors: `400 {"success": false, "error": "No image file provided" | "No selected file"}`; `500 {"success": false, "error": "<exception text>"}`. File type is not checked. Nothing is saved. If the RAG service is missing, `analysis` is `{}` and `rag_response` is `{gemma_raw}`.

**`POST /api/rag/query`** (alias `POST /rag/query`), **JSON only** (a form body is `415`): `animal_type` (default `cattle`), `symptoms` (default `Fever and skin lesions`), `severity` (default `high`). → `{ success: true, data: RagResult }`. Failure: `500 {success: false, error}`.

**`POST /api/translate`**, JSON or form: `text`. → `{ translated: string, success: boolean }`, always `200`. English to Kannada only. Empty text gives `success: false`. With no working provider it returns the input unchanged, or partly translated, with `success: true`.

**`POST /api/voice/stt`**, multipart: `audio` (required), `language` (default `kn`). → `{success: true, text}` or `{success: false, error}`. **Provider failures are `200`.** Missing file is `400`.

**`POST /api/voice/tts`**, JSON or form: `text` (required), `language` (default `kn`). → `{success: true, audio_url}` or `{success: false, error}`. Provider failures are `200`. Missing text is `400`.

No template calls `rag/query`, `translate`, `voice/stt` or `voice/tts`.

### 3.7 Messages and notifications

There are **two separate systems**:

| | `Message` | `Notification` |
|---|---|---|
| Created by | farmer reports, vet resolve and send-message, alerts, high-risk verification | `/api/vet/verify` only |
| Read through | farmer and vet dashboard pages | JSON endpoints below |
| JSON list | none | yes |
| UI today | yes | **none** |

**`POST /api/mark-messages-read`** → `{ "status": "success" }`. Marks only messages addressed directly to the user.

Each notification route also exists without the `/api` prefix.

**`GET /api/notifications?unread_only=true|false`** → `200`

```ts
{ success: true; notifications: Notification[]; unread_count: number }  // newest first, unpaginated
```

`unread_count` counts only the returned items. The list includes everything with the user's id **or role**, so it contains other users' notifications.

**`PATCH /api/notifications/<id>/read`** → `{ success: true; message: string; notification: Notification }`. Unknown id, or one addressed to another user: `404 {"success": false, "error": "Notification not found"}`. Because the list contains other users' items, some listed notifications return this `404`.

**`PATCH /api/notifications/read-all`** → `{ success: true; message: string; count: number }`. **Also marks other same-role users' notifications as read.**

### 3.8 Socket.IO (not on Vercel)

Same origin, default path. No authentication, any origin. No template connects to it today.

| Direction | Event | Payload |
|---|---|---|
| server | `connected` | `{status: "connected", sid}` |
| client | `join_user` | `{user_id}` |
| client | `join_role` | `{role}` |
| client | `join_district` | `{district_id}` (nothing is ever sent to district rooms) |
| server | `joined_room` | `{room}` |
| server | `notification` | `Notification`, to `user_<id>` and `role_<role>` rooms |
| server | `notification_broadcast` | `Notification`, **to every connected client** |

A client in both rooms receives `notification` twice. De-duplicate by `id`. Do not listen to `notification_broadcast`.

### 3.9 Static

`GET /sw.js`, `GET /favicon.ico`, `GET /static/<path>`. Uploads are also reachable at `/static/uploads/<filename>` locally.

## 4. Errors

There is **no single error shape** and no global error handler.

| Shape | Where |
|---|---|
| `{success: false, error}` | analyze-image, rag/query exceptions, voice, notification 404 |
| `{error}` | role checks, vet/verify, district lookups |
| `{success: false, translated: ""}` | translate |
| `200` with `success: false` | voice provider failures, translate |
| `302` to `/login` | not signed in |
| `302` with flash | page-level access denial, form results |
| HTML error page | `404`, `405`, `413`, `415`, `500` |

Client rule: check `redirected`, then `Content-Type`, then `response.ok`, then `success`.

Flash categories used: `success`, `danger`, `warning`, `info`.

## 5. Pagination, filtering, sorting

- **No pagination anywhere.** No `page`, `limit`, `offset` or cursor. Lists return every row.
- Only filters: `status` (vet incidents), `unread_only` (notifications), `district_id` (district dashboard).
- Lists are newest first, except schedules (by date) and districts (database order).
- Messages are capped at the newest 10, with no way to load more.

## 6. Data the UI must not present as fact

| Data | Why |
|---|---|
| `/api/district/<id>/stats` `incidents` | Random numbers. Do not chart them. |
| `analyze-image` with no vision provider available | Returns `503` with `error_code: image_analysis_unavailable`; the client should let the user retry later or enter report details manually. |
| `analyze-image` with no livestock animal identified | Returns `422` with `error_code: animal_not_detected`; ask the user to upload a clear image of an actual animal. |
| `confidence` values | Model-reported or hard-coded defaults, not a measured accuracy. |
| `RagResult` text with no model available | Template sentences naming the top document. |
| `District.vaccination_coverage`, `risk_level` | Start as seed values. Only risk changes at runtime, and it never goes back down. |
| `map_marker` | District centre, not the farm. |
| `farmer_notified: true` | Hard-coded. |

Always show `farmer_response.disclaimer` next to AI advice.

**Not available from the backend:** per-disease statistics, real time series, farm-level outbreak coordinates, vaccination entry, schedule completion, profile editing, password reset, search, export, and delete of anything.

## 7. Security problems (backend fixes needed)

A UI cannot fix these. Hiding a button is not access control.

| Severity | Problem |
|---|---|
| High | The seeded farmer and vet demo accounts still have published passwords and login buttons. Demo vets are verified and have full vet access. |
| High | Anyone can sign up as `vet` and gets full vet access without verification. |
| High | Stored XSS (from code reading): `view_incident.html` runs `marked.parse()` on text that includes farmer-entered symptoms and description, then writes it to `innerHTML`. |
| High | Every notification is broadcast to every Socket.IO client, with no login needed, and anyone can join any room. |
| High | No CSRF protection on any state-changing request. |
| High | Vets can verify, assign or resolve any incident in any district; unverified vets too. |
| Medium | Same-role users can read, and mark as read, each other's notifications. |
| Medium | District and state JSON dashboards are open to every signed-in user. |
| Medium | Uploaded photos are public to anyone who has or guesses the filename. |
| Medium | `voice/stt` falls back to `GEMINI_API_KEY` and sends it to OpenAI. |
| Medium | `500` responses from AI routes include raw exception text. |
| Check before deploy | Vercel seeds the demo accounts on every cold start, and needs `SECRET_KEY` (and the admin password variables, if admins must sign in) in its environment. |
| Check before deploy | The old admin passwords remain in git history. They stop working once the app restarts with this change. |
| Check before deploy | `python app.py` runs with `debug=True` on all network interfaces. |

On Vercel, Socket.IO is not initialised but notifications still try to emit (not tested). Expect notification delivery to stop partway after the first one is saved.

## 8. Unused or duplicate code

- `templates/nadres_dashboard.html`: no route renders it.
- `IncidentService.create_incident` and `NotificationService.notify_emergency_report_created`: never called, so do not rely on the behaviour they describe.
- Root aliases duplicate `/api` routes. Use the `/api` form.
- `/district/dashboard` and `/state/dashboard` (pages) are different from `/api/district/dashboard` and `/api/state/dashboard` (JSON).
