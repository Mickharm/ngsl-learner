"""Where every sound of every headword sits in its recording — the sound side of the spelling data. Run it when a
   headword was added or recorded again, then scripts/build-spell.mjs, which turns the times into chunks.

   HF_HOME=<lab>/hf HF_HUB_OFFLINE=1 <lab>/venv/bin/python -I scripts/build-spell.py <kokoro dir> <work dir>
     <kokoro dir>   what tools/voice/gen_full_kokoro.py wrote: wav/<id>.wav and log-*.jsonl
     <work dir>     any folder outside the repo; gets phones.jsonl (kept, so only new recordings are spoken again),
                    sounds.json { word: { ph, e, burst, T } } and lexicon.json { word: [phonemes] }

   Kokoro does not store its phoneme lengths, so each word is spoken again with the same text: it comes out the same,
   sample for sample, or the script stops. Its lengths are coarse (25 ms steps) and late by about 75 ms (Kokoro's own
   timestamps take 3 frames off for that), so they only start the search:
     1. speak()    phonemes and their rough places
     2. align()    a small speech model trained on these recordings alone (3 states a sound) finds the edges
     3. sharpen()  in that very recording, each edge moves to where the ear has its cue (the voice sets in, the hiss
                   stops, the mouth closes), or else to the best single split between the two sounds beside it
   Times are ms in the SERVED file: tools/voice/encode_all.py cuts the silence, cut() repeats it. Both browsers' decoded
   buffers start at the same sample (measured on all 2,801 files, 2026-12-24), so nothing is added at run time."""
import collections, glob, json, os, sys
from multiprocessing import Pool
import numpy as np
import soundfile as sf

KDIR, WORK = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))
SR = 24000; GAIN = 10 ** (4.5 / 20); QUIET = 10 ** (-45 / 20)          # as in encode_all.py
VOWELS = "æɑAIOWYiɪuʊʌɔɛɜəᵊᵻ"; STOPS = "ptkbdɡʧʤT"
heads = [b["h"] for b in json.load(open(os.path.join(HERE, "..", "src", "data", "words.base.json"), encoding="utf-8"))]


# ---------- 1. say it again ----------

def newest():
    """The log row each headword's file was made from (the newest one, as encode_all.py takes it)."""
    rows = {}
    for f in sorted(glob.glob(os.path.join(KDIR, "log-*.jsonl"))):
        for line in open(f, encoding="utf-8"):
            r = json.loads(line); w = r["text"].strip()
            if r["voice"] == "normal" and (w not in rows or r.get("t", 0) >= rows[w].get("t", 0)): rows[w] = r
    return rows


def speak(rows):
    import torch
    from kokoro import KPipeline
    torch.set_num_threads(3)
    pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
    out = []
    for r in rows:
        carrier = r.get("carrier"); base = r["say"].rstrip(" ,;:")
        say = lambda s: list(pipe(s, voice="af_heart", speed=1.0))[0]
        if carrier in ("Okay", "Ten", "Pause"):                        # recorded with a second word behind it, cut off since
            for joiner in (". ", " . "):
                o = say(base + joiner + carrier + "."); t = o.tokens or []
                k = max((i for i, x in enumerate(t) if x.text == carrier), default=-1)
                if k >= 1 and t[k - 1].text == ".": break
        else: o = say(base + "." if carrier == "stop" else r["say"])
        a = np.asarray(o.audio, dtype=np.float32); m, _ = sf.read(os.path.join(KDIR, "wav", r["id"] + ".wav"), dtype="float32")
        n = min(len(a), len(m)); same = float(np.corrcoef(a[:n], m[:n])[0, 1])
        assert same > .95, "%s does not come out as it was recorded (%.3f)" % (r["text"], same)
        ph = "".join(p for p in o.phonemes if pipe.model.vocab.get(p) is not None); d = o.pred_dur.tolist()
        assert len(ph) + 2 == len(d), r["text"]
        out.append({"w": r["text"].strip(), "id": r["id"], "log": r["ph"], "ph": ph, "dur": d})
    return out


