"""
Intent Classifier & Decision-Support Router Module.

Strictly classifies user conversational turns into 4 mutually exclusive intents:
1. EMOTIONAL_SUPPORT (Emotion/feeling/complaint/stress without competing alternatives)
2. ACTION_GUIDANCE (Action requested for a problem, but without competing choices)
3. DECISION_SUPPORT (Genuine choice/dilemma/comparison between 2+ alternatives)
4. INFORMATION_SEEKING (Factual query / inquiry)

Decision Support Trigger Rule:
Set decision_support = True ONLY when there is an explicit decision dilemma or competing options.
Never infer a decision merely from the presence of an emotional state or 'kya karun'.
"""

from typing import Dict, Any, List, Optional, Tuple
import re


class ConversationParser:
    """
    4-Tier Intent Classifier & Decision Support Router.
    """

    EMOTION_RESPONSES = {
        "High_Stress": [
            "I hear the heavy pressure you're carrying right now. Take one slow breath with me—what part of this situation feels most urgent?",
            "That sounds genuinely stressful. Let's untangle it piece by piece instead of tackling everything at once. What's the single biggest blocker?",
            "Pressure like this drains clarity fast. Tell me a bit more about your deadline or stakes—I'll help you map out the calmest next move."
        ],
        "Fatigued_Burnout": [
            "You sound seriously drained. Pushing through heavy mental fatigue usually hurts accuracy—can you grab even a short 15-minute reset right now?",
            "Burnout hits hard when you've been going nonstop. What's keeping you from stepping away for a quick breather or rest?",
            "Your energy sounds close to empty. Before deciding anything major, tell me if this actually has to happen tonight or if it can wait until you've rested."
        ],
        "Frustrated_Angry": [
            "That sounds genuinely frustrating and unfair—no wonder you're upset. Want to vent what happened, or figure out a calm way to respond?",
            "I completely get why that triggered anger. Let's hold off on any impulsive reply for a moment—what exactly crossed the line?",
            "Anyone in your spot would feel irritated. Tell me the full picture so we can turn this heat into a sharp, measured response."
        ],
        "Anxious_Uncertain": [
            "Uncertainty makes the mind loop endlessly. Let's pin down the exact 'what if' that's bothering you most right now.",
            "I hear that anxious second-guessing. What are the two things you feel most unsure about right now?",
            "It's completely normal to hesitate when something matters. Want to break down what's in your control versus what isn't?"
        ],
        "Sad_Demotivated": [
            "I'm really sorry today feels so heavy. You don't have to force positivity right now—what happened that took the wind out of your sails?",
            "Setbacks and low days hurt, and it makes sense you feel discouraged. I'm listening if you want to talk it through.",
            "Be a little gentle with yourself today. Tell me what's weighing on you the most—small steps are more than enough right now."
        ],
        "Overwhelmed_Chaos": [
            "When ten things pile up at once, everything screams 'urgent'. Let's list just the top 2–3 things hitting you today and ignore the rest for a moment.",
            "It sounds like pure overload right now. What's the one task with the closest real deadline?",
            "Let's cut the noise down. Drop everything that's spinning in your head right here, and we'll triage it together."
        ],
        "Bored_Unmotivated": [
            "Low-energy, flat days happen to everyone. Usually a tiny 5-minute action beats waiting for motivation—want a quick way to kickstart something small?",
            "Sounds like you're stuck in a dull rut right now. Is there one small task you want to knock out, or do you genuinely need a change of scene?",
            "When nothing feels interesting, starting is the hardest part. What's the thing you've been putting off today?"
        ],
        "Guilty_Regretful": [
            "Carrying guilt over a mistake is exhausting. Let's separate what you can genuinely fix from self-blame—what happened?",
            "Regret shows you actually care about doing things right. Is there one practical step that can help repair the impact?",
            "What's done can't be rewound, so let's focus forward. Tell me about the mistake and we'll look at the cleanest way to move past it."
        ],
        "Lonely_Isolated": [
            "Handling things alone makes every weight feel twice as heavy. I'm here to listen—what's been on your mind lately?",
            "Feeling disconnected really takes a toll. Would you like to talk through what you're facing right now?",
            "It's tough when it feels like nobody's in your corner. Share whatever's going on—no judgment here."
        ],
        "Jealous_Insecure": [
            "Comparison traps hit hard, especially when everyone looks 'ahead'. What triggered that feeling today?",
            "It's human to feel insecure when watching someone else's highlight reel. Let's refocus on your own goal—what matters most to you right now?",
            "Those feelings sting, and you don't need to hide them. Want to unpack what you feel behind on?"
        ],
        "Relieved_Grateful": [
            "That must feel like such a huge weight off your shoulders! Take a moment to actually enjoy the relief—what turned out well?",
            "Glad things worked out! Once you catch your breath, want to note down what helped so future situations stay smoother?",
            "Awesome news—nothing beats that sigh of relief after a stressful stretch."
        ],
        "Curious_Experimental": [
            "Love that exploratory energy! What idea or experiment are you itching to test out?",
            "Curiosity is the best fuel for breakthroughs. Tell me what you're thinking of building or trying!",
            "Sounds exciting—want to brainstorm a quick low-risk way to test that idea?"
        ],
        "Hopeful_Confident": [
            "That confidence really comes through! What's your next milestone so you can ride this momentum?",
            "Love seeing that clarity and resolve. What are you aiming to tackle first?",
            "You're in a great headspace right now—keep that focus sharp and steady!"
        ],
        "Enthusiastic_Joyful": [
            "That's awesome—congratulations! What part of this win feels the best right now?",
            "Love the energy! Tell me more about what you pulled off so we can celebrate it properly.",
            "Huge win! Enjoy this momentum—what's next on your radar?"
        ],
        "Calm_Focused": [
            "Great headspace to be in—clear and steady. What's on your agenda today?",
            "Love that calm focus. Share whatever you're planning, analyzing, or deciding and we'll work through it cleanly.",
            "You're sounding composed and ready. How can I help you make the most of this focus?"
        ]
    }

    GREETING_RESPONSES = [
        "Hey! I'm NeuroBot 3D. Tell me what's going on in your day—or throw a real dilemma at me in English or Hinglish.",
        "Hello! Good to chat with you. Feeling stuck on something, stressed about a deadline, or comparing two choices?",
        "Hi there! Drop whatever's on your mind—I can listen, help troubleshoot a task, or break down a tough decision."
    ]

    HUNGER_RESPONSES = [
        "Grab something to eat first if you can! Even mild hunger tanks focus and makes stress feel louder—have you had a meal recently?",
        "Sounds like your body needs fuel before your brain solves anything. Get a quick snack or meal, then tell me what you're working on."
    ]

    GRATITUDE_RESPONSES = [
        "Anytime! Glad that helped—ping me whenever another question or dilemma pops up.",
        "You're welcome! Keep going steady, and let me know if you need a fresh perspective later."
    ]

    def __init__(self):
        pass

    def parse_conversation(
        self,
        messages: List[Dict[str, str]],
        detected_emotion: Optional[str] = None,
        emotion_confidence: float = 0.0
    ) -> Dict[str, Any]:
        """
        Analyzes conversation history and classifies intent into the 4-tier taxonomy.
        """
        user_texts = [m["content"] for m in messages if m.get("role") == "user"]
        full_user_text = " ".join(user_texts).lower()
        last_user_msg = user_texts[-1] if user_texts else ""
        last_msg_lower = last_user_msg.lower().strip()

        # 1. Detect genuine decision dilemma (competing options / choice between A and B)
        task_type = self._extract_task_type(full_user_text)
        extracted_options = self._extract_options(last_user_msg)
        has_decision, decision_statement, decision_reason = self._detect_decision_dilemma(
            full_user_text, last_msg_lower, task_type
        )
        if has_decision and len(extracted_options) >= 2:
            decision_statement = f"Choosing between {extracted_options[0]} vs {extracted_options[1]}"

        # 2. Classify Intent into 4 Mutually Exclusive Classes
        intent_info = self._classify_intent(
            full_user_text, last_msg_lower, has_decision, decision_reason, detected_emotion
        )

        # 3. Extract Stated Metrics (Non-fabricated)
        work_hours = self._extract_work_hours(full_user_text)
        time_left_hours = self._extract_time_left_hours(full_user_text)
        percentage_left = self._extract_percentage_left(full_user_text)
        decision_importance = self._extract_importance(full_user_text)
        time_pressure = self._extract_urgency(full_user_text)

        stated_facts, inferred_cues = self._extract_facts_and_inferences(
            user_texts, task_type, decision_importance, time_pressure,
            work_hours, time_left_hours, percentage_left, decision_statement
        )

        # 4. Generate Natural Reply (avoiding repeating previous assistant turns)
        prev_assistant_msgs = {
            m.get("content", "").strip() for m in messages if m.get("role") == "assistant"
        }
        is_ready = intent_info["decision_support"]
        natural_reply = self._generate_dialogue(
            intent_info["intent"],
            last_msg_lower,
            detected_emotion,
            task_type,
            turn_index=len(user_texts),
            prev_assistant_msgs=prev_assistant_msgs,
            full_user_text=full_user_text,
        )

        return {
            "intent": intent_info["intent"],
            "has_decision": intent_info["decision_support"],
            "decision_support": intent_info["decision_support"],
            "intent_confidence": intent_info["confidence"],
            "intent_reason": intent_info["reason"],
            "is_ready_for_analysis": is_ready,
            "natural_reply": natural_reply,
            "decision_statement": decision_statement,
            "extracted_options": extracted_options,
            "task_type": task_type,
            "decision_importance": decision_importance,
            "time_pressure_level": time_pressure,
            "work_duration_hours": work_hours,
            "time_left_hours": time_left_hours,
            "percentage_left": percentage_left,
            "stated_facts": stated_facts,
            "inferred_cues": inferred_cues,
            "user_goal": decision_statement or "Provide actionable guidance"
        }

    def _classify_intent(
        self,
        full_text: str,
        last_msg: str,
        has_decision: bool,
        decision_reason: Optional[str],
        detected_emotion: Optional[str]
    ) -> Dict[str, Any]:
        """
        Applies strict 4-Tier Intent Classification:
        - DECISION_SUPPORT: Only when genuine choice between alternatives exists.
        - INFORMATION_SEEKING: Factual query.
        - ACTION_GUIDANCE: Problem solving without competing options.
        - EMOTIONAL_SUPPORT: Pure emotional/feeling sharing without a choice.
        """
        # Tier 1: DECISION_SUPPORT (Must have genuine competing options / dilemma / choice)
        if has_decision:
            return {
                "intent": "DECISION_SUPPORT",
                "decision_support": True,
                "confidence": 0.96,
                "reason": decision_reason or "User is choosing between competing alternatives or evaluating a consequential trade-off."
            }

        # Tier 2: INFORMATION_SEEKING (Factual inquiry about systems, records, fees, etc.)
        info_keywords = [
            "how does it work", "how it works", "how does your", "how does this",
            "how do you work", "how is risk", "how is the risk", "what can you do",
            "kaise kaam karta", "kaise kaam karti", "kaise kaam", "explain your",
            "fees kitni", "fee structure", "how much is the fee",
            "placement kaisa", "placement record", "what is the process",
            "where is", "kab hoga", "criteria kya hai", "what is the eligibility"
        ]
        if any(kw in last_msg for kw in info_keywords):
            return {
                "intent": "INFORMATION_SEEKING",
                "decision_support": False,
                "confidence": 0.92,
                "reason": "User is seeking factual or informational details without asking for a decision between alternatives."
            }

        # Tier 3: ACTION_GUIDANCE (Problem needing practical action steps without competing options)
        explicit_action_phrases = [
            "what should i do", "what do i do", "what can i do", "what to do",
            "kya karun", "kya karu", "kaise karun", "kaise karu",
            "how should i prepare", "how to prepare", "kaise prepare",
            "how do i fix", "how to fix", "how do i solve", "how to solve",
            "how should i start", "how do i recover", "help me fix", "how can i prepare"
        ]
        has_explicit_action = any(ap in last_msg for ap in explicit_action_phrases)

        problem_cues = [
            "laptop suddenly shut down", "shut down", "stopped working", "missed my train",
            "phone is lost", "phone kho gaya", "lost my phone", "password bhool",
            "forgot my password", "assignment is due tomorrow", "deadline kal hai"
        ]
        has_problem_cue = any(pc in last_msg for pc in problem_cues)

        # Emotion expressions without action requests must remain EMOTIONAL_SUPPORT
        pure_emotion_start = any(last_msg.startswith(p) for p in [
            "i'm scared", "i am scared", "i'm nervous", "i am nervous", "i'm sad", "i am sad",
            "i'm happy", "i am happy", "i'm angry", "i am angry", "mujhe gussa", "mujhe darr",
            "bahut nervous", "bahut khush"
        ])

        if (has_explicit_action or has_problem_cue) and not (pure_emotion_start and not has_explicit_action):
            return {
                "intent": "ACTION_GUIDANCE",
                "decision_support": False,
                "confidence": 0.94,
                "reason": "User is requesting practical action guidance or troubleshooting steps for a problem, with no competing alternatives to choose between."
            }

        # Tier 4: EMOTIONAL_SUPPORT (Expressing feeling/emotion/experience without competing alternatives)
        return {
            "intent": "EMOTIONAL_SUPPORT",
            "decision_support": False,
            "confidence": 0.90,
            "reason": f"User is expressing an emotional state or personal experience ({detected_emotion or 'general'}) without presenting a decision between alternatives."
        }

    def _detect_decision_dilemma(
        self,
        full_text: str,
        last_msg: str,
        task_type: Optional[str]
    ) -> Tuple[bool, Optional[str], Optional[str]]:
        """
        Checks if there is an explicit choice between 2+ alternatives, comparison, or consequential trade-off.
        """
        # Explicit Decision Requests
        if any(p in full_text for p in [
            "help me decide", "help me choose", "help me select", "compare these",
            "which one is better", "kaunsa better hai", "which is better",
            "which should i choose", "which one should i choose", "what should i choose",
            "which job should i choose", "which offer should i choose", "which option should i",
            "which college is better", "kaunsa choose karu", "kaunsi choose karu",
            "decide between", "choose between", "dono mein se kaun", "dono me se kaun",
            "mein se kaunsi", "me se kaunsi", "mein se kaunsa", "me se kaunsa",
            "two offers", "two job offers", "two options", "competing options", "competing alternatives"
        ]):
            return True, "Deciding between competing alternatives/options", "User explicitly requested decision assistance or comparison between alternatives."

        # 'A ya B' / 'A or B' Choice Comparisons
        if any(p in full_text for p in [" ya ", " or ", " vs ", " versus "]):
            # Check for direct 'should I / should we ... or / ya ...'
            if any(s in full_text for s in ["should i", "should we", "shall i", "can i", "do i"]):
                return True, "Deciding between competing alternatives/options", "User presented explicit competing choices (Should I A or B)."
            if any(w in full_text for w in [
                "choose", "pick", "accept", "reject", "select", "join", "prefer", "better",
                "postpone", "report it first or block", "first or", "stay or leave",
                "stay in my current job or switch", "laptop or a tablet", "job a or job b",
                "bbd or subharti", "padhu ya so jau", "study or sleep", "push or break",
                "push through", "take a break", "break lu ya", "du ya postpone", "karu ya ruku",
                "confront or wait", "deploy tonight or tomorrow", "opt for", "take the exam today or postpone"
            ]):
                return True, "Deciding between competing alternatives/options", "User presented explicit competing choices (A or B)."

        # Binary Consequential Decisions (Accept vs Reject, Action vs Deferral)
        if any(p in full_text for p in [
            "should i accept this job or reject", "accept this or reject", "accept karun ya nahi",
            "accept karun ya na karun", "karun ya nahi", "karun ya na karun", "karu ya nahi",
            "karu ya na karu", "should i accept", "should i reject", "should i stay or switch",
            "postpone kar du ya", "pivot or stay", "quit or continue"
        ]):
            return True, "Evaluating whether to commit to action or defer/decline", "User is evaluating a binary consequential decision."

        return False, None, None

    def _extract_task_type(self, text: str) -> Optional[str]:
        if any(w in text for w in ["exam", "syllabus", "studying", "study", "all-nighter", "paper", "test", "assignment", "padhu", "padhai"]):
            return "Exam_Assessment"
        if any(w in text for w in ["code", "bug", "debugging", "deploy", "server", "production", "crash", "coding", "software"]):
            return "Coding_Debugging"
        if any(w in text for w in ["job offer", "career", "startup", "promotion", "company", "salary", "interview"]):
            return "Career_Choice"
        if any(w in text for w in ["client", "contract", "deal", "negotiation", "agreement", "proposal"]):
            return "Client_Negotiation"
        if any(w in text for w in ["teammate", "boss", "manager", "conflict", "confront", "ignored", "unfair"]):
            return "Interpersonal_Workplace"
        return "General_Context"

    def _extract_work_hours(self, text: str) -> Optional[float]:
        match = re.search(r'(\d+)\s*(?:hours|hrs|hr|ghante|ghanta)', text)
        return float(match.group(1)) if match else None

    def _extract_time_left_hours(self, text: str) -> Optional[float]:
        match_hrs = re.search(r'(\d+)\s*(?:hours|hrs|hr)\s*(?:left|remaining|before)', text)
        if match_hrs:
            return float(match_hrs.group(1))
        match_min = re.search(r'(\d+)\s*(?:minutes|mins|min)\s*(?:left|remaining)', text)
        if match_min:
            return round(float(match_min.group(1)) / 60.0, 2)
        if "tomorrow" in text or "kal" in text:
            return 12.0
        return None

    def _extract_percentage_left(self, text: str) -> Optional[float]:
        match = re.search(r'(\d+)%\s*(?:syllabus|work|tasks?|course)?\s*(?:left|remaining|bacha)', text)
        return float(match.group(1)) if match else None

    def _extract_importance(self, text: str) -> str:
        if any(w in text for w in ["final exam", "production", "critical", "high stakes", "life-changing"]):
            return "Critical"
        if any(w in text for w in ["exam", "job offer", "contract", "boss", "important"]):
            return "High"
        return "Medium"

    def _extract_urgency(self, text: str) -> str:
        if any(w in text for w in ["minutes left", "immediately", "right now", "emergency", "production down", "turant"]):
            return "Immediate"
        if any(w in text for w in ["tomorrow", "kal", "tonight", "2 hours", "deadline tonight"]):
            return "High"
        return "Medium"

    def _extract_facts_and_inferences(
        self,
        user_texts: List[str],
        task_type: Optional[str],
        importance: str,
        urgency: str,
        work_hours: Optional[float],
        time_left_hours: Optional[float],
        percentage_left: Optional[float],
        decision_statement: Optional[str]
    ) -> Tuple[List[str], List[str]]:
        stated = []
        inferred = []
        if work_hours:
            stated.append(f"Reported {work_hours} continuous work hours.")
        if percentage_left:
            stated.append(f"Reported {percentage_left}% workload remaining.")
        if decision_statement:
            stated.append(f"Decision Goal: {decision_statement}.")
        if task_type:
            inferred.append(f"Task Domain: {task_type.replace('_', ' ')}.")
        return stated, inferred

    def _extract_options(self, last_user_msg: str) -> List[str]:
        """Extracts rough competing options from 'A or B' / 'A ya B' / 'A vs B'."""
        cleaned = (last_user_msg or "").strip()
        if not cleaned:
            return []
        # Cleanly strip "ya toh " / "soch raha hoon " prefixes and enforce word boundaries
        cleaned = re.sub(
            r"^(?:ya\s+toh?|soch\s+raha\s+hoon|soch\s+rahi\s+hoon|samajh\s+nahi\s+aa\s+raha(?:\s+ki)?|decide\s+nahi\s+kar\s+pa\s+raha(?:\s+ki)?|i\s+am\s+thinking\s+(?:whether\s+to|of)|thinking\s+to)\s+",
            "",
            cleaned,
            flags=re.IGNORECASE,
        ).strip()
        m = re.search(
            r"\b(?:whether\s+(?:i\s+should\s+|to\s+)|should\s+i\s+|ki\s+)?([^,.?!;\n]{2,55}?)\s+(?:ya|or|vs\.?|versus)\s+([^,.?!;\n]{2,55}?)(?=[,.?!;\n]|$)",
            cleaned,
            flags=re.IGNORECASE,
        )
        if not m:
            return []
        opt_a = m.group(1).strip(" ?.!\"'")
        opt_b = m.group(2).strip(" ?.!\"'")
        opt_a = re.sub(
            r"^(?:whether\s+i\s+should|whether\s+to|should\s+i|shall\s+i|should\s+we|can\s+i|do\s+i|samajh\s+nahi\s+aa\s+raha\s+ki|soch\s+raha\s+hoon|soch\s+rahi\s+hoon|ya\s+toh?|toh?)\s+",
            "",
            opt_a,
            flags=re.IGNORECASE,
        ).strip()
        # Filter out trivial conjunction echoes like "tension ya pressure" when a turn mentions emotions
        if opt_a.lower() in {"a", "an", "the", "i", "we", "me", "my"} or opt_b.lower() in {"nahi", "nhi", "not", "no"}:
            return []
        if len(opt_a) >= 2 and len(opt_b) >= 2:
            return [opt_a, opt_b]
        return []

    def _pick_variant(
        self,
        options: List[str],
        seed_text: str,
        turn_index: int,
        prev_assistant_msgs: Optional[set] = None,
    ) -> str:
        """Selects a response variant deterministically while avoiding repetition."""
        if not options:
            return ""
        prev = prev_assistant_msgs or set()
        unused = [o for o in options if o.strip() not in prev]
        pool = unused if unused else options
        idx = (turn_index + sum(ord(c) for c in seed_text)) % len(pool)
        return pool[idx]

    def _generate_dialogue(
        self,
        intent: str,
        last_msg: str,
        detected_emotion: Optional[str],
        task_type: Optional[str],
        turn_index: int = 1,
        prev_assistant_msgs: Optional[set] = None,
        full_user_text: str = "",
    ) -> str:
        """Generates appropriate, non-repetitive conversational response based on intent."""
        if intent == "DECISION_SUPPORT":
            return "Analysis ready"

        # Handle greetings (including combined forms like "Hey! How are you doing today?"), physical needs, and thanks
        if (
            re.match(r"^(?:hi+|hello+|hey+|yo|namaste|good\s+(?:morning|evening|afternoon)|how\s+are\s+you|kaise\s+ho|kya\s+haal)[\s!?,.:]*(?:how\s+(?:are\s+you|r\s+u|is\s+it\s+going)(?:\s+doing)?(?:\s+today)?|kaise\s+ho|kya\s+haal(?:\s+hai)?|bro|yaar|bhai|there|bot|neurobot)?[\s!?.]*$", last_msg)
        ):
            return self._pick_variant(self.GREETING_RESPONSES, last_msg, turn_index, prev_assistant_msgs)

        if any(w in last_msg for w in ["hungry", "bhook", "starving"]):
            return self._pick_variant(self.HUNGER_RESPONSES, last_msg, turn_index, prev_assistant_msgs)

        if re.match(r"^(?:thanks|thank you|shukriya|thx|bye|goodbye)[\s!?.]*$", last_msg):
            return self._pick_variant(self.GRATITUDE_RESPONSES, last_msg, turn_index, prev_assistant_msgs)

        if intent == "INFORMATION_SEEKING":
            if any(w in last_msg for w in ["system", "neurodecide", "decision support", "risk score", "how do you work", "how does your", "how does this", "what can you do"]):
                return (
                    "NEURODECIDE combines 3 layers: (1) a 15-class bilingual English/Hinglish NLP classifier to detect your emotional state, "
                    "(2) a deterministic Decision Support Engine that computes a 0–100 Cognitive Risk Score and timing recommendation from emotion, stakes, urgency, and fatigue, "
                    "and (3) an optional Gemini 2.5 Flash layer for natural conversation & tailored checklists. "
                    "Try sharing a real dilemma (e.g., comparing two choices) to trigger a full Decision Dossier!"
                )
            return (
                "I see you're looking for specific factual details rather than a decision comparison. "
                "Tell me the exact topic or question you'd like explained and I'll break it down clearly."
            )

        if intent == "ACTION_GUIDANCE":
            if "laptop" in last_msg or "shut down" in last_msg or "stopped working" in last_msg:
                return "1. Check if the power adapter and charging LED indicator are working.\n2. Disconnect all external peripherals and hold the power button down for 20 seconds for a hard reset.\n3. Let the device cool down if it feels hot.\n4. Try powering on again or check the battery connection."
            if "train" in last_msg or "missed" in last_msg:
                return "1. Check the official transit app or ticket counter for the next available train or coach.\n2. File a refund/TDR request for the missed ticket according to railway cancellation rules.\n3. Explore alternate road or bus transit options if your arrival is time-sensitive."
            if "interview" in last_msg or "how should i prepare" in last_msg:
                return "1. Review the core job role requirements and prepare 2 concise STAR-method examples (Situation, Task, Action, Result).\n2. Practice your 90-second self-introduction and 2 insightful questions for the interviewer.\n3. Prepare your outfit, resume copies, and ensure a full night of restorative sleep."
            if "phone" in last_msg or "kho gaya" in last_msg or "lost my phone" in last_msg:
                return "1. Immediately use Google Find My Device (or iCloud Find My) to track or lock the device.\n2. Call your network provider to block your SIM card.\n3. Log out of banking and email accounts from a PC.\n4. File a quick police e-complaint/lost report for reference."
            if "password" in last_msg or "bhool" in last_msg or "forgot" in last_msg:
                return "1. Go to the login page and click 'Forgot Password / Reset'.\n2. Check your recovery email or SMS for the verification OTP.\n3. If 2FA is active, use your backup codes or authenticate via your authenticator app."
            if "assignment" in last_msg or "deadline" in last_msg or "due tomorrow" in last_msg:
                return "1. Break down the remaining assignment requirements into 3 priority sections.\n2. Work in focused 45-minute sprint blocks without distractions.\n3. Focus on completing the primary rubric criteria first before polishing formatting."
            if "exam" in last_msg or "syllabus" in last_msg or "padh" in last_msg:
                return "1. List only high-weightage chapters / past-paper topics—skip low-return details.\n2. Study in two focused 45-minute sprints with 10-minute breaks.\n3. Test yourself actively on formulas/definitions instead of passively re-reading.\n4. Protect at least 5–6 hours of sleep so your recall actually works tomorrow."
            return "Here are the immediate practical steps to take:\n1. Clearly define the exact problem and eliminate immediate risks.\n2. Take the single most critical corrective action first.\n3. Verify results before moving to subsequent steps."

        # Smart budget / hangout / food / group planning fallback (uses full multi-turn memory!)
        ctx_text = f"{full_user_text} {last_msg}".strip()
        budget_match = re.search(r"(?:rs\.?|₹|inr)\s*(\d{2,6})|(\d{2,6})\s*(?:rs\.?|rupees|inr|bucks)", ctx_text)
        if any(w in ctx_text for w in ["food", "street food", "eat", "cafe", "hangout", "friends", "friend", "party", "outing", "dinner", "lunch", "snacks", "chai", "momo", "pizza"]):
            if budget_match:
                amt = int(budget_match.group(1) or budget_match.group(2))
                group_match = re.search(r"\b(two|three|four|five|six|\d)\s*(?:of us|friends|log|people|dost)\b", ctx_text)
                count_map = {"two": 2, "three": 3, "four": 4, "five": 5, "six": 6}
                headcount = 1
                if group_match:
                    tok = group_match.group(1)
                    headcount = count_map.get(tok, int(tok) if tok.isdigit() else 1)
                per_head = f" (~Rs {amt // headcount}/person for {headcount})" if headcount > 1 and amt >= headcount else ""
                return (
                    f"With Rs {amt}{per_head}, go for a quick budget-friendly hangout: "
                    f"grab filling street food (like momos, chaat, or rolls) plus cold drinks/chai, and keep Rs 50–100 aside for travel. "
                    f"Which area are you near, or do you want indoor vs outdoor ideas?"
                )
            return (
                "For a fun quick hangout with friends, pick one spot with good street food plus a chill walk/park nearby so everyone stays happy without overspending. "
                "Tell me your budget and group size and I'll narrow down exact ideas!"
            )

        # EMOTIONAL_SUPPORT — varied non-repeating responses
        if detected_emotion and detected_emotion in self.EMOTION_RESPONSES:
            return self._pick_variant(
                self.EMOTION_RESPONSES[detected_emotion],
                last_msg,
                turn_index,
                prev_assistant_msgs,
            )

        generic_fallbacks = [
            "I got part of that—could you share one quick line with your exact goal, budget, or options so I can give a sharp answer?",
            "To give you a concrete recommendation, tell me what you're choosing between or what outcome matters most right now.",
            "I'm listening—drop the key details (options, deadline, or budget) and I'll give you a crisp plan."
        ]
        return self._pick_variant(generic_fallbacks, last_msg, turn_index, prev_assistant_msgs)
