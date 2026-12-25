"""
Pipecat-Inspired Bidirectional Voice Frame Pipeline with Dynamic Human-Like Interview.

Architecture:
  Client Audio (16kHz WAV)
    -> SpeechToTextProcessor (speech_recognition)
    -> DynamicHumanInterviewer:
         * Primary: Gemini Live-style dynamic LLM turn generator (gemini-2.5-flash / groq / openai)
                    tracking live context slots & avoiding any repetition
         * Fallback: Rich adaptive slot-based human composer (weaves user's exact words/numbers/people,
                     skips already-answered slots, rotates conversational angles & openers)
         * Deep ML Emotion Reveal (combined transcript -> custom TF-IDF + LogisticRegression model)
         * Explicit consent -> full DecisionSupportEngine + Hybrid LLM tailored dossier
    -> NeuralTTSProcessor (edge-tts studio voice, rate=+14%)
    -> VoiceResponseFrame (early text caption + MP3 audio stream)
"""

from typing import Dict, Any, List, Optional, Tuple
from dataclasses import dataclass, field
import asyncio
import base64
import io
import os
import random
import re
import time
import speech_recognition as sr  # type: ignore

from backend.services.conversation_service import ConversationService


def _clean_text_for_speech(text: str) -> str:
    """Strips markdown syntax and caps length so neural TTS starts speaking fast."""
    if not text:
        return ""
    cleaned = re.sub(r"[*_`#>]+", "", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) > 380:
        cut = cleaned[:380].rsplit(".", 1)[0]
        cleaned = (cut + ".") if len(cut) > 70 else cleaned[:380]
    return cleaned


@dataclass
class VoiceTurnFrame:
    """Input frame representing one finalized spoken utterance from the client."""
    text: str
    messages: List[Dict[str, str]] = field(default_factory=list)
    session_id: Optional[str] = None
    voice: Optional[str] = None
    enable_tts: bool = True
    force_analyze: bool = False


@dataclass
class VoiceResponseFrame:
    """Output frame emitted back over WebSocket to drive the live orb + audio playback."""
    session_id: str
    reply_text: str
    emotion_analysis: Optional[Dict[str, Any]]
    intent: str
    decision_detected: bool
    analysis: Optional[Dict[str, Any]]
    response_source: str
    llm_model: Optional[str]
    audio_base64: Optional[str] = None
    audio_mime: str = "audio/mpeg"
    tts_engine: str = "browser_fallback"
    latency_ms: int = 0
    interview_phase: str = "opening"
    interview_step: int = 0
    interview_total: int = 5

    def to_payload(self) -> Dict[str, Any]:
        return {
            "type": "response",
            "session_id": self.session_id,
            "message": self.reply_text,
            "emotion_analysis": self.emotion_analysis,
            "intent": self.intent,
            "decision_detected": self.decision_detected,
            "analysis": self.analysis,
            "response_source": self.response_source,
            "llm_model": self.llm_model,
            "audio_base64": self.audio_base64,
            "audio_mime": self.audio_mime,
            "tts_engine": self.tts_engine,
            "latency_ms": self.latency_ms,
            "interview_phase": self.interview_phase,
            "interview_step": self.interview_step,
            "interview_total": self.interview_total,
        }


class InterviewSessionState:
    """Tracks live dynamic context for one natural human-like voice call."""

    def __init__(self):
        self.phase: str = "opening"
        self.user_answers: List[str] = []
        self.ai_replies: List[str] = []
        self.asked_questions: List[str] = []
        self.used_openers: List[str] = []
        self.used_angles: List[str] = []
        self.last_greeting: str = ""
        self.last_emotion_analysis: Optional[Dict[str, Any]] = None
        self.domain: str = "general"
        self.turn_count: int = 0

    def reset(self):
        prev_greet = self.last_greeting
        self.phase = "opening"
        self.user_answers = []
        self.ai_replies = []
        self.asked_questions = []
        self.used_openers = []
        self.used_angles = []
        self.last_greeting = prev_greet
        self.last_emotion_analysis = None
        self.domain = "general"
        self.turn_count = 0


class SpeechToTextProcessor:
    """Backend STT stage turning browser-streamed 16kHz WAV audio into text."""

    def __init__(self):
        self.recognizer = sr.Recognizer()
        self.recognizer.energy_threshold = 170
        self.recognizer.dynamic_energy_threshold = True

    def transcribe_wav_bytes(self, wav_bytes: bytes, language: str = "en-IN") -> Optional[str]:
        if not wav_bytes or len(wav_bytes) < 900:
            return None
        try:
            with sr.AudioFile(io.BytesIO(wav_bytes)) as source:
                audio_data = self.recognizer.record(source)
        except Exception as exc:
            print(f"[SpeechToTextProcessor] Invalid WAV audio: {exc}")
            return None

        langs_to_try = [language]
        if language != "en-IN":
            langs_to_try.append("en-IN")
        for lang in langs_to_try:
            try:
                text = self.recognizer.recognize_google(audio_data, language=lang)
                if text and text.strip():
                    return text.strip()
            except sr.UnknownValueError:
                return None
            except Exception as exc:
                print(f"[SpeechToTextProcessor] STT error ({lang}): {exc}")
                continue
        return None


class NeuralTTSProcessor:
    """Streams studio neural voice audio via edge-tts (zero paid API keys required)."""

    AVAILABLE_VOICES = {
        "neerja": "en-IN-NeerjaNeural",
        "prabhat": "en-IN-PrabhatNeural",
        "swara": "hi-IN-SwaraNeural",
        "madhur": "hi-IN-MadhurNeural",
    }

    def __init__(self):
        self.default_voice = os.environ.get("VOICE_NAME", "en-IN-NeerjaNeural")
        self._edge_tts = None
        try:
            import edge_tts  # type: ignore
            self._edge_tts = edge_tts
        except ImportError:
            self._edge_tts = None

    @property
    def is_available(self) -> bool:
        return self._edge_tts is not None

    def resolve_voice(self, requested: Optional[str] = None) -> str:
        if not requested:
            return self.default_voice
        key = requested.strip().lower()
        return self.AVAILABLE_VOICES.get(key, requested if "Neural" in requested else self.default_voice)

    async def synthesize_bytes(self, text: str, voice: Optional[str] = None) -> Optional[bytes]:
        if not self._edge_tts:
            return None
        spoken = _clean_text_for_speech(text)
        if not spoken:
            return None
        voice_id = self.resolve_voice(voice)
        try:
            communicate = self._edge_tts.Communicate(spoken, voice=voice_id, rate="+14%")
            chunks = bytearray()
            async for chunk in communicate.stream():
                if chunk.get("type") == "audio":
                    chunks.extend(chunk["data"])
            return bytes(chunks) if chunks else None
        except Exception as exc:
            print(f"[NeuralTTSProcessor] Fallback to browser TTS ({exc})")
            return None


