"""Record every fixed text with Kokoro-82M (Apache-2.0). Resumable; one shard per process.
   python gen_full_kokoro.py <texts.json> <out dir> <shard> <of> [<overrides.json>] [--g2p-only]
   texts.json: [{text, voice: normal|second, word: bool}]  (scripts/enumerate_texts.mjs)
   overrides.json: {"<text>": "<what to say instead>"}  — the key the app looks up stays the original text.
   Writes <out>/wav/<id>.wav (24 kHz mono 16-bit) and appends one line per clip to <out>/log-<shard>.jsonl.
   id = first 16 hex of sha1("<voice>\\n<text>").

   The carrier (2026-12-14). A text with no full stop at its end — a headword, a collocation — is where Kokoro
   lets the last consonant go: "change" came out as "chain", "on stage" as "on stay", "match" as "mat" (Whisper and
   a phoneme recogniser both heard it so; 12 of 15 words in -ge). A full stop mends most, not all. What mends all
   of them is not being last: such a text is spoken as "<text>. Okay." and the clip ends where "Okay" begins
   (Kokoro reports each word's time), in the middle of the pause that touches "Okay". After a very short word
   ("she", "from", "a") there is often no pause before "Okay" — 191 of 10,910 clips ended abruptly — so when the
   pause is shorter than 40 ms "Ten" is tried too and the longer pause wins; with no pause at all (under 15 ms)
   the text is spoken as it is.
   `--redo-carrier` records those texts again over an earlier run; `--only <list.json>` just the texts listed
   (`--force` with it: record them again whatever they are).
   Sentences that end in . ? ! were checked and are left as they are."""
import hashlib, json, os, re, sys, time
args = [a for a in sys.argv[1:] if not a.startswith("--")]
g2p_only = "--g2p-only" in sys.argv
redo_carrier = "--redo-carrier" in sys.argv
src, out, shard, of = args[0], args[1], int(args[2]), int(args[3])
overrides = json.load(open(args[4], encoding="utf-8")) if len(args) > 4 else {}
import torch
torch.set_num_threads(int(os.environ.get("KOKORO_THREADS", "3")))
import numpy as np
import soundfile as sf
from kokoro import KPipeline

VOICE = {"normal": "af_heart", "second": "am_michael", "third": "am_fenrir", "fourth": "af_bella"}   # third, fourth: the series (v7.4)
TYPO = str.maketrans({"’": "'", "‘": "'", "“": '"', "”": '"', "—": ", ", "·": ", ", "→": ", ", "…": "."})
def cid(voice, text): return hashlib.sha1((voice + "\n" + text).encode("utf-8")).hexdigest()[:16]
ENDED = re.compile(r"[.?!][\"')\]]*\s*$")
CARRIERS = ("Okay", "Ten")
QUIET = -50.0          # dBFS: a 10 ms stretch below this is a real pause
SR = 24000
def needs_carrier(say): return not ENDED.search(say)
GAP = 0.38             # seconds between two sentences recorded one by one (v9)
def voiced(audio, keep=0.03, th=-45.0, w=240):
    """Without the silence before and after it."""
    db = [10 * np.log10(float(np.mean(audio[i:i + w] ** 2)) + 1e-10) for i in range(0, len(audio) - w + 1, w)]
    on = [i for i, d in enumerate(db) if d > th]
    return audio[max(0, on[0] * w - int(keep * SR)): (on[-1] + 1) * w + int(keep * SR)] if on else audio
def plain(say, voice):
    """A line break in `say`: the sentences are spoken one by one with a clear pause between them. In one breath Kokoro
    leaves 0.03-0.3 s there; for a beginner "It does. Did you open the window?" was one word too many (v9, the clips)."""
    if "\n" in say:
        parts = [plain(x, voice) for x in say.split("\n")]
        gap = np.zeros(int(GAP * SR), dtype=np.float32)
        return np.concatenate([x for a, _ in parts for x in (voiced(a), gap)][:-1] + [gap]), " ".join(ph for _, ph in parts)
    rs = list(pipe(say, voice=VOICE[voice], speed=1.0))
    audio = np.concatenate([np.asarray(r.audio, dtype=np.float32) for r in rs]) if rs else np.zeros(1, dtype=np.float32)
    return audio, " ".join(r.phonemes for r in rs)
