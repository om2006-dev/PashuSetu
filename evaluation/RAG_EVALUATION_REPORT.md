# PashuSetu RAG retrieval evaluation

Run with `python evaluation/run_rag_eval.py` from the project root. It is read-only: it loads the saved ChromaDB index and does not rebuild it. Per-query results are in `evaluation/results/per_query.csv` and `summary.json`. The gold set is in `evaluation/gold_set.py`.

## What was tested

The knowledge base has 35 content documents (plus 2 notes files), 92 indexed chunks, embedded with all-MiniLM-L6-v2 in ChromaDB. The test measures **retrieval**: did the right document come back among the top 4 results (`top_k = 4`, the same as the app)? It does not measure the wording of the final LLM answer.

Gold set: 53 questions, each checked against the knowledge base files.

| Subset | Size | What a pass means |
|---|---|---|
| Symptom | 30 | A farmer-style description (cattle 17, goat 6, pig 4, poultry 3). Pass = a correct disease or management document is in the results. |
| Fact | 15 | A question with one exact answer, such as a dose, distance or age. Pass = the right document is retrieved **and** the exact answer text is in what the model would be given. Every answer string was confirmed to exist in the knowledge base file. |
| Off-topic | 8 | Horse, camel, fish, a dog, bees, bitcoin and similar. Used to test whether confidence scores can tell "not in the knowledge base" from a real hit. |

Four systems were run on the same questions:

- **A**: plain vector search, no animal filter.
- **B**: A plus the animal filter (what the app does with `animal_type`).
- **C**: the retriever the app uses today (3 expanded queries, animal filter, keyword boosts, whole-section text).
- **D**: B plus whole-section text. This is a candidate change and is **not** in the app.

## Results

| System | Symptom Hit@1 | Hit@3 | Hit@4 | MRR | Wrong-animal results leaking in | Fact: right document in top 4 | Fact: exact answer found |
|---|---|---|---|---|---|---|---|
| A. Plain search | 86.7% (26/30) | 93.3% | 100% (30/30) | 0.911 | 13 of 30 symptom queries, 5 of 15 fact queries | 80.0% (12/15) | 80.0% (12/15) |
| B. + animal filter | 86.7% (26/30) | 96.7% | 100% (30/30) | 0.914 | 1 of 30, 0 of 15 | 80.0% (12/15) | 80.0% (12/15) |
| **C. App's current retriever** | **66.7% (20/30)** | **90.0%** | **93.3% (28/30)** | **0.781** | **0 of 30, 0 of 15** | **73.3% (11/15)** | **73.3% (11/15)** |
| D. Filter + section text (proposed) | 86.7% (26/30) | 96.7% | 100% (30/30) | 0.914 | 1 of 30, 0 of 15 | 80.0% (12/15) | 80.0% (12/15) |

95% confidence intervals (Wilson), which are wide because the sets are small:

- System C: Hit@1 48.8–80.8%, Hit@4 78.7–98.2%, fact found 48.0–89.1%.
- System B or D: Hit@1 70.3–94.7%, Hit@4 88.6–100%.

Hit@1 by animal, systems B / C: cattle 16/17 vs 11/17, goat 5/6 vs 3/6, pig 3/4 vs 4/4, poultry 2/3 vs 2/3. Per-animal counts are tiny, so treat them as indicative only.

Average time per query: A 23 ms, B 20 ms, C 115 ms, D 51 ms, on this laptop, with the model already loaded.

### Findings

1. **The animal filter is the biggest gain.** Without it, 43% of symptom questions (13 of 30) got a document meant for another animal, such as an ASF pig document for a cattle query. With it, one case remains. This is the strongest result to show evaluators.
2. **The app's current retriever is worse than the simpler filtered search.** Hit@1 drops from 86.7% to 66.7%. The extra expanded queries ("disease outbreak SOP isolation protocol Karnataka", "biosecurity guidelines vaccination schedule") and the keyword boosts bring in general documents (cattle_buffalo.md, karnataka_biosecurity.md, reproductive_disorders.md) ahead of the specific disease. Two goat cases (enterotoxaemia, bloat) were missed entirely in the top 4 by C but found by B.
3. **Where every system fails.**
   - FMD "report within 6 hours": the answer is in fmd.md, but retrieval returns the Karnataka biosecurity or general documents. The biosecurity file does mention the 6-hour rule, so the system gives a defensible answer from another document. My strict string match counts it as a miss.
   - ASF questions: system C never reaches the ASF document for either of the two. Systems B and D reach it for the burial-depth question (3rd place) but not for the culling-radius question.
   - The Newcastle disease quarantine period: the answer text is not retrieved.
4. **Confidence can partly reject off-topic questions.** For systems A, B and D, the average top confidence is 0.589 on real questions and 0.349 off-topic. A cut-off near 0.40 separated them with 98.1% accuracy (61 questions). For C the scores are inflated by the boosts (0.892 vs 0.654), and its best cut-off gives 96.2%. The app currently has no such cut-off, so off-topic questions still return a "best match".

## Limits you should state

- **The gold set is small** (53 questions) and I wrote it, with the knowledge base files open. That makes it easier than real farmer messages. The intervals above show the uncertainty.
- **The gold set is not held out.** System D was designed after seeing C's results, so its score is an upper bound until it is tested on new questions. The cut-off in finding 4 was chosen on the same data it is scored on.
- **Document-level relevance only.** A hit means the right document appeared, not that the right paragraph did. The exact-answer check is a strict text match.
- **English only.** The embedding model is English. Hindi and Kannada queries were not tested here.
- **No end-to-end test.** The AI-written advice, the vision step and the reasoning agent were not scored. That needs an LLM key and human review of the answers.
- Some gold documents are one of several valid answers. The gold lists allow alternatives where I could see them, but a few misses (for example S16, S17, F13) are arguably correct answers from a different, valid document.

## Suggested next step

Replace the app's retriever with system D. It keeps the animal filter and section text and drops the expanded queries and the keyword boost. Then re-test on a fresh set of questions, ideally written by someone who has not seen this report. This has not been applied to the app.