def _is_affirmative(text: str) -> bool:
    t = text.lower().strip()
    return bool(re.search(r"\b(yes|yeah|yep|sure|okay|ok|haan|ha|han|batao|bata|please|definitely|zaroor|bilkul|go ahead|tell me|karo|dedo|chahiye)\b", t))


def _is_negative(text: str) -> bool:
    t = text.lower().strip()
    return bool(re.search(r"\b(no|nope|nahi|nhi|nah|not now|later|baad me|bas sunna|don't|dont|mat batao|no thanks)\b", t))


def _is_skip_to_decision(text: str) -> bool:
    t = text.lower().strip()
    return bool(re.search(r"(skip|seedha decision|direct decision|give me the decision|abhi decision|decision batao|just tell me what to do)", t))


def _is_greeting_only(text: str) -> bool:
    t = re.sub(r"[^a-z\s]", "", text.lower()).strip()
    return t in {"hi", "hello", "hey", "hii", "namaste", "good morning", "good evening", "good afternoon", "hello there", "hi there"}


# Natural, varied openings so every voice call feels like picking up a real call
OPENING_GREETINGS_EN = [
    "Hey! I'm right here. Kaisa chal raha hai aaj — sab theek ya kuch dimaag mein ghoom raha hai?",
    "Hi! Good to hear you. Batao, aaj kya scene hai?",
    "Hey yaar, main sun raha hoon. Kuch hua hai kya aaj?",
    "Hey! Take a breath — what's on your mind right now?",
    "Hii! Bolo, koi tension chal rahi hai ya bas thoda vent karna hai?",
    "Hey! Ready whenever you are. Kahan se shuru karein aaj?",
]

OPENING_GREETINGS_HI = [
    "Hey, main yahin hoon. Batao, aaj sab theek hai ya kuch hua hai?",
    "Haan bolo yaar, kya chal raha hai dimaag mein?",
    "Namaste! Khul kar batao — aaj kaisa feel ho raha hai?",
    "Main sun raha hoon — koi baat pareshan kar rahi hai kya?",
    "Arre hey! Batao, kya scene hai aaj?",
]


DOMAIN_KEYWORDS = {
    "exam_study": ["exam", "test", "syllabus", "paper", "college", "school", "marks", "grade", "fail", "padh", "padhai", "assignment", "viva", "revision", "semester", "result"],
    "career_job": ["job", "offer", "salary", "package", "career", "switch", "resign", "interview", "promotion", "placement", "internship", "company", "startup", "ctc", "mnc"],
    "relationship_family": ["breakup", "girlfriend", "boyfriend", "gf", "bf", "love", "partner", "marriage", "shaadi", "parents", "papa", "mummy", "mom", "dad", "family", "ghar", "miss", "ex"],
    "workplace_team": ["boss", "manager", "teammate", "colleague", "office", "credit", "client", "politics", "fired", "ignored", "meeting", "team", "workplace"],
    "friendship_conflict": ["friend", "dost", "fight", "jhagda", "betray", "argue", "argument", "trust", "group", "hangout", "party", "trip"],
    "money_budget": ["money", "rs", "rupees", "budget", "loan", "debt", "rent", "afford", "expense", "paisa", "kharcha", "savings", "emi"],
    "coding_burnout": ["code", "coding", "bug", "deploy", "server", "crash", "error", "laptop", "hackathon", "burnout", "exhausted", "thak", "sleep", "neend", "all-nighter", "tired"],
}

PEOPLE_TERMS = [
    "papa", "mummy", "mom", "dad", "parents", "family", "ghar", "bhai", "behen", "brother", "sister",
    "girlfriend", "boyfriend", "gf", "bf", "partner", "wife", "husband", "ex",
    "boss", "manager", "senior", "mentor", "teammate", "colleague", "client", "teacher", "professor", "sir",
    "friend", "dost", "bestie", "friends", "doston", "group",
]

EMOTION_TERMS = [
    "panic", "stress", "stressed", "tension", "darr", "dar", "fear", "scared", "afraid", "anxious", "anxiety",
    "nervous", "worried", "chinta", "confused", "confuse", "stuck", "blank",
    "angry", "gussa", "frustrat", "irritat", "annoyed", "unfair", "hurt", "dukh", "sad", "cry", "rona",
    "akela", "lonely", "guilt", "regret", "heartbreak", "fried", "burnout", "overwhelm", "hopeless",
    "happy", "khush", "excited", "confident", "proud", "calm", "peace",
]

TIME_STAKES_TERMS = [
    "kal", "tomorrow", "tonight", "aaj", "today", "subah", "morning", "shaam", "evening", "raat", "night",
    "deadline", "urgent", "turant", "immediately", "monday", "tuesday", "wednesday", "thursday", "friday",
    "saturday", "sunday", "week", "month", "final", "major", "demo", "paper", "baje", "left", "bacha", "bache",
    "hours", "hrs", "ghante", "minutes", "mins", "fail", "risk", "stakes", "important", "last date",
]

ENERGY_TERMS = [
    "thak", "tired", "exhausted", "sleep", "neend", "sleepy", "drained", "fried", "headache",
    "low energy", "burnout", "all-nighter", "raat bhar", "so jau", "rest", "break", "fresh", "focus",
    "aankhein", "lagatar", "continuous", "ghante se", "hours straight",
]


def _detect_domain(all_user_text: str, current_domain: str = "general") -> str:
    low = all_user_text.lower()
    best_domain = current_domain
    best_score = 0
    for dom, kws in DOMAIN_KEYWORDS.items():
        score = sum(1 for kw in kws if re.search(r"(?<!\w)" + re.escape(kw) + r"(?!\w)", low))
        if score > best_score:
            best_score = score
            best_domain = dom
    return best_domain if best_score > 0 else current_domain


