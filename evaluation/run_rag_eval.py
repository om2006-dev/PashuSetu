"""Retrieval accuracy evaluation for the PashuSetu RAG pipeline.

Read-only: it loads the saved ChromaDB index and never rebuilds it.
Run from the project root:  python evaluation/run_rag_eval.py
Three systems are compared on the same gold set:
  A  plain vector search, symptoms only, no animal filter
  B  A + animal filter
  C  the app's real retriever (multi-query + animal filter + rerank + section expansion)
"""
import sys, os, json, math, time, csv
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
from gold_set import SYMPTOM, FACT, OFFTOPIC, EXCLUSIVE
from backend.rag.vector_store import VectorStore
from backend.rag.reranker import RAGReranker
from backend.rag.animal_filter import normalize_animal

TOP_K = 4
vs = VectorStore("backend/vector_store/vector_db.json")
rr = RAGReranker(vs)
# Mirror app startup without writing: chunk the same documents in memory and check the saved index matches.
from backend.rag.document_loader import DocumentLoader
from backend.rag.text_chunker import TextChunker
_chunks = TextChunker().chunk_documents(DocumentLoader("backend/knowledge_base").load_documents())
vs.chunks = _chunks
vs._collection = vs._chroma_client.get_collection(name=vs.COLLECTION_NAME)
assert vs._collection.count() == len(_chunks), f"index has {vs._collection.count()} chunks but KB gives {len(_chunks)}; restart the app to rebuild"
print(f"[eval] {len(_chunks)} chunks, index matches")
_sections = {c["chunk_id"]: c["section"] for c in _chunks}

def sys_A(animal, text):  return vs.search(text, top_k=TOP_K, animal=None)
def sys_B(animal, text):  return vs.search(text, top_k=TOP_K, animal=normalize_animal(animal))
def sys_C(animal, text):  return rr.retrieve_and_rerank(animal, text, "high", top_k=TOP_K)
def sys_D(animal, text):
    res = vs.search(text, top_k=TOP_K * 2, animal=normalize_animal(animal)); out, seen = [], set()
    for r in res:
        sec = _sections.get(r["chunk_id"]) or r["content"]
        if sec not in seen: seen.add(sec); out.append({**r, "content": sec})
    return out[:TOP_K]
SYSTEMS = {"A: plain vector search": sys_A, "B: + animal filter": sys_B, "C: PashuSetu retriever": sys_C, "D: filter + section text (proposed)": sys_D}

def docs_in_order(results):
    seen, out = set(), []
    for r in results:
        if r["source"] not in seen:
            seen.add(r["source"]); out.append(r["source"])
    return out

def wilson(k, n, z=1.96):
    if n == 0: return (0, 0)
    p = k / n; d = 1 + z*z/n
    c = (p + z*z/(2*n)) / d; h = z*math.sqrt(p*(1-p)/n + z*z/(4*n*n)) / d
    return (max(0, c-h), min(1, c+h))

def pct(x): return f"{100*x:.1f}%"

def eval_system(name, fn):
    rows, lat = [], []
    for sid, animal, text, gold in SYMPTOM:
        t = time.perf_counter(); res = fn(animal, text); lat.append(time.perf_counter()-t)
        docs = docs_in_order(res)
        rank = next((i+1 for i, d in enumerate(docs) if d in gold), None)
        leak = [d for d in docs if any(d in v for a, v in EXCLUSIVE.items() if a != normalize_animal(animal))]
        rows.append(dict(set="symptom", id=sid, animal=animal, query=text, gold="|".join(gold),
                         retrieved="|".join(docs), rank=rank, leak=len(leak) > 0,
                         top_conf=res[0]["confidence"] if res else 0))
    for fid, animal, q, gdoc, fact in FACT:
        t = time.perf_counter(); res = fn(animal, q); lat.append(time.perf_counter()-t)
        docs = docs_in_order(res)
        rank = next((i+1 for i, d in enumerate(docs) if d == gdoc), None)
        ctx = " ".join(r["content"] for r in res).lower()
        leak = [d for d in docs if any(d in v for a, v in EXCLUSIVE.items() if a != normalize_animal(animal))]
        rows.append(dict(set="fact", id=fid, animal=animal, query=q, gold=gdoc, retrieved="|".join(docs),
                         rank=rank, fact_in_context=fact.lower() in ctx, leak=len(leak) > 0,
                         top_conf=res[0]["confidence"] if res else 0))
    off = []
    for oid, animal, q in OFFTOPIC:
        res = fn(animal, q)
        off.append(dict(set="offtopic", id=oid, animal=animal, query=q, top_conf=res[0]["confidence"] if res else 0))
    return rows, off, lat

