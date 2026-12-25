"""
Hybrid LLM Responder Module (Fast, Non-Blocking, Auto-Cooldown + Offline Fallback).

Preserves the core custom ML emotion classifier and deterministic DecisionSupportEngine
for emotion detection, risk scoring (0-100), and auditability, while optionally invoking
an LLM API (OpenRouter, Google Gemini, Groq, or OpenAI) for:
  1. Natural, dynamic, non-repetitive English & Hinglish conversational replies.
  2. Context-aware comparison of the user's actual competing options.
  3. Situation-specific recommendations and actionable checklists.

Speed & reliability guarantees:
  - Total wall-clock budget (default 14s) so the UI NEVER hangs forever.
  - Per-model cooldown cache (120s) skips rate-limited/timed-out models automatically.
  - Graceful fallback to the upgraded local ML + rule engine on any error.
"""

from typing import Dict, Any, List, Optional, Tuple
import json
import os
import re
import time
import requests


def _read_dotenv_dict(env_path: str = ".env") -> Dict[str, str]:
    """Reads .env dynamically into a dict (zero external dependency, live reload)."""
    values: Dict[str, str] = {}
    if not os.path.exists(env_path):
        return values
    try:
        with open(env_path, "r", encoding="utf-8") as f:
            for raw_line in f:
                line = raw_line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                key, value = line.split("=", 1)
                key = key.strip()
                value = value.strip().strip('"').strip("'")
                if key and value:
                    values[key] = value
    except Exception:
        pass
    return values


def _extract_json_object(text: str) -> Optional[Dict[str, Any]]:
    """Safely parses a JSON object from LLM text (handles optional markdown fences)."""
    if not text:
        return None
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        parsed = json.loads(cleaned)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", cleaned, flags=re.DOTALL)
        if not match:
            return None
        try:
            parsed = json.loads(match.group(0))
            return parsed if isinstance(parsed, dict) else None
        except json.JSONDecodeError:
            return None


def _is_real_key(val: str) -> bool:
    if not val:
        return False
    lower = val.lower()
    placeholders = ("your_", "paste_", "replace_", "example", "xxx", "<")
    return not any(p in lower for p in placeholders)