def _extract_anchor(latest_text: str) -> Dict[str, Optional[str]]:
    """Extracts exact concrete snippets from what the user JUST said so replies feel personal."""
    low = latest_text.lower()
    pct = re.search(r"\b(\d{1,3}%)", latest_text)
    hrs = re.search(r"\b(\d{1,2})\s*(?:hours|hrs|hr|ghante|ghanta)\s*(?:se|straight|continuous|ho\s+gaye)\b", low)
    money = re.search(r"(?:rs\.?|₹)\s*(\d[\d,]*)", low)
    time_at = re.search(r"\b(\d{1,2})\s*(?:am|pm|baje)\b", low)

    found_people = [p for p in PEOPLE_TERMS if re.search(r"\b" + re.escape(p) + r"\b", low)]
    found_emotions = [e for e in EMOTION_TERMS if e in low]

    return {
        "pct": pct.group(1) if pct else None,
        "hrs": f"{hrs.group(1)} ghante" if hrs else None,
        "money": f"Rs {money.group(1)}" if money else None,
        "time_at": time_at.group(0) if time_at else None,
        "person": found_people[0] if found_people else None,
        "emotion_word": found_emotions[0] if found_emotions else None,
    }


def _analyze_collected_slots(
    user_answers: List[str],
    live_emo: Optional[Dict[str, Any]],
) -> Tuple[Dict[str, Any], List[str]]:
    """Tracks which facts are already known so the bot never asks redundant questions."""
    combined = " ".join(user_answers)
    low = combined.lower()

    has_event = len(combined.split()) >= 6
    found_people = [p for p in PEOPLE_TERMS if re.search(r"\b" + re.escape(p) + r"\b", low)]
    found_emo_words = [e for e in EMOTION_TERMS if e in low]
    strong_ml_emo = bool(live_emo and live_emo.get("confidence", 0) >= 0.48 and live_emo.get("detected_emotion") != "Calm_Focused")
    has_emotion = bool(found_emo_words or strong_ml_emo)

    has_time = any(t in low for t in TIME_STAKES_TERMS) or bool(re.search(r"\b\d+\s*(?:am|pm|baje|hrs|hours|ghante|days|din)\b", low))
    has_energy = any(e in low for e in ENERGY_TERMS) or bool(re.search(r"\b\d+\s*(?:hours|hrs|ghante)\s*(?:se|straight|continuous)\b", low))
    has_options = bool(re.search(r"\b(ya|or|vs|versus|choose|option|options|decide|between|either|lean|confus)\b", low))
    has_numbers = re.findall(r"\b\d+(?:%|k|l)?\b", low)[:4]

    collected = {
        "event": combined[:180] if has_event else None,
        "emotion": (", ".join(found_emo_words[:2]) if found_emo_words else (live_emo.get("detected_emotion") if strong_ml_emo else None)),
        "people": ", ".join(dict.fromkeys(found_people[:3])) if found_people else None,
        "time_stakes": True if has_time else None,
        "energy": True if has_energy else None,
        "options": True if has_options else None,
        "numbers": ", ".join(has_numbers) if has_numbers else None,
    }

    missing = []
    if not has_event:
        missing.append("event")
    if not has_emotion:
        missing.append("emotion")
    if not has_time:
        missing.append("time_stakes")
    if not has_options:
        missing.append("options")
    if not has_energy:
        missing.append("energy")
    if not found_people and any(k in low for k in ("fight", "jhagda", "hurt", "office", "ghar", "breakup", "credit", "team")):
        missing.append("people")
    return collected, missing


# Rich human conversational composer pools (used whenever LLM API has a spike/cooldown/offline)
REFLECT_POOL: Dict[str, List[str]] = {
    "exam_study": [
        "Yaar exam ke pehle wala pressure dimaag ko double speed mein bhaga deta hai.",
        "Haan, aise last-minute syllabus scene mein panic aana ekdum normal hai.",
        "Sach mein, jab paper sar pe ho to har chapter bada lagta hai.",
        "Main relate kar pa raha hoon — us waqt bas saari cheezein ek saath aati lagti hain.",
    ],
    "career_job": [
        "Career wale calls hamesha tricky hote hain kyunki ek saath future aur safety dono dikhte hain.",
        "Right, job switch ya offer ka pressure alag hi level ka hota hai.",
        "Aise crossroads par thoda overthink hona banta hai.",
        "Yaar ye decision genuinely matter karta hai, to jaldbazi na karna smart hai.",
    ],
    "relationship_family": [
        "Apnon se judi cheezein seedha dil pe lagti hain, ignore karna impossible hota hai.",
        "Oof, jab family ya partner ke beech tension ho to mind kahin aur lagta hi nahi.",
        "Dil aur dimaag dono ek saath heavy ho jaate hain aisi baaton mein.",
        "Sach mein, kisi close insaan se disconnect feel hona kaafi hurt karta hai.",
    ],
    "workplace_team": [
        "Kaam pe jab effort ka value na mile ya unfair scene ho, gussa aana natural hai.",
        "Office/team wali politics dimaag ko andar se kha jaati hai.",
        "Haan yaar, aisi situation mein frustrated feel hona ekdum valid hai.",
    ],
    "friendship_conflict": [
        "Doston ke beech awkwardness ho jaaye to poora mood off ho jaata hai.",
        "Close bond mein trust ya misunderstanding sabse zyada chubhti hai.",
        "Aisi cheezein casually let go karna tough hota hai.",
    ],
    "money_budget": [
        "Paison ka tightness dimaag ke background mein hamesha noise bana ke rakhta hai.",
        "Budget aur pressure saath hon to chhota decision bhi bada lagta hai.",
        "Haan, financial clarity ke bina sukoon milna mushkil hai.",
    ],
    "coding_burnout": [
        "Lagatar screen aur bugs ke saamne baithe rehne se mind genuinely freeze ho jaata hai.",
        "Jab code cooperate na kare aur clock chal rahi ho, irritation peak pe hoti hai.",
        "Sach mein, itna debugging mind ko poori tarah drain kar deta hai.",
    ],
    "general": [
        "Haan yaar, sun ke lag raha hai aaj load thoda zyada hai.",
        "Fair enough — jab dimaag mein itna kuch ek saath chal raha ho to heavy lagta hai.",
        "Okay, picture thodi aur clear ho rahi hai.",
        "Right, main connect kar pa raha hoon tumhari baat se.",
        "Chalo ek-ek layer karke dekhte hain isko.",
    ],
}

