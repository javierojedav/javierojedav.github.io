"""Update data/metrics.json with Web of Science numbers (papers, citations, h-index).

Runs in GitHub Actions (see .github/workflows/update-metrics.yml) or locally:
    WOS_API_KEY=... python scripts/update_wos_metrics.py

Uses the Clarivate "Web of Science Starter API" (free key from developer.clarivate.com).
Author identifier: Web of Science ResearcherID B-1802-2019 (profile record 862622).
If no key is set it does nothing, so the site keeps the last saved values.
"""
import datetime, json, os, sys, urllib.parse, urllib.request

RESEARCHER_ID = os.environ.get("WOS_RESEARCHER_ID", "B-1802-2019")
API = "https://api.clarivate.com/apis/wos-starter/v1/documents"
OUT = os.path.join(os.path.dirname(__file__), "..", "data", "metrics.json")


def fetch_all(key):
    docs, page = [], 1
    while True:
        q = urllib.parse.urlencode({"db": "WOS", "q": f"AI=({RESEARCHER_ID})", "limit": 50, "page": page})
        req = urllib.request.Request(f"{API}?{q}", headers={"X-ApiKey": key, "Accept": "application/json"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = json.load(r)
        hits = data.get("hits", [])
        docs += hits
        total = data.get("metadata", {}).get("total", len(docs))
        if not hits or len(docs) >= total:
            return docs
        page += 1


def wos_cites(doc):
    for c in doc.get("citations", []) or []:
        if str(c.get("db", "")).upper().startswith("WOS"):
            return int(c.get("count", 0))
    return 0


def h_index(cites):
    cites = sorted(cites, reverse=True)
    return sum(1 for i, c in enumerate(cites, 1) if c >= i)


def main():
    key = os.environ.get("WOS_API_KEY", "").strip()
    if not key:
        print("WOS_API_KEY not set: nothing to do.")
        return 0
    docs = fetch_all(key)
    cites = [wos_cites(d) for d in docs]
    out = {
        "wos_papers": len(docs),
        "wos_citations": sum(cites),
        "wos_h_index": h_index(cites),
        "updated": datetime.date.today().isoformat(),
        "source": "Web of Science Starter API",
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, indent=2)
        f.write("\n")
    print(json.dumps(out))
    return 0


if __name__ == "__main__":
    sys.exit(main())
