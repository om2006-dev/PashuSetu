# 🐄 Karnataka Biosecurity Network

### Protecting Livestock. Empowering Farmers. Securing Karnataka's Food Future.

## 🚨 The Problem

Every year, livestock diseases like **FMD, PPR, HS, Avian Influenza, and ASF** rip through rural Karnataka, wiping out farmer incomes and threatening food security — often because early warning signs go unreported until it's too late. Farmers lack a fast way to flag outbreaks, veterinarians struggle to prioritize cases across sprawling districts, and state officials are left reacting to crises instead of preventing them. Disconnected, paper-based reporting means disease spreads faster than the response.

**Karnataka Biosecurity Network** closes that gap — a real-time, role-based platform that connects **farmers, veterinarians, district heads, and state heads** into a single command chain for disease detection and response.

## ✨ What Makes This Different

- 🌾 **Farmer-First Design** — A bilingual (English + Kannada) dashboard so language is never a barrier to reporting an emergency.
- 🤖 **AI-Powered Triage** — Gemini API integration delivers instant, AI-generated interim guidance the moment a farmer reports a case, with a smart rule-based fallback when offline from AI.
- 🩺 **Streamlined Vet Workflows** — Vets see live, district-filtered case queues, schedule visits, and resolve cases without ever touching a phone tree.
- 🗺️ **Risk Zone Intelligence** — District and state heads get color-coded Red/Yellow/Green outbreak maps (Leaflet) and vaccination coverage visualizations (Chart.js) for data-driven decisions.
- 📊 **State-Wide Command View** — Cross-district performance comparisons and AI-generated insights turn scattered reports into a coherent state biosecurity strategy.
- 🇮🇳 **Built on Real Karnataka Data** — Seeded with authentic data from all 15 districts, real talukas and villages, and actual vaccination/outbreak statistics — not dummy placeholders.

## 💥 Impact

By compressing the time between "a cow gets sick" and "a vet is on the way," this platform can help contain outbreaks before they become epidemics — protecting rural livelihoods, animal welfare, and Karnataka's agricultural economy at scale.

## 🛠️ Tech Stack

`Flask` · `SQLAlchemy` · `Flask-Login` · `Bootstrap 5` · `Chart.js` · `Leaflet Maps` · `Google Gemini API` · `SQLite` (local default) · optional Supabase PostgreSQL

## 🚀 Installation

```bash
# 1. Clone and enter the project
cd biosecurity_karnataka

# 2. Install dependencies
pip install -r requirements.txt

# 3. (Required) Create a private session key in .env (run once)
python -c "import secrets; open('.env','a').write('\nSECRET_KEY=' + secrets.token_hex(32) + '\n')"

# 4. (Optional) Enable AI-powered suggestions
export GEMMA_API_KEY="your_gemma_api_key_here"

# 5. Launch — database auto-creates and seeds with Karnataka data
python app.py
```

Then visit **`http://localhost:5000`** 🎉

On a hosted deployment (such as Vercel), set `SECRET_KEY` in the host's environment variables. The app will not start without it.

### Optional Supabase PostgreSQL database

The app keeps SQLite as its local default. To use Supabase PostgreSQL, add `DATABASE_URL` to `.env` locally and to the deployment environment. For Vercel, copy the **Transaction pooler** connection string from Supabase's **Connect** panel and include `sslmode=require`. Do not commit the populated connection string; `.env.example` contains only a placeholder. The Flask app continues using the existing SQLAlchemy models and routes. On first startup, it creates missing tables and seeds only when the districts table is empty; it does not copy existing SQLite records.

### Sarvam phone-call integration

The Sarvam call tools can use `POST /api/voice-agent/context` to look up a caller and relevant knowledge-base facts, and `POST /api/voice-agent/incident` to save a structured incident during a call. Configure `VOICE_AGENT_SECRET` in the deployment and send it as a Bearer token from those tools.

For completed inbound calls, configure a **saved, signed webhook** in Sarvam with callback URL `https://<your-deployment-host>/api/voice-agent/webhook`, then select that webhook for the inbound line. Store the signing secret Sarvam displays once as `SARVAM_WEBHOOK_SECRET`. The endpoint verifies Sarvam's timestamped HMAC signature, extracts the caller's transcript, uses collected agent variables when available (or `GEMINI_API_KEY` / `GEMMA_API_KEY` to extract incident fields), runs the existing Agentic RAG pipeline, and saves the incident and vet alert. Repeated delivery of the same interaction is deduplicated. Calls without a clear livestock type and symptoms are acknowledged without creating a guessed incident.

Public sign-up is limited to farmers and veterinarians. District and state head accounts are not self-service.

Admin accounts have no default password. To use them, set these in `.env` or the host's environment (at least 12 characters each), then restart:

| Variable | Accounts |
|----------|----------|
| `STATE_ADMIN_PASSWORD` | `karnataka_state` |
| `DISTRICT_ADMIN_PASSWORD` | the seeded district heads, such as `district_bengaluru_urban` |

An account whose variable is unset stays locked.

## 🔑 Try It Now — Demo Accounts

| Role | Username | Password |
|------|----------|----------|
| Farmer | `farmer_bengaluru_urban_1` | `farmer123` |
| Vet | `vet_bengaluru_urban_1` | `vet123` |

## 📖 Usage

1. **Farmers** log in, report emergencies with photo evidence, and instantly receive AI-generated interim guidance while help is on the way.
2. **Vets** review incoming cases by district, accept and schedule visits, then close the loop with resolution notes.
3. **District Heads** monitor active cases, vaccination coverage, and broadcast alerts to their network.
4. **State Heads** track cross-district risk zones and issue state-wide advisories backed by AI insights.

## 🤝 Contributing

We'd love your help extending the network's reach:

1. Fork the repo and create a feature branch
2. Follow existing code structure (`models.py`, `data.py`, `templates/`)
3. Test against the seeded demo accounts before submitting
4. Open a PR describing your change and its real-world impact

Ideas welcome: SMS alerts (Twilio/Exotel), Firebase push notifications, a Flutter companion app, PWA offline mode, and expanded multilingual support (Telugu, Tamil, Marathi).

## 📜 License

Developed for the **Animal Husbandry & Veterinary Services Department, Karnataka**.

---

*Built to give every farmer a voice — and every outbreak a faster response.*