SLOT_QUESTIONS: Dict[str, Dict[str, List[str]]] = {
    "event": {
        "general": [
            "Achha shuruat kahan se hui — exactly kya hua tha?",
            "Thoda aur open karke bataoge ki trigger point kya tha?",
            "Kya ye achanak aaj hua, ya kaafi dinon se build ho raha tha?",
            "Sabse pehle woh kaunsi baat thi jo dimaag mein atak gayi?",
            "Ek real friend ki tarah samjhna chahta hoon — poora scene kya hai?",
        ],
        "exam_study": [
            "Kaunsa subject hai aur exactly kaunse topics abhi tak touch nahi hue?",
            "Kitna part genuinely pakka hai aur kahan sabse zyada blank lag raha hai?",
            "Kya notes/PYQs ready hain ya bilkul scratch se dekhna padega?",
        ],
        "career_job": [
            "Donon ya current options mein sabse bada difference kya hai — growth, paisa, ya role?",
            "Kis exact cheez ne tumhe confused rakha hai is career move mein?",
            "Agar sirf dil ki sunte ho, to kaunsi taraf zyada khinchta hai?",
        ],
        "relationship_family": [
            "Aisi kaunsi exact line ya moment thi jo sabse zyada hurt kar gayi?",
            "Kya pehle bhi aisi baat hui thi ya is baar baat zyada badh gayi?",
            "Saamne wale ka side tumhe kya lag raha hai — woh kya soch rahe honge?",
        ],
        "coding_burnout": [
            "Kya exactly toot raha hai — logic bug, crash, ya bas backlog ka pahad?",
            "Ab tak kya-kya try kar chuke ho jo kaam nahi aaya?",
        ],
    },
    "emotion": {
        "general": [
            "Aur andar se sacchi batao, abhi sabse heavy feeling kya hai — darr, gussa, thakan ya kuch aur?",
            "Jab tum is baare mein sochte ho, mind mein pehla emotion kya aata hai?",
            "Zyada worry future ke outcome ki hai ya abhi jo chal raha hai usi se thak gaye ho?",
            "Ek word mein describe karna ho apna mood abhi, to kya bologe?",
            "Ye irritation hai, disappointment hai, ya bas overthinking ho rahi hai?",
        ],
        "exam_study": [
            "Sach batao — zyada darr fail hone ka hai, ya apne standards se kam marks ka?",
            "Abhi panic haavi hai ya bas brain fog/thakan feel ho rahi hai?",
        ],
        "relationship_family": [
            "Abhi dil mein zyada dukh hai, gussa hai, ya ye helplessness ki samjha nahi pa rahe?",
            "Kya tumhe zyada hurt is baat se hai ki baat hui, ya ki saamne wale ne suna nahi?",
        ],
    },
    "time_stakes": {
        "general": [
            "Isko lekar kitna time hai — koi hard deadline hai ya thoda saans le sakte ho?",
            "Agar is cheez par agle 24 ghante kuch na karo, to kitna bada farak padega?",
            "Ismein sabse bada stake ya risk kya hai tumhare hisaab se?",
            "Ye call kitni urgent hai — abhi decide karna zaroori hai ya kal tak ruk sakte ho?",
            "Timing ke hisaab se kab tak clear answer chahiye?",
        ],
        "exam_study": [
            "Paper mein kitne ghante bache hain — aur subah kitne baje nikalna hai?",
            "Ye high-credit/final paper hai kya, jismein passing ya marks critical hain?",
        ],
        "career_job": [
            "Offer ya reply ki deadline kab tak ki hai?",
            "Agle 1–2 saal ke liye tumhare liye paisa zyada zaroori hai ya learning curve?",
        ],
        "relationship_family": [
            "Kya abhi turant sort karna zaroori lag raha hai, ya thoda cool-down time better rahega?",
            "Saamne wala insaan calm hone par baat sunta hai ya zid pakad leta hai?",
        ],
    },
    "options": {
        "general": [
            "Tumhare dimaag mein abhi kaunse 2–3 practical raaste dikh rahe hain?",
            "Agar apne best friend ko same situation mein advise dete, to tum usse kya bolte?",
            "Sabse safe option kaunsa lag raha hai — aur sabse bold option kaunsa hai?",
            "Tum kis option ki taraf slightly lean kar rahe ho, bhale hi risk lag raha ho?",
            "Kya koi middle-ground bhi exist karta hai jisko abhi ignore kar rahe ho?",
        ],
        "exam_study": [
            "Abhi kya soch rahe ho — smart selective revision + sleep, ya seedha all-nighter?",
            "Kya koi friend ya notes hain jisse high-weightage topics jaldi cover ho jaayein?",
        ],
        "relationship_family": [
            "Kya soch rahe ho — seedha honest talk, thoda space dena, ya kisi apne se share karna?",
        ],
        "coding_burnout": [
            "Kya option sahi lag raha — push through karna, short nap lekar fresh debug, ya MVP cut karna?",
        ],
    },
    "energy": {
        "general": [
            "Sacchi batao, mental battery kitne percent bachi hai right now?",
            "Abhi shaant dimaag se baat/decision kar paoge, ya pehle thoda pause chahiye?",
            "Aaj kitni neend ya rest mila hai — kya thakan decision ko heavy bana rahi hai?",
            "Agar abhi ek instant reset mile, to kya karna pasand karoge — rest, walk, ya bas solution?",
        ],
    },
    "people": {
        "general": [
            "Ismein aur kaun log involved hain, aur unka attitude abhi kaisa hai?",
            "Koi aisa trusted insaan hai jisse is baare mein khul ke baat kar sako?",
        ],
    },
}

OPENER_VARIATIONS = [
    "", "", "",  # Often start directly like a real human — no filler opener!
    "Achha, ",
    "Dekho, ",
    "Honestly, ",
    "Ek second, ",
    "Suno, ",
    "Waise, ",
    "Hmm, ",
    "Arre haan, ",
]

