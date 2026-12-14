"""Two questions about Kokoro's reading plan, no audio:
   1. which words is it guessing at (not in its dictionary)?   2. does an inline pronunciation [word](/ipa/) take effect?
   python g2p_probe.py <texts.json>"""
import json, sys, collections, re
from kokoro import KPipeline
pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", model=False)
TYPO = str.maketrans({"’": "'", "‘": "'", "“": '"', "”": '"', "—": ", ", "·": ", ", "→": ", ", "…": "."})
items = json.load(open(sys.argv[1], encoding="utf-8"))
low = collections.defaultdict(lambda: [None, 0, ""]); caps = {}
for e in items:
    _, toks = pipe.g2p(e["text"].translate(TYPO))
    for t in toks:
        r = getattr(t._, "rating", None) if hasattr(t, "_") else None
        if re.search(r"[A-Za-z]", t.text):
            if r is not None and r <= 2:
                x = low[t.text.lower()]; x[0] = t.phonemes; x[1] += 1; x[2] = e["text"]
            if re.fullmatch(r"[A-Z]{2,}|(?:[A-Za-z]\.){2,}|[A-Z][a-z]{0,3}\.", t.text): caps[t.text] = t.phonemes
print("== guessed words (%d):" % len(low))
print("  ".join("%s/%s/×%d" % (w, p, n) for w, (p, n, _) in sorted(low.items())))
print("== capitals / abbreviations:"); print("  ".join("%s/%s/" % kv for kv in sorted(caps.items())))
for probe in ["[use](/jˈuz/)", "Metals [contract](/kəntɹˈækt/) when they get cold.", "She has an impressive [resume](/ɹˈɛzəmˌA/)."]:
    ps, toks = pipe.g2p(probe); print("probe:", probe, "->", ps)