def summarise(rows, subset):
    r = [x for x in rows if x["set"] == subset]; n = len(r)
    out = {"n": n}
    for k in (1, 3, 4):
        hit = sum(1 for x in r if x["rank"] and x["rank"] <= k)
        out[f"hit@{k}"] = (hit, n, wilson(hit, n))
    out["mrr"] = sum(1/x["rank"] for x in r if x["rank"]) / n
    out["leak"] = (sum(x["leak"] for x in r), n)
    if subset == "fact":
        k = sum(x["fact_in_context"] for x in r); out["fact"] = (k, n, wilson(k, n))
    return out

def best_threshold(answerable, off):
    cands = sorted(set(a for a in answerable + off))
    best = (0, 0)
    for t in cands:
        acc = (sum(a >= t for a in answerable) + sum(o < t for o in off)) / (len(answerable) + len(off))
        if acc > best[0]: best = (acc, t)
    return best

all_out, per_query = {}, []
for name, fn in SYSTEMS.items():
    rows, off, lat = eval_system(name, fn)
    ans = [x["top_conf"] for x in rows]
    all_out[name] = dict(symptom=summarise(rows, "symptom"), fact=summarise(rows, "fact"),
                         lat_ms=1000*sum(lat)/len(lat), off=off, ans_conf=ans,
                         mean_ans=sum(ans)/len(ans), mean_off=sum(o["top_conf"] for o in off)/len(off),
                         thr=best_threshold(ans, [o["top_conf"] for o in off]))
    for x in rows: per_query.append(dict(system=name, **x))

# ---- write per-query CSV and JSON
os.makedirs("evaluation/results", exist_ok=True)
keys = ["system","set","id","animal","query","gold","retrieved","rank","fact_in_context","leak","top_conf"]
with open("evaluation/results/per_query.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=keys, extrasaction="ignore"); w.writeheader(); w.writerows(per_query)
json.dump({k: {"symptom": {m: (v if not isinstance(v, tuple) else list(v)) for m, v in d["symptom"].items()},
               "fact": {m: (v if not isinstance(v, tuple) else list(v)) for m, v in d["fact"].items()},
               "lat_ms": d["lat_ms"], "mean_answerable_conf": d["mean_ans"], "mean_offtopic_conf": d["mean_off"],
               "best_threshold": d["thr"]} for k, d in all_out.items()},
          open("evaluation/results/summary.json", "w"), indent=2)

# ---- console + markdown report
L = []
L.append("| System | Symptom Hit@1 | Hit@3 | Hit@4 | MRR | Filter leaks | Fact doc Hit@4 | Fact found in text |")
L.append("|---|---|---|---|---|---|---|---|")
for name, d in all_out.items():
    s, f = d["symptom"], d["fact"]
    L.append(f"| {name} | {pct(s['hit@1'][0]/s['n'])} ({s['hit@1'][0]}/{s['n']}) | {pct(s['hit@3'][0]/s['n'])} | "
             f"{pct(s['hit@4'][0]/s['n'])} ({s['hit@4'][0]}/{s['n']}) | {s['mrr']:.3f} | {s['leak'][0]}/{s['leak'][1]+f['leak'][1]-f['leak'][1]} sym, {f['leak'][0]}/{f['n']} fact | "
             f"{pct(f['hit@4'][0]/f['n'])} ({f['hit@4'][0]}/{f['n']}) | {pct(f['fact'][0]/f['n'])} ({f['fact'][0]}/{f['n']}) |")
print("\n".join(L))
c = all_out["C: PashuSetu retriever"]
d_ = all_out["D: filter + section text (proposed)"]
print("\nCI (Wilson 95%) system C:",
      {k: tuple(round(x, 3) for x in c["symptom"][k][2]) for k in ("hit@1", "hit@3", "hit@4")},
      "fact hit@4", tuple(round(x, 3) for x in c["fact"]["hit@4"][2]), "fact found", tuple(round(x, 3) for x in c["fact"]["fact"][2]))
for name, d in all_out.items():
    print(f"{name}: mean top confidence answerable {d['mean_ans']:.3f} vs off-topic {d['mean_off']:.3f}; "
          f"best cutoff {d['thr'][1]:.3f} -> accuracy {pct(d['thr'][0])}; latency {d['lat_ms']:.0f} ms/query")
print("\nOFF-TOPIC (system C):", [(o["id"], o["top_conf"]) for o in c["off"]])
print("\nMISSES (system C):")
for x in per_query:
    if x["system"].startswith("C") and (not x["rank"] or x["rank"] > 1 or x.get("fact_in_context") is False):
        print(x["id"], "rank", x["rank"], "| fact_in_ctx", x.get("fact_in_context"), "|", x["query"][:60], "| got:", [d.split('/')[-1] for d in x["retrieved"].split("|")], "| gold:", x["gold"].split("/")[-1])
