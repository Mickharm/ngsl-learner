"""Listen back to every recorded clip with Whisper and list the ones whose words do not come back as written.
   (The person running this cannot hear; this is the stand-in. It cannot tell read /rid/ from /rɛd/ — that is
   what heteronyms.py and the overrides are for — but it does catch dropped, garbled or invented words.)
   python check_all.py <kokoro out dir> <out jsonl> [--carrier | --sentences] [--limit N]
     --carrier    only the texts recorded with the carrier (no full stop at their end: words, phrases)
     --sentences  only the others
   Resumable: clips already in the out file are skipped. A clip recorded twice is checked as it is now.
   Single words come back wrong about one time in eleven whatever is done (be/b, see/C, buy/bye): read those by eye."""
import glob, json, os, re, sys
import numpy as np
import soundfile as sf
import torch
from scipy.signal import resample_poly
from transformers import pipeline

kdir, outp = sys.argv[1], sys.argv[2]
limit = int(sys.argv[sys.argv.index("--limit") + 1]) if "--limit" in sys.argv else None
latest = {}
for f in sorted(glob.glob(os.path.join(kdir, "log-*.jsonl"))):
    for l in open(f, encoding="utf-8"):
        r = json.loads(l)
        if r["id"] not in latest or r.get("t", 0) >= latest[r["id"]].get("t", 0): latest[r["id"]] = r   # the newest recording of a clip
rows = list(latest.values())
if "--carrier" in sys.argv: rows = [r for r in rows if r.get("carrier")]
if "--sentences" in sys.argv: rows = [r for r in rows if not r.get("carrier")]
done = set()
if os.path.exists(outp):
    for l in open(outp, encoding="utf-8"):
        try: done.add(json.loads(l)["id"])
        except Exception: pass
rows = [r for r in rows if r["id"] not in done]
if limit: rows = rows[::max(1, len(rows) // limit)][:limit]
asr = pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", device="mps" if torch.backends.mps.is_available() else "cpu", torch_dtype=torch.float16)
norm = asr.tokenizer.normalize
def spoken(r):   # what was said, without the pronunciation markup
    return re.sub(r"\[([^\]]+)\]\(/[^)]*/\)", r"\1", r["say"])
def load(i):
    a, sr = sf.read(os.path.join(kdir, "wav", i + ".wav"), dtype="float32")
    return {"raw": resample_poly(a, 2, 3).astype(np.float32), "sampling_rate": 16000}
out = open(outp, "a", encoding="utf-8")
B = 24; bad = 0
for o in range(0, len(rows), B):
    part = rows[o:o + B]
    hyp = asr([load(r["id"]) for r in part], batch_size=B, generate_kwargs={"language": "en", "task": "transcribe", "max_new_tokens": 48})
    for r, h in zip(part, hyp):
        heard = h["text"].strip()
        ok = norm(heard) == norm(spoken(r))
        bad += not ok
        out.write(json.dumps({"id": r["id"], "voice": r["voice"], "text": r["text"], "heard": heard, "ok": ok}, ensure_ascii=False) + "\n")
    if (o // B) % 20 == 0: out.flush(); print("%d/%d  differ so far: %d" % (o + len(part), len(rows), bad), flush=True)
out.close()
print("done: %d clips, %d differ" % (len(rows), bad))
