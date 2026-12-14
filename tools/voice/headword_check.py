"""Compare, for every headword, the pronunciation Kokoro plans with the IPA printed in the app's own dictionary.
   Coarse on purpose (two IPA dialects): it reports a different stressed syllable, or clearly different sounds.
   python headword_check.py <repo src/data dir> <g2p all.json>"""
import json, re, sys
R, G = sys.argv[1], sys.argv[2]
base = json.load(open(R + "/words.base.json", encoding="utf-8")); seed = json.load(open(R + "/words.seed.json", encoding="utf-8"))
rows = json.load(open(G, encoding="utf-8"))
plan = {r["text"]: "".join(t[1] or "" for t in r["toks"]) for r in rows if r["voice"] == "normal"}
VOW = "aeiouæəɚ"
def coarse(s, kokoro):
    s = s.strip("/ ")
    if kokoro:
        for a, b in (("A", "eɪ"), ("I", "aɪ"), ("O", "oʊ"), ("W", "aʊ"), ("Y", "ɔɪ"), ("ʤ", "dʒ"), ("ʧ", "tʃ"), ("ᵊ", "ə"), ("ᵻ", "ɪ"), ("T", "t"), ("ɾ", "t")): s = s.replace(a, b)
    s = re.sub(r"[.ː\s()ˌ‿]", "", s)
    for a, b in (("ɜr", "ɚ"), ("ɜɹ", "ɚ"), ("ər", "ɚ"), ("əɹ", "ɚ"), ("ɝ", "ɚ"), ("ɹ", "r"), ("ɡ", "g"), ("ɛ", "e"), ("ɐ", "ə"), ("ʌ", "ə"), ("ɒ", "a"), ("ɑ", "a"), ("ɔ", "a"), ("ɪ", "i"), ("ʊ", "u"), ("ɫ", "l"), ("n̩", "ən"), ("l̩", "əl"), ("ʔ", "t")): s = s.replace(a, b)
    return s
def stress_syll(s):
    if "ˈ" not in s: return None
    head = s[:s.index("ˈ")]
    return len(re.findall("[%s]+" % VOW, head))
def nsyll(s): return len(re.findall("[%s]+" % VOW, s.replace("ˈ", "")))
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, cb in enumerate(b, 1):
            p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (ca != cb))
    return d[-1]
flag = []
for b in base:
    s = seed.get(str(b["id"]))
    if not s or not s.get("ipa") or b["h"] not in plan: continue
    a, k = coarse(s["ipa"], False), coarse(plan[b["h"]], True)
    sa, sk = stress_syll(a), stress_syll(k)
    a0, k0 = a.replace("ˈ", ""), k.replace("ˈ", "")
    why = []
    if sa is not None and sk is not None and sa != sk and nsyll(a) > 1: why.append("stress")
    if dist(a0, k0) >= (2 if len(a0) <= 6 else 3): why.append("sounds")
    if why: flag.append((b["h"], s["ipa"], plan[b["h"]], "+".join(why), (s.get("meanings") or [{}])[0].get("pos", "")))
print(len(flag), "of", len(base), "flagged")
for f in flag: print("%-14s %-24s %-18s %-13s %s" % f)