def phones():
    book = os.path.join(WORK, "phones.jsonl"); have = {}
    if os.path.exists(book):
        for line in open(book, encoding="utf-8"): r = json.loads(line); have[(r["w"], r["id"])] = r
    logs = newest(); need = [logs[w] for w in heads if (w, logs[w]["id"]) not in have]
    if need:
        print("speaking %d words" % len(need), flush=True)
        with Pool(min(5, len(need))) as pool: made = [r for part in pool.map(speak, [need[i::5] for i in range(5) if need[i::5]]) for r in part]
        with open(book, "a", encoding="utf-8") as f:
            for r in made: f.write(json.dumps(r, ensure_ascii=False) + "\n"); have[(r["w"], r["id"])] = r
    return [have[(w, logs[w]["id"])] for w in heads]


def cut(i):
    """The samples encode_all.py kept of a master, at the level it gave them; and how many ms it took off the front."""
    a, sr = sf.read(os.path.join(KDIR, "wav", i + ".wav"), dtype="float32"); assert sr == SR
    a = a * GAIN; loud = np.where(np.abs(a) > QUIET)[0]
    s, e = max(0, loud[0] - int(.03 * SR)), min(len(a), loud[-1] + int(.10 * SR))
    return a[s:e], s / 24


def places(r):
    """[(phoneme, start in ms)] by Kokoro's own lengths, a stress mark folded into what follows it, and the end."""
    t = r["dur"][0]; seg = []; since = None; off = r["off"]
    for p, d in zip(r["ph"], r["dur"][1:-1]):
        if p in "ˈˌ": since = t if since is None else since; t += d; continue
        if p in ". ": break
        seg.append((p, (t if since is None else since) * 25 - off)); since = None; t += d
    return seg, t * 25 - off


# ---------- 2. a speech model of these recordings ----------

HOP, WIN, LATE, S = 60, 360, 75.0, 3                                   # 2.5 ms steps, 15 ms windows; states a sound
mel = lambda f: 2595 * np.log10(1 + f / 700)
def bank(n, lo, hi, size=512):
    f = mel(np.fft.rfftfreq(size, 1 / SR)); e = np.linspace(mel(lo), mel(hi), n + 2)
    return np.stack([np.clip(np.minimum((f - e[b]) / (e[b + 1] - e[b]), (e[b + 2] - f) / (e[b + 2] - e[b + 1])), 0, None) for b in range(n)], 1)
BANK = bank(26, 60, 11000)
DCT = np.stack([np.cos(np.pi * k * (np.arange(26) + .5) / 26) for k in range(14)], 1) * np.sqrt(2 / 26)