EMOTION_REVEAL_TEMPLATES = [
    "Saari baatein sun kar jo clear picture ban rahi hai — tum abhi **{emo}** feel kar rahe ho ({conf}% confidence){sec}{cue}. Chahte ho ab main tumhare liye best practical decision plan aur options compare karun?",
    "Yaar, jitna tumne abhi share kiya, usmein sabse strongly **{emo}** dikh raha hai ({conf}% confidence){sec}{cue}. Agar bolo to ab options tod kar sabse sahi move nikaalein?",
    "Okay, ab mujhe kaafi clearly samajh aa raha hai — tumhare words mein **{emo}** kaafi strong hai ({conf}% confidence){sec}{cue}. Kya main ab ek tailored decision breakdown ready karun tumhare liye?",
    "Ek honest take doon? Is poore context mein **{emo}** sabse upar aa raha hai ({conf}% confidence){sec}{cue}. Next step decide karne mein help karun, ya abhi bas thoda halka feel karna chahte ho?",
    "Itni detail batane ke baad jo pattern nikla, woh **{emo}** ka hai ({conf}% confidence){sec}{cue}. Ready ho ki main best tailored decision aur risk level bataun?",
]


def _pick_fresh(pool: List[str], used: List[str], rng: random.Random) -> str:
    unused = [item for item in pool if item not in used]
    chosen = rng.choice(unused if unused else pool)
    used.append(chosen)
    return chosen


def _compose_adaptive_human_reply(
    latest_text: str,
    domain: str,
    collected: Dict[str, Any],
    missing: List[str],
    state: InterviewSessionState,
) -> Tuple[str, bool]:
    """
    Rich, non-repeating human fallback composer.
    Never uses fixed q1->q4 scripts; adapts directly to missing slots,
    mirrors exact user numbers/people/words, and varies cadence naturally.
    """
    rng = random.SystemRandom()
    anchor = _extract_anchor(latest_text)

    # Personal anchor sentence citing the user's exact detail when available
    personal_bits: List[str] = []
    if anchor["pct"]:
        personal_bits.append(f"{anchor['pct']} abhi bacha hona sach mein heavy lagta hai.")
    elif anchor["hrs"]:
        personal_bits.append(f"Lagatar {anchor['hrs']} lage rehna kisi ko bhi drain kar de.")
    elif anchor["money"]:
        personal_bits.append(f"{anchor['money']} ke budget mein manage karna tricky ho sakta hai.")
    elif anchor["time_at"]:
        personal_bits.append(f"{anchor['time_at']} ki timing paas ho to pressure naturally badh jaata hai.")
    elif anchor["person"] and domain in ("relationship_family", "workplace_team", "friendship_conflict"):
        personal_bits.append(f"{anchor['person'].capitalize()} ke saath aisa scene hona sach mein mind pe asar dalta hai.")

    # Pick reflection (don't always include a reflection — real humans sometimes just ask directly!)
    use_reflect = (state.turn_count <= 2) or bool(personal_bits) or (rng.random() < 0.55)
    reflect = ""
    if use_reflect:
        if personal_bits:
            reflect = personal_bits[0]
        else:
            r_pool = REFLECT_POOL.get(domain, REFLECT_POOL["general"]) + REFLECT_POOL["general"][:2]
            reflect = _pick_fresh(r_pool, state.used_angles, rng)

    # Choose next highest-value missing slot (with slight organic randomness)
    priority_slots = [s for s in ("event", "emotion", "time_stakes", "options", "energy", "people") if s in missing]
    if not priority_slots:
        priority_slots = ["options", "energy", "emotion"]

    # Pick from top 2 missing slots so conversation order feels organic, never rigid!
    pick_window = priority_slots[:2] if len(priority_slots) >= 2 else priority_slots
    chosen_slot = rng.choice(pick_window)

    slot_dict = SLOT_QUESTIONS.get(chosen_slot, SLOT_QUESTIONS["options"])
    q_pool = list(slot_dict.get(domain, [])) + list(slot_dict.get("general", []))
    question = _pick_fresh(q_pool, state.asked_questions, rng)

    opener = "" if reflect else _pick_fresh(OPENER_VARIATIONS, state.used_openers, rng)
    if opener and question:
        q_start = question[0].lower() + question[1:] if len(question) > 1 and not question[:2].isupper() else question
        reply = f"{opener}{q_start}"
    elif reflect:
        reply = f"{reflect} {question}"
    else:
        reply = question

    # Dynamic wrap readiness: if core info already gathered after >= 3 turns, ready for analysis!
    core_ready = bool(collected.get("event") and collected.get("emotion") and (collected.get("time_stakes") or collected.get("options")))
    ready_now = (state.turn_count >= 5) or (state.turn_count >= 3 and core_ready)
    return reply.strip(), ready_now


