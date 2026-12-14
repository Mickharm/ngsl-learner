"""List how Kokoro plans to say every word that has two pronunciations, grouped, so the choices can be read and checked.
   python heteronyms.py <g2p all.json> [lemma ...]   — no lemma: the count table only"""
import json, re, sys, collections
rows = json.load(open(sys.argv[1], encoding="utf-8"))
want = set(sys.argv[2:])
STRESS = "record present object project produce contract conduct conflict contest contrast increase decrease permit progress protest rebel refuse subject suspect export import insult perfect transport survey desert content convert convict extract insert discount update upgrade refund reject replay rewrite upset combine compound compress digest escort frequent invalid entrance console attribute segment torment ferment".split()
ATE = "separate estimate graduate moderate appropriate associate deliberate duplicate elaborate alternate advocate delegate coordinate approximate intimate articulate animate designate initiate subordinate".split()
MENT = "document implement supplement complement experiment compliment".split()
OTHER = "use close excuse house abuse read live lead wind wound tear bow row sow dove bass does minute resume polish learned aged blessed beloved number".split()
LEMMAS = STRESS + ATE + MENT + OTHER
def lemma(w):
    w = w.lower()
    for l in LEMMAS:
        if w == l or w in (l + "s", l + "d", l + "ed", l + "ing", l[:-1] + "ing", l + "es", l[:-1] + "ed"): return l
    if w in ("lives",): return "live"
    if w in ("used",): return "use"
    if w in ("closer", "closest", "closely", "closing", "closed"): return "close"
    return None
occ = collections.defaultdict(lambda: collections.defaultdict(list))
for r in rows:
    for t in r["toks"]:
        l = lemma(t[0])
        if l: occ[l][(t[0].lower(), t[1], t[2])].append(r["text"])
for l in LEMMAS:
    if l not in occ: continue
    forms = occ[l]
    prons = collections.defaultdict(int)
    for (w, ph, tag), xs in forms.items(): prons[(w, ph)] += len(xs)
    if not want:
        multi = len({ph for (w, ph) in prons if w == l}) > 1 or l in ("use", "close", "read", "live", "lead", "wind", "tear", "minute", "house", "excuse")
        print("%-12s %s %s" % (l, "*" if multi else " ", "  ".join("%s/%s/×%d" % (w, ph, n) for (w, ph), n in sorted(prons.items(), key=lambda x: -x[1]))))
    elif l in want:
        for (w, ph, tag), xs in sorted(forms.items(), key=lambda x: (x[0][0], x[0][1])):
            print("\n### %s /%s/ [%s] ×%d" % (w, ph, tag, len(xs)))
            for x in sorted(set(xs)): print("   ", x)
