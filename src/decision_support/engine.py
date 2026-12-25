"""
Intelligent Context-Aware Decision-Support Engine.
Fuses predicted emotion probabilities across 15 affective states with situational decision parameters,
evaluating cognitive risk, decision timing, and generating transparent recommendations.
"""

from typing import Dict, Any, List, Optional
import numpy as np


class DecisionSupportEngine:
    """
    Academic Decision-Support Engine integrating Affective State,
    Contextual Stakes, Temporal Constraints, and Cognitive Load across 15 affective classes.
    """

    def __init__(self):
        pass

    def evaluate_decision(
        self,
        predicted_emotion: str,
        emotion_confidence: float,
        emotion_probabilities: Dict[str, float],
        task_type: str = "Strategic_Planning",
        decision_importance: str = "High",
        time_pressure_level: str = "Medium",
        work_duration_hours: float = 3.0,
        cognitive_load_index: float = 5.0,
        user_goal: Optional[str] = "Make optimal choice without bias"
    ) -> Dict[str, Any]:
        """
        Synthesizes emotion + context -> Decision Support Output.
        """
        importance_weight = {
            "Low": 1.0,
            "Medium": 2.0,
            "High": 3.5,
            "Critical": 5.0
        }.get(decision_importance, 2.0)

        urgency_weight = {
            "Low": 1.0,
            "Medium": 2.0,
            "High": 3.5,
            "Immediate": 5.0
        }.get(time_pressure_level, 2.0)

        # 1. Cognitive Risk Scoring (0 to 100)
        risk_score, risk_factors = self._calculate_risk_score(
            predicted_emotion,
            emotion_confidence,
            importance_weight,
            urgency_weight,
            work_duration_hours,
            cognitive_load_index
        )

        # 2. Decision Timing & Recommendation Strategy
        timing, primary_rec, action_steps = self._generate_recommendation_strategy(
            predicted_emotion,
            emotion_confidence,
            decision_importance,
            time_pressure_level,
            work_duration_hours,
            cognitive_load_index,
            task_type
        )

        # 3. Factor-by-Factor Reasoning ("Why this recommendation?")
        reasoning_breakdown = self._generate_reasoning(
            predicted_emotion,
            emotion_confidence,
            decision_importance,
            time_pressure_level,
            work_duration_hours,
            cognitive_load_index,
            risk_score,
            primary_rec
        )

        return {
            "primary_recommendation": primary_rec,
            "decision_timing_action": timing,
            "cognitive_risk_level": "High" if risk_score > 65 else ("Medium" if risk_score > 35 else "Low"),
            "cognitive_risk_score": round(risk_score, 1),
            "key_risk_factors": risk_factors,
            "action_checklist": action_steps,
            "why_this_recommendation": reasoning_breakdown,
            "context_summary": {
                "detected_emotion": predicted_emotion,
                "confidence": round(emotion_confidence, 4),
                "task_type": task_type,
                "decision_importance": decision_importance,
                "time_pressure_level": time_pressure_level,
                "work_duration_hours": work_duration_hours,
                "cognitive_load_index": cognitive_load_index,
                "user_goal": user_goal
            },
            "disclaimer": "Academic Decision-Support Prototype: Designed for human cognitive optimization and decision clarity."
        }

    def _calculate_risk_score(
        self,
        emotion: str,
        conf: float,
        imp_w: float,
        urg_w: float,
        work_hrs: float,
        cog_load: float
    ) -> (float, List[str]):
        """Calculates multi-dimensional risk index (0 - 100)."""
        score = 20.0
        factors = []

        # Emotion-specific risk components across 15 affective states
        if emotion == "High_Stress":
            score += 35.0 * conf
            factors.append("Acute stress increases probability of cognitive tunnel vision and premature closure.")
        elif emotion == "Frustrated_Angry":
            score += 40.0 * conf
            factors.append("Elevated emotional reactivity significantly elevates impulsive risk-taking bias.")
        elif emotion == "Fatigued_Burnout":
            score += 35.0 * conf
            factors.append("Mental fatigue degrades working memory, vigilance, and error-checking capacity.")
        elif emotion == "Anxious_Uncertain":
            score += 25.0 * conf
            factors.append("Anxiety increases analysis paralysis and excessive risk-aversion.")
        elif emotion == "Sad_Demotivated":
            score += 30.0 * conf
            factors.append("Demotivated state skews judgment toward helplessness and premature abandonment of goals.")
        elif emotion == "Overwhelmed_Chaos":
            score += 38.0 * conf
            factors.append("Sensory and task overload degrades executive function and prioritization clarity.")
        elif emotion == "Guilty_Regretful":
            score += 25.0 * conf
            factors.append("Guilt induces overcompensation and reactive appeasement biases.")
        elif emotion == "Jealous_Insecure":
            score += 30.0 * conf
            factors.append("Social comparison triggers non-strategic reactive pivoting.")
        elif emotion == "Bored_Unmotivated":
            score += 20.0 * conf
            factors.append("Boredom triggers chronic procrastination and careless decision shortcuts.")
        elif emotion == "Lonely_Isolated":
            score += 22.0 * conf
            factors.append("Isolation narrows perspective without external sounding boards.")
        elif emotion == "Curious_Experimental":
            score += 10.0 * conf
            factors.append("High curiosity warrants sandbox bounds to avoid uncontrolled scope expansion.")
        elif emotion == "Relieved_Grateful":
            score -= 10.0 * conf
            factors.append("Relief and gratitude foster constructive cognitive consolidation.")
        elif emotion == "Hopeful_Confident":
            score -= 12.0 * conf
            factors.append("High confidence and positive resolve foster decisive, high-efficacy execution.")
        elif emotion == "Enthusiastic_Joyful":
            score += 15.0 * conf
            factors.append("Heightened optimism may lead to slight underestimation of downside risks.")
        elif emotion == "Calm_Focused":
            score -= 15.0 * conf
            factors.append("Calm, balanced cognitive state supports rational, multi-attribute evaluation.")

        # Contextual risk multipliers
        if imp_w >= 3.5:
            score += 15.0
            factors.append(f"High-stakes decision importance amplifies potential cost of error.")

        if urg_w >= 3.5 and emotion in ["High_Stress", "Frustrated_Angry", "Anxious_Uncertain", "Overwhelmed_Chaos"]:
            score += 12.0
            factors.append("High time pressure under negative affect compounds cognitive overload.")

        if work_hrs > 6.0:
            score += 10.0
            factors.append(f"Extended work duration ({work_hrs} hrs) induces subtle decision fatigue.")

        if cog_load > 7.5:
            score += 8.0
            factors.append(f"Heavy task complexity (Load: {cog_load}/10) strains executive function.")

        score = float(np.clip(score, 0.0, 100.0))
        return score, factors

    def _generate_recommendation_strategy(
        self,
        emotion: str,
        conf: float,
        importance: str,
        urgency: str,
        work_hrs: float,
        cog_load: float,
        task_type: str
    ) -> (str, str, List[str]):
        """Derives actionable advice based on combined state across 15 emotions."""
        
        if emotion == "High_Stress":
            if urgency in ["Immediate", "High"] and importance in ["High", "Critical"]:
                timing = "Pause 10 Minutes & Use Structured Checklist"
                rec = "Delay immediate commitment by at least 10 minutes to let acute stress settle and regain clarity. Apply an explicit objective checklist before confirming."
                steps = [
                    "Take 3 minutes to pause, step back, and take slow, steady breaths to clear your head.",
                    "List the top 3 objective criteria required for this decision.",
                    "Verify each option against written criteria rather than intuition.",
                    "If possible, request a quick second opinion before final approval."
                ]
            else:
                timing = "Postpone Decision (Short Break)"
                rec = "Take a 15–20 minute cognitive decompression break. Defer this decision until your current stress level settles and you can reassess the situation clearly."
                steps = [
                    "Step away from the current workspace or screen.",
                    "Drink water and take a brief walk.",
                    "Re-evaluate options once subjective tension subsides."
                ]

        elif emotion == "Frustrated_Angry":
            timing = "Postpone & Cool Down (Do Not Commit)"
            rec = "Hold the decision in abeyance. Strong frustration significantly skews risk perception towards aggressive or defensive outcomes."
            steps = [
                "Do not send irreversible emails, code merges, or contractual agreements right now.",
                "Write down the core issue on paper and set it aside for 30 minutes.",
                "Review the trade-offs when emotional tension subsides and you feel composed."
            ]

        elif emotion == "Fatigued_Burnout":
            timing = "Rest or Delegate (Avoid Complex Decisions)"
            rec = "Your current state shows significant decision fatigue. Either delegate the immediate step or postpone final choice until after adequate rest."
            steps = [
                "Do not perform complex quantitative or strategic trade-offs right now.",
                "Document your current draft options to resume later.",
                "Take a restorative rest or resume following your next sleep cycle."
            ]

        elif emotion == "Anxious_Uncertain":
            timing = "Structure Options & Set Decision Boundary"
            rec = "Break the decision into concrete binary sub-choices to mitigate analysis paralysis."
            steps = [
                "Define the worst-case scenario and specify concrete mitigation steps.",
                "Eliminate non-viable alternatives to reduce choice overload.",
                "Set a firm 15-minute deadline to finalize the top selected path."
            ]

        elif emotion == "Sad_Demotivated":
            timing = "Gentle Micro-Steps (Avoid Major Life Cuts)"
            rec = "When demotivated or disappointed, refrain from making permanent career or project cancellations. Focus strictly on 1 small achievable micro-action to regain agency."
            steps = [
                "Acknowledge the disappointment without engaging in harsh self-criticism.",
                "Pick ONE small 10-minute task to complete right now.",
                "Postpone irreversible choices until emotional energy resets.",
                "Reach out to a peer, friend, or mentor for perspective."
            ]

        elif emotion == "Overwhelmed_Chaos":
            timing = "Triage & Drop 50% Non-Critical Tasks"
            rec = "Acute task overload detected. Immediately apply task triage: ruthlessly prune non-essential items and focus exclusively on the single top-priority item."
            steps = [
                "Write down all active tasks on paper (brain dump).",
                "Select ONLY the top 2 urgent items due today; defer everything else.",
                "Set a 25-minute timer for Task #1 and silence all notifications.",
                "Communicate realistic timeline extensions for lower-priority deliverables."
            ]

        elif emotion == "Guilty_Regretful":
            timing = "Restorative Action & Reality Check"
            rec = "Separate valid accountability from toxic self-blame. Focus on a clear corrective action rather than ruminating over unchangeable past events."
            steps = [
                "Write down the objective error without self-deprecating narratives.",
                "Identify 1 direct restorative or compensatory step to resolve the impact.",
                "Establish a clear system safeguard to prevent recurrence.",
                "Close the incident mentally once restitution is completed."
            ]

        elif emotion == "Bored_Unmotivated":
            timing = "5-Minute Activation & Environment Shift"
            rec = "Apply the 5-Minute activation rule. Low motivation is broken by physical action. Shift your immediate workspace or break the task into small 15-minute sprints."
            steps = [
                "Commit to working on the task for exactly 5 minutes without pressure.",
                "Change your physical setting or desk position.",
                "Break the current task into 3 bite-sized 15-minute sprints.",
                "Pair execution with a small reward upon completing Sprint #1."
            ]

        elif emotion == "Lonely_Isolated":
            timing = "Collaborative Outreach / External Sounding Board"
            rec = "Break the isolation barrier before finalizing strategic moves. Consult a mentor, peer, or co-worker to validate assumptions and gain external perspective."
            steps = [
                "Schedule a 10-minute sounding board call with a trusted peer.",
                "Join a virtual co-working session or shared study space.",
                "Share your current options with someone outside the immediate problem."
            ]

        elif emotion == "Jealous_Insecure":
            timing = "Internal Benchmark Alignment (Avoid Reactive Moves)"
            rec = "Do not make strategic pivots based on external comparison or peer jealousy. Re-anchor strictly to your personal long-term North Star and unique strengths."
            steps = [
                "Audit whether this dilemma is driven by intrinsic goals or external comparison.",
                "Filter out competitors' vanity metrics and focus on your core unit goals.",
                "Refocus on your primary differentiator rather than matching others."
            ]

        elif emotion == "Relieved_Grateful":
            timing = "Consolidate Guardrails & Document Learnings"
            rec = "A crisis was successfully averted. Capitalize on this mental relief to document lessons learned and establish permanent guardrails so the situation never repeats."
            steps = [
                "Conduct a 10-minute post-mortem on why the near-miss occurred.",
                "Implement 1 permanent prevention checklist or automated alert.",
                "Express gratitude to team members or contributors who helped."
            ]

        elif emotion == "Curious_Experimental":
            timing = "Sandbox Prototype & Time-Boxed Experiment"
            rec = "Optimal creative exploration state. Run a time-boxed, low-risk sandbox experiment before committing full production resources."
            steps = [
                "Define a 2-day sandbox prototype boundary.",
                "Establish clear binary success criteria for the experiment.",
                "Evaluate empirical results before full-scale integration."
            ]

        elif emotion == "Hopeful_Confident":
            timing = "Execute with Defined Milestones"
            rec = "High self-efficacy and positive resolve detected. Capitalize on this optimal mindset to execute your primary plan with clear milestone tracking."
            steps = [
                "Commit decisively to your primary strategic choice.",
                "Establish clear intermediate milestones and checkpoints.",
                "Maintain steady pacing to ensure sustainable long-term execution."
            ]

        elif emotion == "Enthusiastic_Joyful":
            if importance in ["High", "Critical"]:
                timing = "Proceed with Premise Validation"
                rec = "High enthusiasm fosters great momentum. Perform a brief devil's advocate check to verify that key operational risks are not overlooked."
                steps = [
                    "List 2 potential pitfalls or hidden costs of the chosen path.",
                    "Confirm budget, timeline, or dependency feasibility.",
                    "Proceed confidently once validation checks pass."
                ]
            else:
                timing = "Proceed Immediately"
                rec = "Optimal creative and motivational state. Capitalize on positive momentum to execute this task."
                steps = [
                    "Execute your preferred choice.",
                    "Record action items and milestones while motivation is elevated."
                ]

        else:  # Calm_Focused
            timing = "Proceed with Standard Protocol"
            rec = "State of calm focus and cognitive clarity detected. Ideal baseline for analytical, strategic, or high-stakes decisions."
            steps = [
                "Execute the decision according to your standard operating procedure.",
                "Log the rationale and expected metrics for future review."
            ]

        return timing, rec, steps

    def _generate_reasoning(
        self,
        emotion: str,
        conf: float,
        importance: str,
        urgency: str,
        work_hrs: float,
        cog_load: float,
        risk_score: float,
        primary_rec: str
    ) -> List[Dict[str, str]]:
        """Generates transparent factor-by-factor breakdown."""
        return [
            {
                "factor": "Detected Emotional State",
                "value": f"{emotion.replace('_', ' ')} ({conf*100:.1f}% confidence)",
                "impact": f"Primary driver determining baseline cognitive readiness and bias tendencies."
            },
            {
                "factor": "Decision Importance / Stakes",
                "value": importance,
                "impact": "High stakes necessitate structured validation protocols."
            },
            {
                "factor": "Time Pressure / Urgency",
                "value": urgency,
                "impact": "Dictates whether full postponement vs. structured micro-pause is required."
            },
            {
                "factor": "Workload & Fatigue State",
                "value": f"{work_hrs} hrs continuous work | Cog Load: {cog_load}/10",
                "impact": "Contributes to cumulative mental fatigue and error probability."
            },
            {
                "factor": "Overall Cognitive Risk Index",
                "value": f"{risk_score:.1f} / 100",
                "impact": f"Synthesis of affective and contextual parameters led to: '{primary_rec}'"
            }
        ]
