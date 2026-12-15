"""Masters (24 kHz WAV, gen_full_kokoro.py) -> the files the app serves. INCREMENTAL since v7.3: only clips whose
   master is new or changed are encoded; nothing else in the audio folder is touched, so git sees additions only.
   python encode_all.py <texts.json from scripts/speech-texts.mjs> <kokoro out dir> <repo public/audio dir> <repo src/data/recorded.js>
                        [--gain-normal 4.5] [--gain-second 4.5] [--adopt] [--dry-run]
     words           -> <audio>/w2/<headword>.m4a
     everything else -> <audio>/s/<first 2 of id>/<id>.m4a     id = sha1("<voice>\\n<text>")[:12]  (audioTts.clipId)
     the list        -> recorded.js   (base64 of the sorted ids, 6 bytes each)
   Which master each served file was made from is kept in <kokoro out dir>/encoded.json (size + mtime of the WAV).
     --adopt    the audio folder is already up to date with the masters (made by the old, full encoder): record that
                without encoding anything. Used once, on 2026-12-14.
     --dry-run  say what would be encoded and deleted, change nothing.
   Files in w2/ and s/ that no text asks for any more are deleted by name (listed first) — there is no rsync --delete.
   Each clip: one gain per voice (+4.5 dB for both since 2026-12-14: Heart words sit at about -17.4 dBFS RMS, the level
   of the word files they replaced; no per-clip levelling: a soft word stays soft), peaks held under -1 dBFS, silence
   trimmed to 30 ms before and 100 ms after, short fades, AAC-LC 32 kbps mono 24 kHz, the container's padding removed."""
import base64, glob, hashlib, json, os, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from m4a_tight import tight

