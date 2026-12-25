"""What Kokoro is told to say where its own reading plan was wrong (found by reading scripts/heteronyms.py and
   headword_check.py output, 2026-12-14). The app's lookup key stays the original text; only the wording handed to
   the model changes. [word](/phonemes/) pins one word's pronunciation (misaki notation).
   python build_overrides.py <texts.json> <out overrides.json>"""
import json, re, sys
items = json.load(open(sys.argv[1], encoding="utf-8"))
texts = {e["text"] for e in items}
out = {}
def pin(text, word, ipa):
    assert text in texts, "not in the app's texts: " + text
    src = out.get(text, text)
    new, n = re.subn(r"(?<![\w\[])%s(?![\w\]])" % re.escape(word), "[%s](/%s/)" % (word, ipa), src, count=1)
    assert n == 1, (text, word)
    out[text] = new
def say(text, spoken):
    assert text in texts, "not in the app's texts: " + text
    out[text] = spoken

# --- single words: the pronunciation of the meaning the dictionary teaches first (its own IPA) ---
for w, ipa in {"use": "jˈuz", "live": "lˈɪv", "close": "klˈOz", "increase": "ɪnkɹˈis", "decrease": "dəkɹˈis",
               "associate": "əsˈOsiˌAt", "separate": "sˈɛpəɹˌAt", "estimate": "ˈɛstəmˌAt", "object": "ˈɑbʤəkt",
               "conduct": "kəndˈʌkt", "progress": "pɹˈɑɡɹəs", "tear": "tˈɛɹ", "export": "ɪkspˈɔɹt",
               "graduate": "ɡɹˈæʤʊˌAt", "permit": "pəɹmˈɪt", "protest": "pɹətˈɛst", "excuse": "ɪkskjˈus",
               "update": "ˌʌpdˈAt", "attribute": "ətɹˈɪbjˌut", "supplement": "sˈʌpləmənt",
               "advertisement": "ˌædvəɹtˈIzmənt", "inquiry": "ɪnkwˈIəɹi", "database": "dˈATəbˌAs"}.items():
    pin(w, w, ipa)

# --- noun / verb / adjective told apart wrongly inside a sentence or phrase ---
pin("produce section", "produce", "pɹˈOdˌus"); pin("mass produce", "produce", "pɹədˈus")
pin("Metals contract when they get cold.", "contract", "kəntɹˈækt")
pin("conduct research", "conduct", "kəndˈʌkt")
pin("contrast with", "contrast", "kəntɹˈæst")
pin("increase in", "increase", "ˈɪnkɹˌis")
pin("decrease by 10 percent", "decrease", "dəkɹˈis")
pin("import from", "import", "ɪmpˈɔɹt"); pin("import goods", "import", "ɪmpˈɔɹt")
pin("The factory imports raw materials every month.", "imports", "ɪmpˈɔɹts")
pin("Taiwan will export more high quality fruit this year.", "export", "ɪkspˈɔɹt"); pin("export to", "export", "ɪkspˈɔɹt")
pin("The company exports electronic parts to many countries.", "exports", "ɪkspˈɔɹts")
pin("The country exports many agricultural products.", "exports", "ɪkspˈɔɹts")
pin("Students will protest the new campus policy today.", "protest", "pɹətˈɛst")
pin("Workers gathered to protest against low wages.", "protest", "pɹətˈɛst"); pin("protest against", "protest", "pɹətˈɛst")
pin("transport goods", "transport", "tɹænspˈɔɹt")
pin("feel content with", "content", "kəntˈɛnt")
pin("Add two drops of vanilla extract to the cake.", "extract", "ˈɛkstɹˌækt")
pin("We must follow the company refund policy.", "refund", "ɹˈifˌʌnd")
pin("upset stomach", "upset", "ˌʌpsˈɛt")
pin("There is a tear in my pants.", "tear", "tˈɛɹ")
for t in ("He will update his resume today.", "Please attach your resume to the application.",
          "Please send your resume to the above address.", "She has an impressive resume."):
    pin(t, "resume", "ɹˈɛzəmˌA")
pin("Close that window on your computer screen.", "Close", "klˈOz")
pin("Have you read the most recent report?", "read", "ɹˈɛd")
pin("Few young people read newspapers nowadays.", "read", "ɹˈid")
pin("The more you read the more you learn", "read", "ɹˈid")
for t in ("read a book", "read a newspaper", "read a poem", "read aloud", "read an article", "read poetry"):
    pin(t, "read", "ɹˈid")
for t in sorted(texts):
    if re.search(r"\bTOEIC\b", t): pin(t, "TOEIC", "tˈOɪk")

# --- found when the carrier went in (gen_full_kokoro.py: a text with no full stop is spoken as "<text>. Okay.") ---
# 1. with ". Okay." after it, a lone word is tagged differently and nine verbs came out as nouns
for w, ipa in {"invite": "ɪnvˈIt", "recall": "ɹəkˈɔl", "suspect": "səspˈɛkt", "consist": "kənsˈɪst", "transform": "tɹænsfˈɔɹm",
               "impress": "ɪmpɹˈɛs", "situate": "sˈɪʧəwˌAt", "rewrite": "ɹiɹˈIt", "reuse": "ɹijˈuz",
               # "a" by itself: the dictionary prints the weak form /ə/, but a lone schwa is a grunt ("and"? "at"?): the name of the word
               "a": "ˈA"}.items():
    pin(w, w, ipa)
pin("roughly estimate", "estimate", "ˈɛstəmˌAt"); pin("such a", "a", "ɐ")
# 2. the comparison also showed three things the first plan had wrong all along
pin("consist of", "consist", "kənsˈɪst")          # was CON-sist
pin("IT specialist", "IT", "ˌItˈi")               # was the pronoun "it"
for t in sorted(texts):                           # "replace A with B": the letter, not the article
    if re.search(r"\bA (and|to|as|with|for|of) B\b", t): pin(t, "A", "ˈA")