def carried(say, voice, carrier):
    """The text spoken as "<text>. <carrier>." and cut in the pause between: (audio, phonemes, how quiet the cut is) or None."""
    base = say.rstrip(" ,;:")
    for joiner in (". ", " . "):      # "I." and "wed." are read as abbreviations and swallow the full stop: then a space before it
        rs = list(pipe(base + joiner + carrier + ".", voice=VOICE[voice], speed=1.0))
        if len(rs) != 1: return None
        toks = rs[0].tokens or []
        k = max((i for i, t in enumerate(toks) if t.text == carrier), default=-1)
        if k >= 1 and toks[k - 1].text == ".": break
    else: return None
    # the text's own last word: the last token before the carrier that is more than punctuation
    j = max((i for i in range(k) if re.search(r"[A-Za-z0-9]", toks[i].text)), default=-1)
    if j < 0 or toks[k].start_ts is None or toks[j].end_ts is None: return None
    audio = np.asarray(rs[0].audio, dtype=np.float32)
    # Where to cut: in the pause that touches the carrier — the LAST quiet stretch between the end of that word and
    # the carrier's first sound, at its middle. Not simply the quietest 10 ms: a word ending in p, t, k has a silence
    # of its own before the little burst that finishes it, and cutting there would leave the word unfinished.
    lo, hi = int(toks[j].end_ts * SR), min(len(audio), int((toks[k].start_ts + 0.02) * SR))
    if hi - lo <= 480: lo = max(0, hi - 720)
    w = 240
    fr = [(10 * np.log10(float(np.mean(audio[i:i + w] ** 2)) + 1e-10), i) for i in range(lo, max(lo + 1, hi - w), 60)]
    quiet = [n for n, (db, _) in enumerate(fr) if db <= QUIET]
    if quiet:
        b = quiet[-1]; a0 = b
        qs = set(quiet)
        while a0 - 1 in qs: a0 -= 1             # walk back through the run of quiet frames that ends at b
        mid = (a0 + b) // 2
        db, at, pause_ms = min(fr[a0:b + 1])[0], fr[mid][1], (fr[b][1] - fr[a0][1] + w) / SR * 1000
    else:
        (db, at), pause_ms = min(fr), 0.0
    ph = rs[0].phonemes
    cutph = ph[: ph.rfind(".", 0, ph.rfind("."))].strip() if ph.count(".") >= 2 else ph
    return audio[: at + w // 2], cutph, db, pause_ms
PAUSE_MS = 40.0        # a pause this long is a pause: the text's last sound has died away by itself
def speak(say, voice):
    """(audio, phonemes, carrier used or None, quietness of the cut in dB, length of the pause in ms)"""
    if not needs_carrier(say): return plain(say, voice) + (None, None, None)
    best = None
    for c in CARRIERS:     # "Okay" leaves a pause after most texts; after a very short one ("she", "from") "Ten" more often does
        r = carried(say, voice, c)
        if r and (best is None or r[3] > best[0][3]): best = (r, c)
        if r and r[3] >= PAUSE_MS: break
    if best is None or best[0][3] < 15.0:
        # a last carrier for the eight shortest texts ("fix", "at", "it's"): spoken as they are, "fix" came out as "vix"
        # (only with a pause of 25 ms or more: with less, "I" was cut into "iPa…" and heard as "iPads")
        r = carried(say, voice, "Pause")
        if r and r[3] >= 25.0: best = (r, "Pause")
    if best is None or best[0][3] < 15.0:
        # no pause to cut in with any of them: spoken as it is. (These are a handful of the shortest words; what a text
        # without a full stop loses is a final consonant like the one in "change", and they are listed in the log.)
        return plain(say, voice) + (None, None if best is None else round(best[0][2], 1), None if best is None else round(best[0][3]))
    (audio, ph, db, pause_ms), c = best
    return audio, ph, c, round(db, 1), round(pause_ms)
only = None
if "--only" in sys.argv: only = set(json.load(open(sys.argv[sys.argv.index("--only") + 1], encoding="utf-8")))

items = json.load(open(src, encoding="utf-8"))
items = [e for i, e in enumerate(items) if i % of == shard]
os.makedirs(os.path.join(out, "wav"), exist_ok=True)
logp = os.path.join(out, ("g2p-%d.jsonl" if g2p_only else "log-%d.jsonl") % shard)
done = set()
if os.path.exists(logp):
    for line in open(logp, encoding="utf-8"):
        try: done.add(json.loads(line)["id"])
        except Exception: pass
pipe = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M", model=not g2p_only)
log = open(logp, "a", encoding="utf-8")
t0 = time.time(); secs = 0.0; n = 0
for e in items:
    i = cid(e["voice"], e["text"])
    wav = os.path.join(out, "wav", i + ".wav")
    say = overrides.get(e["text"], e["text"]).translate(TYPO)
    if only is not None and e["text"] not in only: continue
    if only is not None and "--force" in sys.argv: pass          # the listed texts, whatever was recorded before
    elif redo_carrier:
        if g2p_only or not needs_carrier(say): continue
    elif i in done and (g2p_only or os.path.exists(wav)): continue
    if g2p_only:
        _, toks = pipe.g2p(say)
        row = {"id": i, "voice": e["voice"], "text": e["text"], "say": say, "toks": [[t.text, t.phonemes, t.tag] for t in toks]}
    else:
        a, ph, carrier, quiet, pause_ms = speak(say, e["voice"])
        sf.write(wav, a, SR, subtype="PCM_16")
        secs += len(a) / SR
        row = {"id": i, "voice": e["voice"], "text": e["text"], "say": say, "ph": ph, "secs": round(len(a) / SR, 3), "carrier": carrier or False, "cut_db": quiet, "pause_ms": pause_ms, "t": round(time.time(), 1)}
    log.write(json.dumps(row, ensure_ascii=False) + "\n"); n += 1
    if n % 200 == 0:
        log.flush(); print("shard %d: %d/%d  %.0f s audio in %.0f s" % (shard, n, len(items), secs, time.time() - t0), flush=True)
log.close()
print("shard %d done: %d clips, %.0f s of audio in %.0f s" % (shard, n, secs, time.time() - t0), flush=True)