args = [a for a in sys.argv[1:] if not a.startswith("--")]
def opt(name, default):
    return float(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default
texts, kdir, audio, index_js = args[0], args[1], args[2], args[3]
GAIN = {"normal": 10 ** (opt("--gain-normal", 4.5) / 20), "second": 10 ** (opt("--gain-second", 4.5) / 20)}
# the series' other two voices (v7.4). Measured on the first batch (speech-active RMS): Fenrir is 3.4 dB louder than
# Heart, Bella 1.3 dB — so they get less gain, and the four speakers of a scene sit at one level.
GAIN["third"] = 10 ** (opt("--gain-third", 1.0) / 20)
GAIN["fourth"] = 10 ** (opt("--gain-fourth", 3.0) / 20)
ADOPT, DRY = "--adopt" in sys.argv, "--dry-run" in sys.argv
SR = 24000; TH = 10 ** (-45 / 20); LIM = 10 ** (-1 / 20)
def clip_id(voice, text): return hashlib.sha1((voice + "\n" + text).encode("utf-8")).hexdigest()[:12]

master = {}   # (voice, trimmed text) -> master id (the newest recording of it)
when = {}
for f in sorted(glob.glob(os.path.join(kdir, "log-*.jsonl"))):
    for line in open(f, encoding="utf-8"):
        r = json.loads(line); k = (r["voice"], r["text"].strip())
        if k not in master or r.get("t", 0) >= when[k]: master[k] = r["id"]; when[k] = r.get("t", 0)
items = json.load(open(texts, encoding="utf-8"))
jobs, ids, missing = [], set(), []
for e in items:
    m = master.get((e["voice"], e["text"]))
    if e.get("word"):
        t = e["text"]
        if t.isascii() and t.isalpha() and t.islower():
            if m: jobs.append((m, e["voice"], os.path.join("w2", t + ".m4a")))
            else: missing.append(t)
        continue   # "Great." plays great.m4a: nothing of its own
    if not m: missing.append(e["text"]); continue
    i = clip_id(e["voice"], e["text"])
    assert i not in ids, "two texts, one id: " + i
    ids.add(i)
    jobs.append((m, e["voice"], os.path.join("s", i[:2], i + ".m4a")))
assert not missing, "not recorded yet: %d, e.g. %s" % (len(missing), missing[:5])

book_path = os.path.join(kdir, "encoded.json")
book = json.load(open(book_path)) if os.path.exists(book_path) else {}
def sig(m):
    st = os.stat(os.path.join(kdir, "wav", m + ".wav")); return "%s:%d:%d" % (m, st.st_size, st.st_mtime_ns)
todo = []
for m, voice, rel in jobs:
    s = sig(m)
    have = os.path.exists(os.path.join(audio, rel))
    if ADOPT and have and rel not in book: book[rel] = s; continue
    if have and book.get(rel) == s: continue
    todo.append((m, voice, rel, s))
wanted = {rel for _, _, rel in jobs}
stale = []
for sub in ("w2", "s"):
    for root, _, files in os.walk(os.path.join(audio, sub)):
        for f in files:
            rel = os.path.relpath(os.path.join(root, f), audio)
            if f.endswith(".m4a") and rel not in wanted: stale.append(rel)
print("texts: %d clips wanted | to encode: %d | already there: %d | no longer wanted: %d" % (len(jobs), len(todo), len(jobs) - len(todo), len(stale)))
for rel in stale[:20]: print("   delete", rel)
if DRY: sys.exit(0)

tmp = tempfile.mkdtemp(prefix="ngsl-enc-")
def one(job):
    m, voice, rel, s = job
    dest = os.path.join(audio, rel); os.makedirs(os.path.dirname(dest), exist_ok=True)
    a, sr = sf.read(os.path.join(kdir, "wav", m + ".wav"), dtype="float32")
    assert sr == SR and a.ndim == 1
    a = a * GAIN[voice]
    loud = np.where(np.abs(a) > TH)[0]
    if len(loud): a = a[max(0, loud[0] - int(0.03 * SR)): loud[-1] + int(0.10 * SR)]
    peak = float(np.max(np.abs(a))) if len(a) else 0.0
    if peak > LIM: a = a * (LIM / peak)
    fi, fo = int(0.005 * SR), int(0.02 * SR)
    if len(a) > fi + fo:
        a[:fi] *= np.linspace(0, 1, fi, dtype=np.float32); a[-fo:] *= np.linspace(1, 0, fo, dtype=np.float32)
    w = os.path.join(tmp, m + voice + ".wav"); x = os.path.join(tmp, m + voice + ".m4a")
    sf.write(w, a, SR, subtype="PCM_16")
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac@24000", "-b", "32000", "-c", "1", w, x], check=True, capture_output=True)
    data = tight(open(x, "rb").read())
    open(dest, "wb").write(data)
    os.remove(w); os.remove(x)
    return rel, s, len(data), len(a) / SR

with ThreadPoolExecutor(max_workers=10) as ex: res = list(ex.map(one, todo))
for rel, s, _, _ in res: book[rel] = s
for rel in stale:
    os.remove(os.path.join(audio, rel)); book.pop(rel, None)
for rel in [r for r in book if r not in wanted]: book.pop(rel, None)
json.dump(book, open(book_path, "w"))
blob = b"".join(bytes.fromhex(i) for i in sorted(ids))
new_index = ("/**\n * Generated by tools/voice/encode_all.py — do not edit.\n * Which sentences are recorded (public/audio/s/): the clip ids (lib/audioTts.clipId), sorted,\n"
             " * six bytes each, base64. %d clips.\n */\nexport default '%s'\n" % (len(ids), base64.b64encode(blob).decode("ascii")))
if not os.path.exists(index_js) or open(index_js, encoding="utf-8").read() != new_index: open(index_js, "w", encoding="utf-8").write(new_index)
print("encoded %d clips (%.1f MB, %.1f min of speech), deleted %d; index lists %d sentences" % (len(res), sum(r[2] for r in res) / 1e6, sum(r[3] for r in res) / 60, len(stale), len(ids)))