class VoicePipelineService:
    """
    Orchestrates spontaneous, Gemini-Live-style Voice-to-Voice check-ins:
      Dynamic Opening -> Organic Info Gathering (3-5 adaptive turns via Gemini / Rich Slot Composer)
      -> Deep ML Emotion Analysis + Human Reveal & Decision Consent
      -> Tailored Deep Decision Dossier!
    """

    def __init__(self, conversation_service: Optional[ConversationService] = None):
        self.conversation_service = conversation_service or ConversationService()
        self.stt_processor = SpeechToTextProcessor()
        self.tts_processor = NeuralTTSProcessor()

    def get_status(self) -> Dict[str, Any]:
        return {
            "websocket_endpoint": "/ws/voice",
            "architecture": "pipecat_inspired_dynamic_human_pipeline",
            "stt_engine": "backend_wav_stt (speech_recognition)",
            "tts_available": self.tts_processor.is_available,
            "tts_engine": "edge-tts (neural)" if self.tts_processor.is_available else "browser_speech_synthesis",
            "default_voice": self.tts_processor.default_voice,
            "voices": self.tts_processor.AVAILABLE_VOICES,
            "llm": self.conversation_service.get_llm_status(),
        }

    def get_opening_greeting(self, voice: Optional[str] = None, exclude: str = "") -> str:
        """Picks a fresh, natural human opening greeting on every voice call."""
        v = (voice or "").lower()
        pool = OPENING_GREETINGS_HI if v in ("swara", "madhur") else OPENING_GREETINGS_EN
        candidates = [g for g in pool if g != exclude] or pool
        return random.SystemRandom().choice(candidates)

    async def build_greeting_payload(
        self,
        voice: Optional[str] = None,
        interview: Optional[InterviewSessionState] = None,
    ) -> Dict[str, Any]:
        prev = interview.last_greeting if interview else ""
        text = self.get_opening_greeting(voice, exclude=prev)
        if interview:
            interview.last_greeting = text
            interview.ai_replies.append(text)
        audio_b64 = None
        tts_engine = "browser_fallback"
        if self.tts_processor.is_available:
            audio_bytes = await self.tts_processor.synthesize_bytes(text, voice=voice)
            if audio_bytes:
                audio_b64 = base64.b64encode(audio_bytes).decode("ascii")
                tts_engine = f"edge-tts:{self.tts_processor.resolve_voice(voice)}"
        return {
            "type": "greeting",
            "message": text,
            "audio_base64": audio_b64,
            "audio_mime": "audio/mpeg",
            "tts_engine": tts_engine,
            "interview_phase": "opening",
            "interview_step": 0,
            "interview_total": 5,
        }

    async def transcribe_audio(self, wav_bytes: bytes, language: str = "en-IN") -> Optional[str]:
        return await asyncio.to_thread(self.stt_processor.transcribe_wav_bytes, wav_bytes, language)

    def _run_deep_emotion_analysis(self, state: InterviewSessionState) -> Tuple[Optional[Dict[str, Any]], str]:
        """Aggregates all interview turns for a far richer, more accurate ML emotion diagnosis."""
        combined_text = " ".join(state.user_answers).strip()
        emo_raw = self.conversation_service.text_classifier.predict(combined_text)
        emo_analysis = {
            "available": True,
            "detected_emotion": emo_raw["predicted_emotion"] or "Calm_Focused",
            "confidence": emo_raw["confidence"],
            "confidence_percentage": emo_raw["confidence_percentage"],
            "probabilities": emo_raw["probabilities"],
            "sorted_probabilities": emo_raw["sorted_probabilities"],
            "key_cues": emo_raw["key_cues"],
        }
        state.last_emotion_analysis = emo_analysis
        return emo_analysis, combined_text

    def _format_deep_emotion_reply(
        self,
        emo_analysis: Dict[str, Any],
        history: List[Dict[str, str]],
        state: InterviewSessionState,
    ) -> Tuple[str, str, Optional[str]]:
        """Tries live Gemini human reveal first, then falls back to 5 varied natural templates."""
        llm_reveal = self.conversation_service.llm_responder.generate_deep_emotion_reveal(
            messages=history,
            emotion_info=emo_analysis,
        )
        if llm_reveal and llm_reveal.get("reply"):
            return (
                llm_reveal["reply"].strip(),
                f"hybrid_llm:{llm_reveal.get('_provider', 'llm')}",
                llm_reveal.get("_model"),
            )

        emo_label = (emo_analysis["detected_emotion"] or "Calm_Focused").replace("_", " ")
        conf = emo_analysis["confidence_percentage"]
        cues = emo_analysis.get("key_cues") or []
        top2 = (emo_analysis.get("sorted_probabilities") or [])[:2]
        sec = ""
        if len(top2) >= 2 and top2[1]["percentage"] >= 15:
            sec = f", aur thoda {top2[1]['emotion'].replace('_', ' ')} ({top2[1]['percentage']}%)"
        cue = f" — especially {', '.join(cues[:3])} wali baaton se" if cues else ""

        template = _pick_fresh(EMOTION_REVEAL_TEMPLATES, state.asked_questions, random.SystemRandom())
        return (
            template.format(emo=emo_label, conf=conf, sec=sec, cue=cue),
            "guided_interview_deep_ml",
            None,
        )

    def _build_deep_decision(
        self,
        state: InterviewSessionState,
        history: List[Dict[str, str]],
        session_id: Optional[str],
    ) -> Dict[str, Any]:
        """Runs full DecisionSupportEngine + Hybrid LLM over the ENTIRE conversation."""
        emo_analysis = state.last_emotion_analysis
        if not emo_analysis:
            emo_analysis, _ = self._run_deep_emotion_analysis(state)

        combined_user_text = ". ".join(state.user_answers).strip()
        full_messages = [{"role": "user", "content": ans} for ans in state.user_answers] or [
            {"role": "user", "content": combined_user_text}
        ]
        context = self.conversation_service.parser.parse_conversation(
            full_messages,
            detected_emotion=emo_analysis["detected_emotion"],
            emotion_confidence=emo_analysis["confidence"],
        )
        # If final turn didn't state options directly, check earlier turns for clean "A ya/or B"
        if len(context.get("extracted_options") or []) < 2:
            for prev_ans in reversed(state.user_answers[:-1]):
                found = self.conversation_service.parser._extract_options(prev_ans)
                if len(found) >= 2:
                    context["extracted_options"] = found
                    context["decision_statement"] = f"Choosing between {found[0]} vs {found[1]}"
                    break

        task_type = context["task_type"] or "General_Context"
        importance = context["decision_importance"] or "High"
        urgency = context["time_pressure_level"] or "Medium"
        work_hours = context["work_duration_hours"] or 4.0
        cog_load = 7.5 if importance in ("Critical", "High") or urgency in ("Immediate", "High") else 5.0

        decision_result = self.conversation_service.decision_engine.evaluate_decision(
            predicted_emotion=emo_analysis["detected_emotion"],
            emotion_confidence=emo_analysis["confidence"],
            emotion_probabilities=emo_analysis["probabilities"],
            task_type=task_type,
            decision_importance=importance,
            time_pressure_level=urgency,
            work_duration_hours=work_hours,
            cognitive_load_index=cog_load,
            user_goal=context["decision_statement"] or "Choose the clearest low-regret next step",
        )

        options = context.get("extracted_options") or []
        decision_stmt = context["decision_statement"] or (
            f"Choosing between {options[0]} vs {options[1]}"
            if len(options) >= 2
            else f"Best path forward for your {task_type.replace('_', ' ').lower()} situation"
        )
        primary_rec = decision_result["primary_recommendation"]
        action_checklist = decision_result["action_checklist"]
        why_factors = list(decision_result["why_this_recommendation"])
        response_source = "local_engine"
        llm_model = None

        if len(options) >= 2:
            reply_text = (
                f"Saari baatein jodne ke baad, tumhare **{options[0]}** vs **{options[1]}** dilemma par "
                f"cognitive risk **{decision_result['cognitive_risk_level']} ({decision_result['cognitive_risk_score']}/100)** hai. "
                f"Best timing: {decision_result['decision_timing_action']}. "
                f"{primary_rec} Full Decision Dossier ready hai."
            )
        else:
            reply_text = (
                f"Poore conversation ke base par cognitive risk "
                f"**{decision_result['cognitive_risk_level']} ({decision_result['cognitive_risk_score']}/100)** hai. "
                f"Best timing: {decision_result['decision_timing_action']}. {primary_rec}"
            )

        # Hybrid LLM polish (hits live Gemini 2.5 Flash first!)
        llm_out = self.conversation_service.llm_responder.generate_enhancement(
            messages=history,
            emotion_info=emo_analysis,
            parsed_context=context,
            decision_result=decision_result,
            fast_voice=True,
        )
        if llm_out:
            response_source = f"hybrid_llm:{llm_out.get('_provider', 'llm')}"
            llm_model = llm_out.get("_model")
            if llm_out.get("reply"):
                reply_text = llm_out["reply"]
            if llm_out.get("decision_statement"):
                decision_stmt = str(llm_out["decision_statement"])
            if llm_out.get("primary_recommendation"):
                primary_rec = str(llm_out["primary_recommendation"])
            if isinstance(llm_out.get("action_checklist"), list) and llm_out["action_checklist"]:
                action_checklist = [str(s) for s in llm_out["action_checklist"][:5]]
            if llm_out.get("reasoning_summary"):
                why_factors.append({
                    "factor": "Deep Interview Synthesis",
                    "value": llm_out.get("_provider", "LLM").upper(),
                    "impact": str(llm_out["reasoning_summary"]),
                })

        analysis_payload = {
            "session_id": session_id or "voice",
            "response_source": response_source,
            "llm_model": llm_model,
            "has_emotional_evidence": True,
            "emotional_state": emo_analysis,
            "what_i_understood": {
                "decision": decision_stmt,
                "stated_facts": [f"Voice check-in turns analyzed: {len(state.user_answers)}"] + context["stated_facts"],
                "inferred_cues": context["inferred_cues"],
                "task_type": task_type.replace("_", " "),
                "decision_importance": importance,
                "time_pressure_level": urgency,
            },
            "decision_support": {
                "primary_recommendation": primary_rec,
                "decision_timing_action": decision_result["decision_timing_action"],
                "cognitive_risk_level": decision_result["cognitive_risk_level"],
                "cognitive_risk_score": decision_result["cognitive_risk_score"],
                "action_checklist": action_checklist,
                "why_this_recommendation": why_factors,
                "disclaimer": decision_result["disclaimer"],
            },
        }

        return {
            "message": reply_text,
            "emotion_analysis": emo_analysis,
            "intent": "DECISION_SUPPORT",
            "decision_detected": True,
            "analysis": analysis_payload,
            "response_source": response_source,
            "llm_model": llm_model,
        }

    def _process_interview_step(
        self,
        frame: VoiceTurnFrame,
        interview: InterviewSessionState,
    ) -> Dict[str, Any]:
        """Runs the spontaneous, slot-adaptive human conversation engine."""
        text = frame.text.strip()
        history = list(frame.messages)
        if not history or history[-1].get("role") != "user" or history[-1].get("content") != text:
            history.append({"role": "user", "content": text})

        sid = frame.session_id or f"v-{int(time.time()) % 100000}"

        # Instant skip straight to deep analysis if requested
        if frame.force_analyze or _is_skip_to_decision(text):
            if text and interview.phase != "awaiting_decision_consent":
                interview.user_answers.append(text)
            interview.phase = "decision_delivered"
            res = self._build_deep_decision(interview, history, sid)
            interview.ai_replies.append(res["message"])
            res.update({"session_id": sid, "interview_phase": "decision_delivered", "interview_step": 5, "interview_total": 5})
            return res

        # PHASE: Consent check after Deep Emotion Reveal
        if interview.phase == "awaiting_decision_consent":
            if _is_negative(text):
                interview.phase = "done"
                close_line = random.SystemRandom().choice([
                    "Bilkul, koi jaldi nahi yaar. Thoda saans lo, fresh feel karo — jab bhi decide karne ka mann ho, bas bol dena.",
                    "Totally okay! Har cheez abhi solve karni zaroori nahi. Main yahin hoon jab chahiye.",
                    "Fair enough, abhi bas rest karo aur mind light rakho. Jab ready ho, tab baat karenge.",
                ])
                interview.ai_replies.append(close_line)
                return {
                    "session_id": sid,
                    "message": close_line,
                    "emotion_analysis": interview.last_emotion_analysis,
                    "intent": "EMOTIONAL_SUPPORT", "decision_detected": False, "analysis": None,
                    "response_source": "dynamic_human_fallback", "llm_model": None,
                    "interview_phase": "done", "interview_step": 5, "interview_total": 5,
                }
            # If user shared NEW options/details instead of a plain "yes", fold them into the dossier!
            if not _is_affirmative(text) or len(text.split()) >= 6:
                if not re.fullmatch(r"(?:yes|yeah|haan|ha|han|ok|okay|batao|please|tell me|best decision kya hoga|\s)+", text.lower().strip()):
                    interview.user_answers.append(text)
            interview.phase = "decision_delivered"
            res = self._build_deep_decision(interview, history, sid)
            interview.ai_replies.append(res["message"])
            res.update({"session_id": sid, "interview_phase": "decision_delivered", "interview_step": 5, "interview_total": 5})
            return res

        # PHASE: Post-decision normal fast hybrid conversation
        if interview.phase in ("decision_delivered", "done"):
            res = self.conversation_service.process_chat(history, sid, fast_voice=True)
            interview.ai_replies.append(res.get("message", ""))
            res.update({"interview_phase": "decision_delivered", "interview_step": 5, "interview_total": 5})
            return res

        # Pure greeting before sharing anything -> warm spontaneous check-in
        if interview.turn_count == 0 and _is_greeting_only(text):
            reply = random.SystemRandom().choice([
                "Arre hey! Kaise ho? Sab badhiya chal raha hai ya kuch dimaag mein chal raha hai?",
                "Hey! Good to talk. Batao, aaj kya chal raha hai?",
                "Hi yaar! Koi scene hua hai kya aaj, ya bas chill kar rahe ho?",
            ])
            interview.ai_replies.append(reply)
            interview.phase = "gathering"
            return {
                "session_id": sid, "message": reply, "emotion_analysis": None,
                "intent": "EMOTIONAL_SUPPORT", "decision_detected": False, "analysis": None,
                "response_source": "dynamic_greeting", "llm_model": None,
                "interview_phase": "gathering", "interview_step": 1, "interview_total": 5,
            }

        # Record substantive user turn & detect domain + slots + quick live ML emotion
        interview.user_answers.append(text)
        interview.turn_count += 1
        combined_so_far = " ".join(interview.user_answers)
        interview.domain = _detect_domain(combined_so_far, interview.domain)

        live_emo = self.conversation_service.text_classifier.predict(text)
        live_emo_payload = (
            {
                "available": True,
                "detected_emotion": live_emo["predicted_emotion"],
                "confidence": live_emo["confidence"],
                "confidence_percentage": live_emo["confidence_percentage"],
                "probabilities": live_emo["probabilities"],
                "sorted_probabilities": live_emo["sorted_probabilities"],
                "key_cues": live_emo["key_cues"],
            }
            if live_emo.get("has_evidence") and live_emo.get("predicted_emotion")
            else None
        )

        collected, missing = _analyze_collected_slots(interview.user_answers, live_emo_payload)

        # If we already hit 5 info-gathering turns -> jump straight to deep emotion analysis & reveal!
        if interview.turn_count >= 5:
            interview.phase = "awaiting_decision_consent"
            emo_analysis, _ = self._run_deep_emotion_analysis(interview)
            reveal_text, src, mod = self._format_deep_emotion_reply(emo_analysis, history, interview)
            interview.ai_replies.append(reveal_text)
            return {
                "session_id": sid, "message": reveal_text, "emotion_analysis": emo_analysis,
                "intent": "EMOTIONAL_SUPPORT", "decision_detected": False, "analysis": None,
                "response_source": src, "llm_model": mod,
                "interview_phase": interview.phase, "interview_step": 5, "interview_total": 5,
            }

        # PRIMARY: Real Gemini-Live-style dynamic LLM turn (gemini-2.5-flash / groq / openai)
        llm_turn = self.conversation_service.llm_responder.generate_human_interview_turn(
            messages=history,
            emotion_info=live_emo_payload,
            collected_slots=collected,
            missing_slots=missing,
            asked_ai_replies=interview.ai_replies,
            turn_count=interview.turn_count,
            min_turns=3,
            max_turns=5,
        )

        if llm_turn and llm_turn.get("reply"):
            reply = llm_turn["reply"].strip()
            ready_for_analysis = bool(llm_turn.get("ready_for_analysis")) and interview.turn_count >= 3
            src = f"hybrid_llm:{llm_turn.get('_provider', 'llm')}"
            mod = llm_turn.get("_model")
        else:
            # FALLBACK: Rich adaptive slot-based human composer (zero fixed scripts!)
            reply, ready_for_analysis = _compose_adaptive_human_reply(
                latest_text=text,
                domain=interview.domain,
                collected=collected,
                missing=missing,
                state=interview,
            )
            src = "dynamic_human_fallback"
            mod = None

        # When enough info is genuinely gathered (3-5 turns), transition organically into deep ML reveal!
        if ready_for_analysis:
            interview.phase = "awaiting_decision_consent"
            emo_analysis, _ = self._run_deep_emotion_analysis(interview)
            reveal_text, rev_src, rev_mod = self._format_deep_emotion_reply(emo_analysis, history, interview)
            interview.ai_replies.append(reveal_text)
            return {
                "session_id": sid, "message": reveal_text, "emotion_analysis": emo_analysis,
                "intent": "EMOTIONAL_SUPPORT", "decision_detected": False, "analysis": None,
                "response_source": rev_src, "llm_model": rev_mod,
                "interview_phase": interview.phase, "interview_step": 5, "interview_total": 5,
            }

        interview.phase = "gathering"
        interview.ai_replies.append(reply)
        ui_step = min(4, interview.turn_count)
        return {
            "session_id": sid, "message": reply, "emotion_analysis": live_emo_payload,
            "intent": "EMOTIONAL_SUPPORT", "decision_detected": False, "analysis": None,
            "response_source": src, "llm_model": mod,
            "interview_phase": f"gathering_{interview.turn_count}", "interview_step": ui_step, "interview_total": 5,
        }

    async def process_turn(
        self,
        frame: VoiceTurnFrame,
        interview: Optional[InterviewSessionState] = None,
        on_text_ready=None,
    ) -> VoiceResponseFrame:
        t0 = time.monotonic()
        active_state = interview or InterviewSessionState()

        result = await asyncio.to_thread(self._process_interview_step, frame, active_state)
        reply_text = result.get("message", "")

        # Push caption immediately before neural TTS finishes encoding!
        if on_text_ready and reply_text:
            try:
                await on_text_ready(
                    reply_text,
                    result.get("emotion_analysis"),
                    result.get("interview_phase", active_state.phase),
                    result.get("interview_step", 0),
                )
            except Exception:
                pass

        audio_b64 = None
        tts_engine = "browser_fallback"

        if frame.enable_tts and self.tts_processor.is_available and reply_text:
            audio_bytes = await self.tts_processor.synthesize_bytes(reply_text, voice=frame.voice)
            if audio_bytes:
                audio_b64 = base64.b64encode(audio_bytes).decode("ascii")
                tts_engine = f"edge-tts:{self.tts_processor.resolve_voice(frame.voice)}"

        latency_ms = int((time.monotonic() - t0) * 1000)

        return VoiceResponseFrame(
            session_id=result.get("session_id", ""),
            reply_text=reply_text,
            emotion_analysis=result.get("emotion_analysis"),
            intent=result.get("intent", "EMOTIONAL_SUPPORT"),
            decision_detected=bool(result.get("decision_detected")),
            analysis=result.get("analysis"),
            response_source=result.get("response_source", "dynamic_human_fallback"),
            llm_model=result.get("llm_model"),
            audio_base64=audio_b64,
            tts_engine=tts_engine,
            latency_ms=latency_ms,
            interview_phase=result.get("interview_phase", active_state.phase),
            interview_step=result.get("interview_step", 0),
            interview_total=result.get("interview_total", 5),
        )
