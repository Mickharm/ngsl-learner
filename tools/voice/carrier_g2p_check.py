"""Does putting ". Okay." after a text change how Kokoro plans to say the text itself (an abbreviation read out,
   a noun taken for a verb)? Lists every text whose plan differs. python carrier_g2p_check.py <texts.json> <overrides.json>"""
import json, re, sys
from kokoro import KPipeline
pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", model=False)
TYPO = str.maketrans({"’": "'", "‘": "'", "“": '"', "”": '"', "—": ", ", "·": ", ", "→": ", ", "…": "."})
ENDED = re.compile(r"[.?!][\"')\]]*\s*$")
items = json.load(open(sys.argv[1], encoding="utf-8")); ov = json.load(open(sys.argv[2], encoding="utf-8"))
strip = lambda p: re.sub(r"[ˈˌ]", "", p or "")
n = 0; diff = []
for e in items:
    say = ov.get(e["text"], e["text"]).translate(TYPO)
    if ENDED.search(say): continue
    n += 1
    _, a = pipe.g2p(say); _, b = pipe.g2p(say.rstrip(" ,;:") + ". Okay.")
    k = max((i for i, t in enumerate(b) if t.text == "Okay"), default=len(b))
    pa = [t.phonemes for t in a if re.search(r"[A-Za-z0-9]", t.text)]; pb = [t.phonemes for t in b[:k] if re.search(r"[A-Za-z0-9]", t.text)]
    if pa != pb: diff.append((e["text"], " ".join(x or "∅" for x in pa), " ".join(x or "∅" for x in pb), [strip(x) for x in pa] != [strip(x) for x in pb]))
print(n, "texts take the carrier;", len(diff), "plans differ;", sum(1 for d in diff if d[3]), "in more than stress")
for t, pa, pb, hard in diff: print("%s %-34s alone /%s/   with carrier /%s/" % ("!!" if hard else "  ", t[:34], pa, pb))
