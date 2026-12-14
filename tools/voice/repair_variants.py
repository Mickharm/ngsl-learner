"""For the clips the listen-back check could not confirm: try the other ways of saying the same text and keep one
   that Whisper hears as written — in this order: carrier "Okay", carrier "Ten", the text with a full stop, the text
   as it is. A clip none of them fixes keeps what it has (most of those are homophones: be/b, sail/sale) and is
   listed for reading by eye.
   python repair_variants.py <texts.json> <kokoro out dir> <overrides.json> <asr jsonl> <report json>"""
import glob, hashlib, json, os, re, sys, time
import numpy as np, soundfile as sf, torch
torch.set_num_threads(8)
from scipy.signal import resample_poly
from transformers import pipeline as hf_pipeline
texts, kdir, ovp, asrp, outp = sys.argv[1:6]
sys.argv = [sys.argv[0], texts, kdir, "0", "1", ovp, "--g2p-only"]      # borrow gen_full_kokoro's functions without recording
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gen_full_kokoro.py"), encoding="utf-8").read()
head = src[: src.index("items = json.load(open(src")]
ns = {}
exec(compile(head.replace('g2p_only = "--g2p-only" in sys.argv', "g2p_only = False"), "gen_head", "exec"), ns)
from kokoro import KPipeline
ns["pipe"] = KPipeline(lang_code="a", repo_id="hexgrad/Kokoro-82M")
plain, carried, TYPO, VOICE, SR = ns["plain"], ns["carried"], ns["TYPO"], ns["VOICE"], ns["SR"]
overrides = json.load(open(ovp, encoding="utf-8"))
asr = hf_pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo", device="mps", torch_dtype=torch.float16)
norm = asr.tokenizer.normalize
unmark = lambda s: re.sub(r"\[([^\]]+)\]\(/[^)]*/\)", r"\1", s)
def hear(a):
    return asr({"raw": resample_poly(a, 2, 3).astype(np.float32), "sampling_rate": 16000}, generate_kwargs={"language": "en", "task": "transcribe", "max_new_tokens": 48})["text"].strip()
bad = [r for r in map(json.loads, open(asrp, encoding="utf-8")) if not r["ok"]]
report = {"fixed": [], "kept": []}
log = open(os.path.join(kdir, "log-repair.jsonl"), "a", encoding="utf-8")
for n, r in enumerate(bad):
    say = overrides.get(r["text"], r["text"]).translate(TYPO); want = norm(unmark(say)); voice = r["voice"]
    tried = []
    def variants():
        for c in ("Okay", "Ten"):
            v = carried(say, voice, c)
            if v and v[3] >= 15.0: yield c, v[0], v[1], round(v[2], 1), round(v[3])
        a, ph = plain(say.rstrip(" ,;:") + ".", voice); yield "stop", a, ph, None, None
        a, ph = plain(say, voice); yield False, a, ph, None, None
    done = False
    for name, a, ph, db, pause in variants():
        heard = hear(a); tried.append([str(name), heard])
        if norm(heard) == want:
            sf.write(os.path.join(kdir, "wav", r["id"] + ".wav"), a, SR, subtype="PCM_16")
            log.write(json.dumps({"id": r["id"], "voice": voice, "text": r["text"], "say": say, "ph": ph, "secs": round(len(a) / SR, 3), "carrier": name,
                                  "cut_db": db, "pause_ms": pause, "t": round(time.time(), 1), "repair": True}, ensure_ascii=False) + "\n")
            report["fixed"].append({"text": r["text"], "was": r["heard"], "with": str(name)}); done = True; break
    if not done: report["kept"].append({"text": r["text"], "was": r["heard"], "tried": tried})
    if n % 25 == 0: log.flush(); print("%d/%d  fixed %d  kept %d" % (n + 1, len(bad), len(report["fixed"]), len(report["kept"])), flush=True)
log.close()
json.dump(report, open(outp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("done: fixed %d, kept %d" % (len(report["fixed"]), len(report["kept"])))