class HybridLLMResponder:
    """
    Calls OpenRouter, Google Gemini, Groq, or OpenAI REST APIs using `requests`.
    Never exposes API keys in responses or logs.
    """

    DEFAULT_MODELS = {
        "openrouter": "nvidia/nemotron-3.5-super-vl:free",
        "gemini": "gemini-2.5-flash",
        "groq": "llama-3.3-70b-versatile",
        "openai": "gpt-4o-mini",
    }

    # Ordered by live Hinglish/English reliability & speed (empty/429 models excluded)
    OPENROUTER_FALLBACK_CHAIN = (
        "nvidia/nemotron-3.5-super-vl:free",
        "openrouter/free",
        "recursive/flint-v1.1:free",
    )

    COOLDOWN_SECONDS = 180.0

    def __init__(self, env_path: str = ".env", timeout: float = 7.0, total_budget: float = 9.0):
        self.env_path = env_path
        self.timeout = timeout
        self.total_budget = total_budget
        # Tracks model -> unix timestamp until which it should be skipped
        self._model_cooldowns: Dict[str, float] = {}
        self._quota_exhausted_until: Dict[str, float] = {}
        # Persistent HTTP session for TLS keep-alive (saves ~0.5-1s per call!)
        self._session = requests.Session()

    def _get_env_value(self, key: str, dotenv_vals: Dict[str, str]) -> str:
        """Prefers .env values so editing .env works immediately without restart."""
        return (dotenv_vals.get(key) or os.environ.get(key) or "").strip()

    def _reload_config(self) -> Dict[str, Any]:
        """Dynamically inspects .env and OS env to pick the active provider."""
        dotenv_vals = _read_dotenv_dict(self.env_path)

        explicit_provider = self._get_env_value("LLM_PROVIDER", dotenv_vals).lower()

        raw_keys = {
            "openrouter": self._get_env_value("OPENROUTER_API_KEY", dotenv_vals),
            "gemini": self._get_env_value("GEMINI_API_KEY", dotenv_vals),
            "groq": self._get_env_value("GROQ_API_KEY", dotenv_vals),
            "openai": self._get_env_value("OPENAI_API_KEY", dotenv_vals),
        }
        keys = {k: (v if _is_real_key(v) else "") for k, v in raw_keys.items()}

        provider = ""
        if explicit_provider in keys and keys[explicit_provider]:
            provider = explicit_provider
        else:
            # Prefer fast, non-empty reliable providers first (Gemini speaks natural Hinglish fast!)
            for candidate in ("groq", "gemini", "openai", "openrouter"):
                if keys[candidate]:
                    provider = candidate
                    break

        if not provider:
            return {"enabled": False, "provider": None, "model": None, "api_key": ""}

        env_model_var = f"{provider.upper()}_MODEL"
        model = (
            self._get_env_value(env_model_var, dotenv_vals)
            or self._get_env_value("LLM_MODEL", dotenv_vals)
            or self.DEFAULT_MODELS[provider]
        )
        return {
            "enabled": True,
            "provider": provider,
            "model": model,
            "api_key": keys[provider],
        }

    def get_status(self) -> Dict[str, Any]:
        """Public-safe configuration status (never leaks secrets)."""
        cfg = self._reload_config()
        provider = cfg["provider"]
        quota_hit = bool(
            provider and time.monotonic() < self._quota_exhausted_until.get(provider, 0.0)
        )
        return {
            "llm_enabled": cfg["enabled"] and not quota_hit,
            "configured": cfg["enabled"],
            "quota_exhausted": quota_hit,
            "provider": provider or "local_fallback",
            "model": cfg["model"] or "local_ml_rule_engine",
            "mode": "local_quota_fallback" if quota_hit else ("hybrid_llm" if cfg["enabled"] else "local_only"),
        }

    def _is_cooling_down(self, model: str) -> bool:
        until = self._model_cooldowns.get(model, 0.0)
        return time.monotonic() < until

    def _mark_cooldown(self, model: str, seconds: Optional[float] = None) -> None:
        self._model_cooldowns[model] = time.monotonic() + (seconds or self.COOLDOWN_SECONDS)

    def generate_enhancement(
        self,
        messages: List[Dict[str, str]],
        emotion_info: Optional[Dict[str, Any]],
        parsed_context: Dict[str, Any],
        decision_result: Optional[Dict[str, Any]] = None,
        fast_voice: bool = False,
    ) -> Optional[Dict[str, Any]]:
        """
        Generates natural, non-repetitive reply (and tailored decision dossier fields
        when intent == DECISION_SUPPORT). Returns None on missing key, timeout, or API error.
        """
        cfg = self._reload_config()
        if not cfg["enabled"]:
            return None
        if time.monotonic() < self._quota_exhausted_until.get(cfg["provider"], 0.0):
            return None

        budget = 5.5 if fast_voice else self.total_budget
        per_req_timeout = 4.5 if fast_voice else self.timeout
        max_tokens = 380 if fast_voice else 1000

        system_prompt, user_prompt = self._build_prompts(
            messages=messages,
            emotion_info=emotion_info,
            parsed_context=parsed_context,
            decision_result=decision_result,
            fast_voice=fast_voice,
        )

        try:
            raw_text = None
            used_model = cfg["model"]

            if cfg["provider"] == "openrouter":
                raw_text, used_model = self._call_openrouter(
                    api_key=cfg["api_key"],
                    primary_model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    budget=budget,
                    per_req_timeout=per_req_timeout,
                    max_tokens=max_tokens,
                )
            elif cfg["provider"] == "gemini":
                raw_text = self._call_gemini(
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    budget=budget,
                    per_req_timeout=per_req_timeout,
                    max_tokens=450 if fast_voice else 900,
                    temperature=0.82 if fast_voice else 0.72,
                    fast_voice=fast_voice,
                )
            elif cfg["provider"] == "groq":
                raw_text = self._call_openai_compat(
                    url="https://api.groq.com/openai/v1/chat/completions",
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                )
            elif cfg["provider"] == "openai":
                raw_text = self._call_openai_compat(
                    url="https://api.openai.com/v1/chat/completions",
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                )

            if not raw_text:
                return None

            parsed = _extract_json_object(raw_text)
            if not parsed or not parsed.get("reply"):
                # Even if model returned crisp plain text instead of JSON, use it gracefully!
                plain = raw_text.strip()
                if plain and not plain.startswith("{") and len(plain) < 1200:
                    return {
                        "reply": plain,
                        "_provider": cfg["provider"],
                        "_model": used_model,
                    }
                return None

            parsed["_provider"] = cfg["provider"]
            parsed["_model"] = used_model
            return parsed
        except Exception as exc:
            safe_err = re.sub(r"([?&]key=)[^&\s]+", r"\1***REDACTED***", str(exc))
            safe_err = re.sub(r"(Bearer\s+)[A-Za-z0-9._-]+", r"\1***REDACTED***", safe_err)
            print(f"[HybridLLMResponder] Fallback to local engine ({cfg['provider']} error): {safe_err}")
            return None

    def _build_prompts(
        self,
        messages: List[Dict[str, str]],
        emotion_info: Optional[Dict[str, Any]],
        parsed_context: Dict[str, Any],
        decision_result: Optional[Dict[str, Any]],
        fast_voice: bool = False,
    ) -> Tuple[str, str]:
        intent = parsed_context.get("intent", "EMOTIONAL_SUPPORT")
        emo_label = emotion_info.get("detected_emotion") if emotion_info else "Neutral / No strong cue"
        emo_conf = emotion_info.get("confidence_percentage") if emotion_info else 0.0

        recent_turns = messages[-6:] if fast_voice else messages[-8:]
        transcript = "\n".join(
            f"{m.get('role', 'user').upper()}: {m.get('content', '').strip()}"
            for m in recent_turns
            if m.get("content")
        )

        length_rule = (
            "5. VOICE MODE: Keep `reply` super crisp — 1 to 2 natural spoken sentences only (under 35 words)!\n"
            if fast_voice
            else "5. Keep `reply` warm, human, and concise (2-4 sentences or crisp numbered steps for ACTION_GUIDANCE).\n"
        )

        system_prompt = (
            "You are NeuroBot 3D, an empathetic, sharp Affective Intelligence Decision-Support Assistant.\n"
            "CRITICAL RULES:\n"
            "1. Match the user's language naturally (English if English; Hinglish in Latin script if Hinglish).\n"
            "2. NEVER repeat previous assistant sentences or robotic boilerplate.\n"
            "3. Respond directly to the SPECIFIC facts, options, and feelings in the latest message.\n"
            "4. NEVER invent physiological sensor readings (heart rate, HRV, GSR).\n"
            f"{length_rule}"
            "6. Respond ONLY with a valid JSON object matching the exact schema requested."
        )

        if decision_result:
            risk_score = decision_result.get("cognitive_risk_score")
            risk_level = decision_result.get("cognitive_risk_level")
            timing = decision_result.get("decision_timing_action")
            task_type = parsed_context.get("task_type", "General_Context")
            options = parsed_context.get("extracted_options") or []

            user_prompt = (
                f"INTENT: {intent}\n"
                f"ML EMOTION: {emo_label} ({emo_conf}%)\n"
                f"DOMAIN: {task_type}\n"
                f"OPTIONS: {options if options else 'Infer from message'}\n"
                f"RISK SCORE: {risk_score}/100 ({risk_level})\n"
                f"TIMING: {timing}\n\n"
                f"CONVERSATION:\n{transcript}\n\n"
                "Return ONLY JSON:\n"
                "{\n"
                '  "reply": "Short warm intro (2 sentences) referencing exact dilemma and noting Decision Dossier is ready.",\n'
                '  "decision_statement": "1-line summary of exact options",\n'
                '  "primary_recommendation": "Concrete recommendation tailored to exact options and mood (2-3 sentences)",\n'
                '  "action_checklist": ["Step 1", "Step 2", "Step 3", "Step 4"],\n'
                '  "reasoning_summary": "1-2 sentences tying options to risk score"\n'
                "}"
            )
        else:
            user_prompt = (
                f"INTENT: {intent}\n"
                f"ML EMOTION: {emo_label} ({emo_conf}%)\n"
                f"STATED FACTS: {parsed_context.get('stated_facts', [])}\n\n"
                f"CONVERSATION:\n{transcript}\n\n"
                "Return ONLY JSON:\n"
                "{\n"
                '  "reply": "Fresh context-specific reply. For ACTION_GUIDANCE give 3-5 numbered steps. For EMOTIONAL_SUPPORT empathize specifically and ask 1 gentle question."\n'
                "}"
            )

        return system_prompt, user_prompt

    def _call_openrouter(
        self,
        api_key: str,
        primary_model: str,
        system_prompt: str,
        user_prompt: str,
        budget: Optional[float] = None,
        per_req_timeout: Optional[float] = None,
        max_tokens: int = 1000,
    ) -> Tuple[Optional[str], str]:
        """
        Strict total-budget OpenRouter caller with TLS keep-alive and cooldown skipping.
        """
        deadline = time.monotonic() + (budget if budget is not None else self.total_budget)
        timeout_cap = per_req_timeout if per_req_timeout is not None else self.timeout
        candidates = [primary_model] + [m for m in self.OPENROUTER_FALLBACK_CHAIN if m != primary_model]
        # Prefer models not currently cooling down; fall back to full list if all cooling
        models_to_try = [m for m in candidates if not self._is_cooling_down(m)] or candidates

        url = "https://openrouter.ai/api/v1/chat/completions"
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "NEURODECIDE Affective Decision Support",
        }

        last_err = None
        for model in models_to_try:
            remaining = deadline - time.monotonic()
            if remaining < 1.2:
                break
            req_timeout = (min(2.5, remaining), min(timeout_cap, remaining))

            payload: Dict[str, Any] = {
                "model": model,
                "temperature": 0.65,
                "max_tokens": max_tokens,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
            }

            try:
                resp = self._session.post(url, headers=headers, json=payload, timeout=req_timeout)
            except requests.RequestException as req_err:
                self._mark_cooldown(model, 60.0)
                last_err = f"{model}: {req_err}"
                continue

            if resp.status_code == 200:
                data = resp.json()
                actual_model = data.get("model") or model
                choices = data.get("choices") or []
                if choices:
                    msg_obj = choices[0].get("message") or {}
                    content = (msg_obj.get("content") or "").strip()
                    if content:
                        return content, actual_model
                # Mark empty-content model on cooldown so next turn skips straight to working model
                self._mark_cooldown(model)
                if actual_model != model:
                    self._mark_cooldown(actual_model)
                last_err = f"Empty content from {actual_model}"
                continue

            last_err = f"HTTP {resp.status_code} ({model}): {resp.text[:160]}"
            if "free-models-per-day" in resp.text or "daily" in resp.text.lower() and resp.status_code == 429:
                # Daily free quota hit — stop hammering OpenRouter for 10 min and flag status honestly
                self._quota_exhausted_until["openrouter"] = time.monotonic() + 600.0
                raise RuntimeError(last_err)
            if resp.status_code in (401, 402):
                raise RuntimeError(last_err)
            if resp.status_code in (404, 429, 503):
                self._mark_cooldown(model)

        if last_err:
            raise RuntimeError(last_err)
        return None, primary_model

    def generate_human_interview_turn(
        self,
        messages: List[Dict[str, str]],
        emotion_info: Optional[Dict[str, Any]],
        collected_slots: Dict[str, Any],
        missing_slots: List[str],
        asked_ai_replies: List[str],
        turn_count: int,
        min_turns: int = 3,
        max_turns: int = 5,
    ) -> Optional[Dict[str, Any]]:
        """
        Generates a spontaneous, Gemini-Live-style human check-in turn.
        Adapts organically to what the user just said, never repeats old phrasings,
        targets genuinely missing context, and signals when ready for emotion analysis.
        """
        cfg = self._reload_config()
        if not cfg["enabled"]:
            return None
        if cfg["provider"] == "openrouter":
            # Free-tier OpenRouter models currently return empty/429 and stall voice turns
            return None
        if time.monotonic() < self._quota_exhausted_until.get(cfg["provider"], 0.0):
            return None

        emo_label = emotion_info.get("detected_emotion") if emotion_info else "Unclear yet"
        emo_conf = emotion_info.get("confidence_percentage") if emotion_info else 0.0
        transcript = "\n".join(
            f"{m.get('role', 'user').upper()}: {m.get('content', '').strip()}"
            for m in messages[-10:]
            if m.get("content")
        )
        avoid_list = "\n".join(f"- {r}" for r in asked_ai_replies[-6:] if r) or "- (none yet)"
        known_summary = {k: v for k, v in collected_slots.items() if v}

        # Rotate natural human conversational vibes so every call & turn feels fresh
        vibes = [
            "warm & gently curious like a close friend sitting next to them",
            "calm, observant, grounding — mirror one subtle detail they mentioned",
            "light, conversational, real — like talking on a phone call (no therapy clichés)",
            "thoughtful & perceptive — ask the one angle they probably haven't paused to think about",
            "direct yet kind — cut through noise with one sharp, human question",
        ]
        chosen_vibe = vibes[(turn_count + hash(transcript[-40:]) % len(vibes)) % len(vibes)]

        can_wrap = turn_count >= min_turns
        must_wrap = turn_count >= max_turns
        wrap_rule = (
            "You MUST set `ready_for_analysis`: true now, and keep `reply` as a tiny warm bridge sentence (no new question)."
            if must_wrap
            else (
                "If you already understand the situation, feeling, AND stakes/timing or options well enough to run a deep emotion analysis, set `ready_for_analysis`: true. Otherwise keep asking naturally (`false`)."
                if can_wrap
                else "Keep `ready_for_analysis`: false and ask 1 genuinely fresh, natural follow-up question."
            )
        )

        system_prompt = (
            "You are NEURODECIDE in Live Voice Mode — talk EXACTLY like Gemini Live having a real human conversation.\n"
            "STRICT RULES:\n"
            "1. Match the user's exact language & vibe (natural Latin Hinglish if Hinglish, crisp English if English).\n"
            "2. Talk like a real human friend — NEVER sound like a survey, intake form, or robotic assistant.\n"
            "3. BANNED clichés: 'Samajh gaya', 'I understand', 'Main dhyan se sun raha hoon', 'That must be hard', 'Thank you for sharing'.\n"
            "4. Pick up ONE concrete word/number/person/detail from the user's LATEST message and weave it into your reply naturally.\n"
            "5. NEVER ask about something ALREADY in KNOWN_CONTEXT.\n"
            "6. NEVER repeat or closely paraphrase ANY line from ALREADY_SAID.\n"
            "7. Keep `reply` super natural for speech: 1 to 2 short sentences (under 32 words). No markdown, no emojis, no bullet points.\n"
            f"8. Conversational vibe for THIS turn: {chosen_vibe}.\n"
            f"9. {wrap_rule}\n"
            "10. Return ONLY valid JSON: {\"reply\": \"...\", \"ready_for_analysis\": boolean, \"focus_slot\": \"event|emotion|people|time_stakes|energy|options|wrap\"}"
        )

        user_prompt = (
            f"TURN_NUMBER: {turn_count} (min={min_turns}, max={max_turns})\n"
            f"LIVE_ML_EMOTION_HINT: {emo_label} ({emo_conf}%)\n"
            f"KNOWN_CONTEXT: {json.dumps(known_summary, ensure_ascii=False)}\n"
            f"STILL_MISSING_INFO: {missing_slots}\n"
            f"ALREADY_SAID_DO_NOT_REPEAT:\n{avoid_list}\n\n"
            f"CONVERSATION SO FAR:\n{transcript}\n\n"
            "Respond with ONLY the JSON object."
        )

        try:
            raw_text = None
            used_model = cfg["model"]
            if cfg["provider"] == "gemini":
                raw_text = self._call_gemini(
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    budget=4.8,
                    per_req_timeout=3.8,
                    max_tokens=200,
                    temperature=0.92,
                    fast_voice=True,
                )
            elif cfg["provider"] == "groq":
                raw_text = self._call_openai_compat(
                    url="https://api.groq.com/openai/v1/chat/completions",
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    temperature=0.92,
                    max_tokens=200,
                    timeout=3.8,
                )
            elif cfg["provider"] == "openai":
                raw_text = self._call_openai_compat(
                    url="https://api.openai.com/v1/chat/completions",
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    temperature=0.92,
                    max_tokens=200,
                    timeout=3.8,
                )
            if not raw_text:
                return None
            parsed = _extract_json_object(raw_text)
            if not parsed or not parsed.get("reply"):
                plain = raw_text.strip()
                if plain and not plain.startswith("{") and len(plain) < 350:
                    return {
                        "reply": plain,
                        "ready_for_analysis": must_wrap,
                        "focus_slot": "wrap" if must_wrap else (missing_slots[0] if missing_slots else "event"),
                        "_provider": cfg["provider"],
                        "_model": used_model,
                    }
                return None
            parsed["_provider"] = cfg["provider"]
            parsed["_model"] = used_model
            return parsed
        except Exception as exc:
            safe_err = re.sub(r"([?&]key=)[^&\s]+", r"\1***REDACTED***", str(exc))
            safe_err = re.sub(r"(Bearer\s+)[A-Za-z0-9._-]+", r"\1***REDACTED***", safe_err)
            print(f"[HybridLLMResponder] Interview turn fallback ({cfg['provider']}): {safe_err}")
            return None

    def generate_deep_emotion_reveal(
        self,
        messages: List[Dict[str, str]],
        emotion_info: Dict[str, Any],
    ) -> Optional[Dict[str, Any]]:
        """
        Delivers the combined ML emotion analysis in a genuinely warm, human voice
        and naturally asks consent before offering a tailored decision plan.
        """
        cfg = self._reload_config()
        if not cfg["enabled"] or cfg["provider"] == "openrouter":
            return None
        if time.monotonic() < self._quota_exhausted_until.get(cfg["provider"], 0.0):
            return None

        emo_label = (emotion_info.get("detected_emotion") or "Calm_Focused").replace("_", " ")
        conf = emotion_info.get("confidence_percentage", 0)
        top2 = (emotion_info.get("sorted_probabilities") or [])[:2]
        cues = (emotion_info.get("key_cues") or [])[:3]
        transcript = "\n".join(
            f"{m.get('role', 'user').upper()}: {m.get('content', '').strip()}"
            for m in messages[-10:]
            if m.get("content")
        )

        system_prompt = (
            "You are NEURODECIDE speaking out loud like a warm, perceptive human friend (Gemini Live style).\n"
            "Reflect briefly on the exact situation they just opened up about, share their REAL detected emotion + exact confidence % naturally (do NOT invent any other numbers or sensors), and gently ask if they want you to walk through their best tailored decision/options next.\n"
            "Match their exact language (natural Latin Hinglish or English). 2 to 3 crisp spoken sentences only (under 50 words). No markdown, no emojis.\n"
            "Avoid robotic phrasing like 'Maine tumhari poori baat dhyan se samjhi' or 'Deep analysis ke hisaab se'.\n"
            "Return ONLY valid JSON: {\"reply\": \"...\"}"
        )
        user_prompt = (
            f"ML_PRIMARY_EMOTION: {emo_label} ({conf}%)\n"
            f"TOP_2: {top2}\n"
            f"DETECTED_CUES: {cues}\n\n"
            f"CONVERSATION:\n{transcript}\n\n"
            "Return ONLY JSON."
        )
        try:
            raw_text = None
            if cfg["provider"] == "gemini":
                raw_text = self._call_gemini(
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    budget=4.8,
                    per_req_timeout=3.8,
                    max_tokens=200,
                    temperature=0.85,
                    fast_voice=True,
                )
            elif cfg["provider"] == "groq":
                raw_text = self._call_openai_compat(
                    url="https://api.groq.com/openai/v1/chat/completions",
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    temperature=0.85,
                    max_tokens=200,
                    timeout=3.8,
                )
            elif cfg["provider"] == "openai":
                raw_text = self._call_openai_compat(
                    url="https://api.openai.com/v1/chat/completions",
                    api_key=cfg["api_key"],
                    model=cfg["model"],
                    system_prompt=system_prompt,
                    user_prompt=user_prompt,
                    temperature=0.85,
                    max_tokens=200,
                    timeout=3.8,
                )
            parsed = _extract_json_object(raw_text or "")
            if parsed and parsed.get("reply"):
                parsed["_provider"] = cfg["provider"]
                parsed["_model"] = cfg["model"]
                return parsed
            return None
        except Exception as exc:
            safe_err = re.sub(r"([?&]key=)[^&\s]+", r"\1***REDACTED***", str(exc))
            safe_err = re.sub(r"(Bearer\s+)[A-Za-z0-9._-]+", r"\1***REDACTED***", safe_err)
            print(f"[HybridLLMResponder] Emotion reveal fallback ({cfg['provider']}): {safe_err}")
            return None

    def _call_gemini(
        self,
        api_key: str,
        model: str,
        system_prompt: str,
        user_prompt: str,
        budget: Optional[float] = None,
        per_req_timeout: Optional[float] = None,
        max_tokens: int = 900,
        temperature: float = 0.72,
        fast_voice: bool = False,
    ) -> Optional[str]:
        deadline = time.monotonic() + (budget if budget is not None else self.total_budget)
        timeout_cap = per_req_timeout if per_req_timeout is not None else self.timeout
        candidates = [model] + [
            m for m in ("gemini-2.5-flash", "gemini-flash-latest") if m != model
        ]
        models_to_try = [m for m in candidates if not self._is_cooling_down(m)] or candidates

        base_gen_cfg: Dict[str, Any] = {
            "temperature": temperature,
            "maxOutputTokens": max_tokens,
            "responseMimeType": "application/json",
        }

        last_err = None
        for m in models_to_try:
            remaining = deadline - time.monotonic()
            if remaining < 1.2:
                break
            gen_cfg = dict(base_gen_cfg)
            if fast_voice and "2.5" in m:
                gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}
            payload = {
                "system_instruction": {"parts": [{"text": system_prompt}]},
                "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
                "generationConfig": gen_cfg,
            }
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent"
            try:
                resp = requests.post(
                    url,
                    headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                    json=payload,
                    timeout=(min(2.5, remaining), min(timeout_cap, remaining)),
                )
            except requests.RequestException as req_err:
                self._mark_cooldown(m, 30.0)
                last_err = f"{m}: {req_err}"
                continue

            if resp.status_code == 200:
                data = resp.json()
                candidates_out = data.get("candidates") or []
                if not candidates_out:
                    return None
                parts = candidates_out[0].get("content", {}).get("parts") or []
                return "".join(p.get("text", "") for p in parts).strip() or None
            last_err = f"HTTP {resp.status_code} ({m}): {resp.text[:160]}"
            if resp.status_code == 400 and "thinkingConfig" in resp.text and "thinkingConfig" in gen_cfg:
                # Retry cleanly without thinkingConfig if model rejects it
                gen_cfg.pop("thinkingConfig", None)
                payload["generationConfig"] = gen_cfg
                resp2 = requests.post(
                    url,
                    headers={"x-goog-api-key": api_key, "Content-Type": "application/json"},
                    json=payload,
                    timeout=(min(2.5, remaining), min(timeout_cap, remaining)),
                )
                if resp2.status_code == 200:
                    parts = ((resp2.json().get("candidates") or [{}])[0].get("content") or {}).get("parts") or []
                    return "".join(p.get("text", "") for p in parts).strip() or None
            if resp.status_code in (404, 429, 503):
                # Keep transient 429/503 cooldown short so Gemini recovers quickly after brief spikes
                wait_s = 180.0 if resp.status_code == 404 else (15.0 if resp.status_code == 503 else 25.0)
                self._mark_cooldown(m, wait_s)
                continue
            if resp.status_code not in (400, 500):
                break
        if last_err:
            raise RuntimeError(last_err)
        return None

    def _call_openai_compat(
        self,
        url: str,
        api_key: str,
        model: str,
        system_prompt: str,
        user_prompt: str,
        temperature: float = 0.7,
        max_tokens: int = 1000,
        timeout: Optional[float] = None,
    ) -> Optional[str]:
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": model,
            "temperature": temperature,
            "max_tokens": max_tokens,
            "response_format": {"type": "json_object"},
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        t_cap = timeout if timeout is not None else self.timeout
        resp = requests.post(url, headers=headers, json=payload, timeout=(min(3.0, t_cap), t_cap))
        if resp.status_code != 200:
            raise RuntimeError(f"HTTP {resp.status_code}: {resp.text[:160]}")
        data = resp.json()
        choices = data.get("choices") or []
        if not choices:
            return None
        return (choices[0].get("message", {}).get("content") or "").strip() or None
