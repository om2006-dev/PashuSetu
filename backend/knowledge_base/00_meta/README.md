# Livestock Knowledge Base (India, December 2026)
Folders: 01_animals, 02_diseases, 03_management, 04_regulatory, 05_breeds, 06_costs, 07_services_schemes, 00_meta.
- Every markdown file starts with YAML front-matter: animal_type, doc_type, topic, source, date, region.
- animal_type values: cattle, goat, pig, poultry, all (or pipe-joined combinations). Use normalize_animal.py to map user text to a label, then filter retrieval on it.
- The app indexes the markdown files (not chunks.jsonl) and skips 00_meta.
- chunks.jsonl holds one record per section (## heading) with the same metadata. manifest.csv lists every file.
- Retrieval tips: filter by animal_type first, prefer date 2026 over 2025, and rank doc_type regulation and animal_guide above cost_reference for medical questions.
- All doses and drug names are informational; the LLM should defer to a licensed veterinarian.