def features(i):
    a, _ = cut(i); a = a + 1e-4 * np.random.RandomState(0).randn(len(a)).astype(np.float32)
    pad = np.pad(np.append(a[0], a[1:] - .95 * a[:-1]), (WIN // 2, WIN // 2))
    fr = np.stack([pad[k * HOP:k * HOP + WIN] for k in range(len(a) // HOP)]) * np.hanning(WIN)
    c = np.log(np.maximum(np.abs(np.fft.rfft(fr, 512)) ** 2 @ BANK, 1e-7)) @ DCT
    def delta(x): p = np.pad(x, ((4, 4), (0, 0)), "edge"); return (p[8:] - p[:-8]) / 2
    return np.concatenate([c, delta(c), delta(delta(c))[:, :6]], 1).astype(np.float32)


def train(F, seqs, labels, size, rng):
    pool = collections.defaultdict(list); model = {}
    for x, st, L in zip(F, seqs, labels):
        for j, s in enumerate(st):
            q = x[L == j]
            if len(q): pool[s].append(q)
    for s, q in pool.items():
        X = np.concatenate(q); m = min(size, max(1, len(X) // 60))
        mu = X[rng.choice(len(X), m, replace=False)]; va = np.tile(X.var(0) + .01, (m, 1)); w = np.ones(m) / m
        for _ in range(8 if m > 1 else 1):
            l = -.5 * (((X[:, None] - mu) ** 2 / va).sum(2) + np.log(va).sum(1)) + np.log(w)
            g = np.exp(l - l.max(1, keepdims=True)); g /= g.sum(1, keepdims=True); n = g.sum(0) + 1e-3
            mu = (g.T @ X) / n[:, None]; va = np.maximum((g.T @ (X ** 2)) / n[:, None] - mu ** 2, .03); w = n / n.sum()
        model[s] = (mu, va, np.log(w) - .5 * np.log(va).sum(1))
    return model


def viterbi(model, x, st, start, slack):
    def score(s):
        mu, va, c = model[s]; v = -.5 * ((x[:, None] - mu) ** 2 / va).sum(2) + c; z = v.max(1)
        return z + np.log(np.exp(v - z[:, None]).sum(1))
    T, J = len(x), len(st); E = np.stack([score(s) for s in st], 1); t = np.arange(T) * 2.5
    for i in range(len(start) - 1): E[(t < start[i] - slack) | (t > start[i + 1] + slack), 1 + i * S:1 + (i + 1) * S] = -1e4
    E[t > start[0] + slack, 0] = -1e4; E[t < start[-1] - slack - 40, J - 1] = -1e4
    D = np.full(J, -1e9); D[0] = E[0, 0]; back = np.zeros((T, J), np.int8)
    for k in range(1, T): move = np.append(-1e9, D[:-1]); back[k] = move > D; D = np.maximum(D, move) + E[k]
    j = J - 1; L = np.zeros(T, int)
    for k in range(T - 1, -1, -1): L[k] = j; j -= back[k, j]
    return L


def align(rows, seed):
    with Pool() as pool: F = pool.map(features, [r["id"] for r in rows], chunksize=40)
    every = np.concatenate(F); F = [(x - every.mean(0)) / every.std(0) for x in F]
    same = {"ᵊ": "ə", "ᵻ": "ɪ"}; seqs, starts, labels = [], [], []
    for r, x in zip(rows, F):
        seg, end = places(r); T = len(x)
        st = [("sil", 0)] + [(same.get(p, p), k) for p, _ in seg for k in range(S)] + [("sil", 0)]
        b = [min(max(v - LATE, 27), T * 2.5 - 20) for v in [s for _, s in seg] + [end]]
        L = np.zeros(T, int); e = [int(v / 2.5) for v in b]
        for i in range(len(seg)):
            c = np.linspace(e[i], max(e[i + 1], e[i] + 3), S + 1).astype(int)
            for k in range(S): L[c[k]:c[k + 1]] = 1 + i * S + k
        L[max(e[-1], e[-2] + 3):] = 1 + len(seg) * S
        seqs.append(st); starts.append(b); labels.append(L)
    rng = np.random.RandomState(seed)
    for it in range(12):
        model = train(F, seqs, labels, 1 if it < 3 else 2 if it < 6 else 4, rng)
        new = [viterbi(model, x, st, b, 60 if it < 4 else 70) for x, st, b in zip(F, seqs, starts)]
        moved = 100 * np.mean([np.mean(a != b) for a, b in zip(labels, new)]); labels = new
    print("alignment %d: %.1f%% of the frames moved in the last round" % (seed, moved), flush=True)
    return [[float(np.argmax(L >= k) * 2.5) for k in range(1, len(st), S)] for L, st in zip(labels, seqs)]


# ---------- 3. the exact edge ----------

BANK20 = bank(20, 70, 10500); BANK20 = BANK20 / BANK20.sum(0)
hz = 700 * (10 ** (np.linspace(mel(70), mel(10500), 22)[1:-1] / 2595) - 1)
LOW, MID, UPPER, HIGH = hz < 450, (hz > 500) & (hz < 3500), (hz > 1100) & (hz < 4200), hz > 3800
DIPHTHONGS, HISS, BUZZ, BREATH, NASAL, GLIDE = "AIOWY", "sʃ", "zʒ", "fθh", "mnŋ", "lɹwj"


def cue(l, r):
    """What must happen between two sounds: (band, 1 louder / -1 softer, dB at least), or None where there is no such thing
       (vowel to l, r, w) and only the shapes of the two sounds can tell."""
    if l in "ptkʧ" + HISS + BREATH and r in VOWELS + NASAL: return LOW, 1, 10          # the voice sets in
    if l in BUZZ + "ʤ" and r in VOWELS + NASAL: return HIGH, -1, 8
    if l in VOWELS + NASAL + GLIDE and r in HISS + BUZZ: return HIGH, 1, 8
    if l in HISS + BUZZ and r in STOPS: return HIGH, -1, 8
    if l in VOWELS + GLIDE and r in "ptkʧbdɡʤ": return MID, -1, 10                     # the mouth closes
    if l in VOWELS and r in NASAL and (l not in DIPHTHONGS or r == "ŋ"): return UPPER, -1, 8
    if l in VOWELS and r in "vð": return UPPER, -1, 8
    if l in NASAL + "vð" and r in VOWELS: return UPPER, 1, 6
    return None


def split(y, a, b, sign):
    """The best place in [a, b) to cut y into a soft and a loud side, and by how many dB they differ."""
    y = y[a:b]; n = len(y); k = np.arange(8, n - 8)
    if len(k) < 4: return None, 0
    s = np.cumsum(y); d = ((s[-1] - s[k - 1]) / (n - k) - s[k - 1] / k) * sign; i = int(np.argmax(np.where(d > 0, d * d * k * (n - k), 0)))
    return a + int(k[i]), float(d[i])


def sharpen(job):
    """Edges and bursts of one word, in ms."""
    i, ph, e, rough = job; e = list(e); last = len(ph) - 1
    a, _ = cut(i); n = len(a) // 24; win = 216; pad = np.pad(a, (win // 2, win // 2))
    fr = np.stack([pad[k * 24:k * 24 + win] for k in range(n)]) * np.hanning(win)
    X = np.maximum(10 * np.log10(np.abs(np.fft.rfft(fr, 512)) ** 2 @ BANK20 + 1e-6), -48)
    level = 10 * np.log10(np.convolve(a ** 2, np.ones(192) / 192, "same")[::24][:n] + 1e-9)
    def silence(r0, r1): return min(range(int(r0), max(int(r0) + 1, int(r1) - 14)), key=lambda q: level[q:q + 14].mean())   # the closure of a stop
    # where the ear has a clear cue, that is the edge
    sure = {}
    for round_ in range(3):
        for k in range(1, len(ph)):
            c = cue(ph[k - 1], ph[k])
            if not c: continue
            lo, hi = e[k - 1], e[k + 1]; soft = VOWELS + NASAL + GLIDE; far = .6 if round_ == 0 else 0
            a0 = (e[k] - ((e[k] - lo) * far or 75)) if ph[k - 1] in soft and e[k] - lo > 120 else (lo + e[k]) / 2
            b0 = (e[k] + ((hi - e[k]) * far or 75)) if ph[k] in soft and hi - e[k] > 120 else (e[k] + hi) / 2
            if ph[k] in STOPS: q = silence(max(a0, e[k] - 60), min(hi, n - 15)); b0 = max(min(b0, q + 14), q + 10)
            if ph[k - 1] == "ʤ": q0 = int(lo); a0 = q0 + int(np.argmax(X[q0:int(min(e[k] + 60, hi)) + 1, HIGH].mean(1)))      # past its own closure
            at, d = split(X[:, c[0]].mean(1), int(max(a0, 0)), int(min(b0, n - 1)), c[1])
            if at and d >= c[2]: sure[k] = e[k] = float(min(max(at, lo + 6), hi - 6))
    # the others move to the best split between the two sounds as they are just outside the change
    e0 = list(e)
    for _ in range(4):
        cur = list(e)
        for k in range(1, len(ph)):
            lo, c, hi = cur[k - 1], cur[k], cur[k + 1]
            la = max(lo + 4, c - (34 if ph[k - 1] in STOPS else 48)); lb = max(la + 8, c - 10)
            if ph[k] in STOPS: ra = silence(max(0, c - 4), max(min(hi, c + 90, n - 15), c + 12)); rb = ra + 14
            else: ra, rb = min(hi - 12, c + 12), min(hi - 2, c + 48)
            if rb - ra < 8: ra = max(c + 2, rb - 8)
            A = X[int(la):int(lb)].mean(0); B = X[int(ra):int(max(rb, ra + 8))].mean(0); reach = 10 if k in sure else 45
            s0 = int(max(lo + 6, e0[k] - 10 if k in sure else c - reach)); s1 = int(min(hi - 6, e0[k] + 10 if k in sure else c + reach, n - 2))
            if ph[k] in STOPS: s1 = int(max(s0 + 2, min(s1, ra + 7)))
            if s1 <= s0 + 2: continue
            da = ((X[s0:s1] - A) ** 2).mean(1); db = ((X[s0:s1] - B) ** 2).mean(1)
            cost = np.concatenate([[0], np.cumsum(da)]) + np.concatenate([np.cumsum(db[::-1])[::-1], [0]])
            e[k] = float(s0 + int(np.argmin(cost + .02 * cost.mean() * np.abs(np.arange(s0, s1 + 1) - e0[k]) / 10)))
            # vowel to l or r fades over; Kokoro's own place says within 35 ms where (the clear edges sit 60 ms before it)
            if k not in sure: e[k] = float(min(max(e[k], rough[k] - 95), rough[k] - 25))
        for k in range(1, last + 2): e[k] = max(e[k], e[k - 1] + 6)
        if max(abs(x - y) for x, y in zip(cur, e)) < 1.5: break
    if last and ph[-1] == "l" and ph[-2] in VOWELS and ph[-2] not in "əᵊ": e[last] = max(e[last], round(e[last - 1] + .35 * (e[last + 1] - e[last - 1]), 1))   # pull, cool: no edge to see
    # a stop: where its burst begins; a vowel after b, d, g starts after it
    burst = []; y = level + X[:, 12:].mean(1)
    for k, p in enumerate(ph):
        if p not in STOPS: burst.append(None); continue
        s0, s1 = int(e[k]) if k else 0, int(min(e[k + 1] + 8, n - 6))
        burst.append(float(s0 + int(np.argmax([y[q + 4] - y[max(0, q - 4)] for q in range(s0, s1)]))) if s1 - s0 >= 10 else float(s0))
        if p in "bdɡ" and k < last and ph[k + 1] in VOWELS: e[k + 1] = float(min(max(e[k + 1], burst[-1] + 8), max(burst[-1] + 45, e[k] + 10)))
    return [round(v, 1) for v in e], burst, n


def lexicon():
    """Every spelling misaki's American and British dictionaries know, so that no wrong spelling is a real word."""
    import misaki
    out = collections.defaultdict(set); d = os.path.join(os.path.dirname(misaki.__file__), "data")
    for f in ("us_gold", "us_silver", "gb_gold", "gb_silver"):
        for w, p in json.load(open(os.path.join(d, f + ".json"), encoding="utf-8")).items():
            if w.isalpha() and w.isascii():
                for x in (p.values() if isinstance(p, dict) else [p]):
                    if x: out[w].add(x)
    return {w: sorted(v) for w, v in sorted(out.items())}


if __name__ == "__main__":
    os.makedirs(WORK, exist_ok=True)
    rows = phones()
    for r in rows: r["off"] = cut(r["id"])[1]
    runs = [align(rows, seed) for seed in (1, 2, 3)]                     # the model can settle in a wrong place for a sound: three tries, the middle one
    jobs = [(r["id"], [p for p, _ in places(r)[0]], np.median(e, 0).tolist(), [t for _, t in places(r)[0]]) for r, e in zip(rows, zip(*runs))]
    with Pool() as pool: done = pool.map(sharpen, jobs, chunksize=30)
    out = {r["w"]: {"ph": r["log"].rstrip("."), "e": e, "burst": b, "T": round(len(cut(r["id"])[0]) / 24, 2)} for r, (e, b, _) in zip(rows, done)}
    json.dump(out, open(os.path.join(WORK, "sounds.json"), "w", encoding="utf-8"), ensure_ascii=False)
    json.dump(lexicon(), open(os.path.join(WORK, "lexicon.json"), "w", encoding="utf-8"), ensure_ascii=False)
    print("%d words -> %s" % (len(out), os.path.join(WORK, "sounds.json")))