# --- found by listening back (check_all.py / repair_variants.py) ---
for t in sorted(texts):
    if re.search(r"\bHsinchu\b", t): pin(t, "Hsinchu", "ʃˈɪnʧu")            # was spelled out: "H. Sinchu"
    if re.search(r"\b(sb|sth)\b", t):                                         # dictionary shorthand, read letter by letter
        say(t, re.sub(r"\bsth\b", "something", re.sub(r"\bsb\b", "somebody", out.get(t, t))))

# --- numbers the way people say them ---
say("The new store will open on March 3.", "The new store will open on March third.")
say("My flight is on June 21.", "My flight is on June twenty-first.")
say("Please dial extension 204 for customer service.", "Please dial extension two oh four for customer service.")
say("The meeting will be in room 302.", "The meeting will be in room three oh two.")
say("I'm in room 805.", "I'm in room eight oh five.")
say("You're in room 512. Do you have any questions?", "You're in room five twelve. Do you have any questions?")
say("Ken was standing at the station at 7:40.", "Ken was standing at the station at seven forty.")
say('"Don\'t worry. Two other people are late too, so we will start at 9:30."', '"Don\'t worry. Two other people are late too, so we will start at nine thirty."')
say("The next train leaves at 10:15.", "The next train leaves at ten fifteen.")
say("How do you read 6:05?", "How do you read six oh five?")
say("My name is Chen. My number is 0912-345-678.", "My name is Chen. My number is oh nine one two, three four five, six seven eight.")
say("My number is 0912-345-678.", "My number is oh nine one two, three four five, six seven eight.")
say("there is / there are", "there is, there are")

# --- v7.3.0, the 18 new stories: found by listening back (Whisper, then the phoneme recogniser confirmed both) ---
# "Leo! I …": the name lost its second vowel before the next word's vowel (heard as "Leif, I"); a stress mark on it keeps it
pin('"Leo! I nearly closed the door on you!"', "Leo", "lˈiˌO")
# "impressed me": the -ed was not sounded before the m (heard as "impress me" — and impress is the story's target word)
say('"You impressed me, Kate. I just hope I never join your list of worst bosses."', '"You impressed, me, Kate. I just hope I never join your list of worst bosses."')
# --- v7.4.0, the series and the songs: found by reading the plan and by listening back ---
say("Uh-oh. Did your office run out of coffee?", "Uh, oh. Did your office run out of coffee?")   # as one word it came out "Ato" / "oh oh"
pin("O'er the fields we go", "O'er", "ˈɔɹ")                        # the old contraction of "over" (Jingle Bells)
pin("You did what?", "what", "wˈʌt")                               # stressed: surprise, not a plain question
for t in sorted(texts):                                            # "get used to": used is /juːst/, not /juːzd/
    if "get used to" in t: say(t, out.get(t, t).replace("get used to", "get [used](/jˈust/) to"))
# --- v7.4.1, the series' third batch (d17–d24): found by reading the plan ---
pin("Perfect small talk. Lin would be proud.", "Perfect", "pˈɜɹfəkt")   # at the start of a sentence it was taken for the verb (per-FECT)
# ... and by listening back (Whisper, the phoneme recogniser confirmed):
say("Kai! You opened with the third sentence!", "Kai! . You opened with the third sentence!")   # no pause after the name: heard as "Caillou opened"
pin("I got this shirt in Taipei.", "this", "ðˈɪs")              # unstressed, its s ran into "shirt": heard as "the shirt"
pin("She talks fast, and you didn't pause it once.", "it", "ˈɪt")   # unstressed it was /ət/: heard as "pause at once"
# --- v9.0, the lessons' sentences with the answer in them: found by reading the plan ---
pin("I often read the news on the train to work.", "read", "ɹˈid")          # a habit, not yesterday
pin("After many years here, I am used to driving on the left.", "used", "jˈust")
say("If she leaves right now, she will catch the 8:30 train.", "If she leaves right now, she will catch the eight thirty train.")
say("The train leaves at 10:30. That is half past ten.", "The train leaves at ten thirty. That is half past ten.")
say("We have lunch at 12:00 p.m.", "We have lunch at twelve p.m.")
say("The party ended after midnight, at 12:30 a.m.", "The party ended after midnight, at twelve thirty a.m.")
# ... and by listening back (Whisper):
pin("It is not easy to find a good apartment in this city.", "this", "ðˈɪs")   # weak, it ran into "city": heard as "the city"
say("I moved to this city when I was ten years old.", "I moved to, [this](/ðˈɪs/) city, when I was ten years old.")
say("On Friday, Ruth took the form and the doctor's letter back to the branch.", "On Friday, Ruth took the form and the doctor's letter, back to the branch.")   # "led her back"
# --- v9.0, the listening clips: made for people who understand two words in ten ---
say("I watched movies all weekend.", "I [watched](/wˈɑʧt/), movies all weekend.")   # the -ed was gone
say("Kai, I need to call my wife.", "Kai! I need to call my wife.")                  # a name, then a breath
say("Kai, which train goes to the market?", "Kai, . Which train goes to the market?")
say("Emma, we're five hours early!", "Emma, . We're five hours early!")
for e in items:                                                    # two sentences: a clear pause between them (gen_full_kokoro.py plain)
    if "clip" in e["src"]:
        t = out.get(e["text"], e["text"])
        cut = re.sub(r"(?<=[a-z0-9][.?!]) (?=[A-Z])", "\n", t) if e["text"] == t else t
        if cut != t: out[e["text"]] = cut
json.dump(out, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "overrides")
