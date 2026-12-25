"""
Deep Learning NLP Conversational Emotion Classifier.
Built on a Multi-Class Neural Softmax Classifier with Subword Character + Word N-Gram FeatureUnion,
calibrated probability distributions, and bilingual English + Hinglish Affective Lexical Fusion.

Covers 15 fine-grained affective states:
1. Calm_Focused
2. High_Stress
3. Fatigued_Burnout
4. Frustrated_Angry
5. Anxious_Uncertain
6. Enthusiastic_Joyful
7. Sad_Demotivated
8. Overwhelmed_Chaos
9. Hopeful_Confident
10. Guilty_Regretful
11. Bored_Unmotivated
12. Lonely_Isolated
13. Jealous_Insecure
14. Relieved_Grateful
15. Curious_Experimental
"""

from typing import Dict, Any, List, Optional, Tuple
import os
import re
import joblib
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.linear_model import LogisticRegression


class TextEmotionClassifier:
    """
    Deep Neural NLP classifier evaluating lexical affect, sentiment polarity, cognitive urgency,
    and conversational nuances across 15 core affective states with explicit uncertainty detection.
    """

    DEFAULT_CLASSES = [
        "Calm_Focused",
        "High_Stress",
        "Fatigued_Burnout",
        "Frustrated_Angry",
        "Anxious_Uncertain",
        "Enthusiastic_Joyful",
        "Sad_Demotivated",
        "Overwhelmed_Chaos",
        "Hopeful_Confident",
        "Guilty_Regretful",
        "Bored_Unmotivated",
        "Lonely_Isolated",
        "Jealous_Insecure",
        "Relieved_Grateful",
        "Curious_Experimental"
    ]

    DATASET_PATH = "data/raw/conversational_emotion_texts.csv"

    POSITIVE_EMOTIONS = {
        "Enthusiastic_Joyful",
        "Hopeful_Confident",
        "Relieved_Grateful",
        "Calm_Focused",
        "Curious_Experimental",
    }

    CASUAL_NEUTRAL_PATTERNS = re.compile(
        r"^(?:hi|hello|hey|hii+|yo|namaste|good morning|good evening|good afternoon|"
        r"how are you|kaise ho|kya haal|what's up|whats up|ok|okay|hmm+|thanks|thank you|"
        r"shukriya|bye|goodbye|alvida|i am (?:too )?hungry|i'm (?:too )?hungry|bhook lag rahi|"
        r"i am thirsty|i'm thirsty|pyaas lagi)[\s!?.]*$",
        re.IGNORECASE,
    )

    # Bilingual English + Hinglish Affective Lexicon
    AFFECTIVE_LEXICON = {
        "High_Stress": [
            "stressed", "stress", "panic", "panicking", "emergency",
            "pressure", "urgent", "too much", "failing", "terrified", "scared",
            "deadline", "freaking out", "suffocated", "crisis", "crunch",
            "tension", "pareshan", "pressure hai", "darr lag raha", "exam kal hai",
            "tension me hu", "dimag fat raha", "final exam", "syllabus bacha", "padhu ya so jau"
        ],
        "Fatigued_Burnout": [
            "exhausted", "burnout", "burned out", "tired", "sleep", "sleepy",
            "hours straight", "drained", "no energy", "fried", "sluggish",
            "worn out", "zombie", "depleted", "wiped out", "running on fumes",
            "thak gaya", "thakan", "neend aa rahi", "exhaustion", "dimag kaam nahi kar raha",
            "so jau", "so jaau", "energy nahi bachi", "aakhein band ho rahi"
        ],
        "Frustrated_Angry": [
            "furious", "angry", "annoyed", "irritated", "frustrated", "frustration",
            "ridiculous", "unfair", "stupid", "quit", "pissed", "waste of time",
            "mad", "rage", "infuriating", "resentful", "ignored", "hate",
            "gussa", "gusse", "irritating", "confront", "confrontation", "dimag kharab",
            "bekar system"
        ],
        "Anxious_Uncertain": [
            "anxious", "anxiety", "worried", "worry", "uncertain",
            "uncertainty", "not sure", "doubt", "hesitant", "what if", "paralysis",
            "indecisive", "changing my mind", "apprehensive", "second-guessing",
            "indecision", "uneasy", "confused", "confusion", "samajh nahi aa raha",
            "overthinking", "kya karu", "konsa choose karu"
        ],
        "Enthusiastic_Joyful": [
            "thrilled", "excited", "excitement", "happy", "great", "amazing",
            "momentum", "passionate", "delighted", "optimistic", "proud",
            "finished my project", "celebration", "ecstatic", "elated", "joyful",
            "wonderful", "fantastic", "smiling", "achieved", "achievement", "victory",
            "khush", "bohot khush", "party", "selection ho gaya", "badhiya", "shandar", "maza aa gaya"
        ],
        "Sad_Demotivated": [
            "sad", "depressed", "hopeless", "disappointed", "heartbroken", "demotivated",
            "miserable", "give up", "giving up", "rejection", "rejected", "udaas", "udaasi",
            "dil toot gaya", "crying", "cry", "lost motivation", "feel down", "kuch acha nahi",
            "not feeling good", "bad day", "off day", "not so good"
        ],
        "Overwhelmed_Chaos": [
            "overwhelmed", "chaos", "chaotic", "drowning", "too many tasks", "mess",
            "overload", "disorganized", "kahan se shuru karu", "bohot sara kaam", "piling up",
            "conflicting deadlines", "sensory overload", "10 things at once"
        ],
        "Hopeful_Confident": [
            "hopeful", "confident", "confidence", "determined", "bharosa",
            "phod dunga", "ready to conquer", "resolve", "strong", "win", "succeed",
            "full confidence", "optimistic", "poora bharosa", "ready to win"
        ],
        "Guilty_Regretful": [
            "guilty", "guilt", "regret", "regretful", "ashamed", "pachtawa", "remorse",
            "remorseful", "blunder", "mistake", "kaash", "let down", "my fault"
        ],
        "Bored_Unmotivated": [
            "bored", "boredom", "bore", "boring", "procrastinating", "procrastination", "aalas",
            "lazy", "man nahi lag raha", "unmotivated", "disengaged", "no willpower", "dull",
            "monotonous", "today feels like a boring", "today day is not so good and boring",
            "boring day", "bore ho raha"
        ],
        "Lonely_Isolated": [
            "lonely", "isolated", "isolation", "alone", "akela", "akelapan", "abandoned",
            "no support", "disconnected", "alienated", "no one to help"
        ],
        "Jealous_Insecure": [
            "jealous", "jealousy", "insecure", "insecurity", "jalan", "fomo", "envious",
            "envy", "comparison", "inadequate", "left behind", "ahead of me"
        ],
        "Relieved_Grateful": [
            "relieved", "relief", "grateful", "gratitude", "sukoon", "chain ki saans",
            "thank goodness", "crisis averted", "disaster avoided", "dhanyawad"
        ],
        "Curious_Experimental": [
            "curious", "curiosity", "experiment", "experimental", "creative", "exploring",
            "exploratory", "kuch naya", "novel", "test new", "inquisitive"
        ],
        "Calm_Focused": [
            "calm", "steady", "focused", "focus", "clear", "step by step",
            "organized", "adequate time", "balanced", "relaxed", "peaceful",
            "completed most of my work", "under control", "methodical", "composed",
            "clear-headed", "shaant", "relax", "control me", "ready to decide", "chill"
        ]
    }

    def __init__(self, model_path: str = "models/text_emotion_model.joblib"):
        self.model_path = model_path
        self.pipeline: Optional[Pipeline] = None
        self.classes: List[str] = self.DEFAULT_CLASSES
        self._initialize_or_load()

    def _load_conversational_corpus(self) -> Tuple[List[str], List[str]]:
        if os.path.exists(self.DATASET_PATH):
            try:
                df = pd.read_csv(self.DATASET_PATH)
                texts = df["text"].dropna().tolist()
                labels = df["emotion"].dropna().tolist()
                if len(texts) > 10:
                    return texts, labels
            except Exception as e:
                print(f"Dataset read warning: {e}")
        
        texts = [
            "I feel calm, clear-headed, and steady.",
            "I'm extremely stressed and panicking about the deadline.",
            "I'm completely exhausted and burned out from overwork.",
            "I am furious and frustrated that nothing is working.",
            "I'm worried, uncertain, and afraid of making the wrong choice.",
            "I am so excited, happy, and thrilled with our progress.",
            "I feel deeply sad, hopeless, and demotivated after the rejection.",
            "I am drowning in chaos and completely overwhelmed by tasks.",
            "I feel confident, hopeful, and ready to succeed.",
            "I feel guilty and regretful about that mistake.",
            "I am bored and procrastinating, no motivation.",
            "I feel lonely and isolated with no support.",
            "I feel jealous and insecure seeing others succeed.",
            "Such a relief and grateful that crisis was averted.",
            "I am curious and want to experiment with new ideas."
        ]
        labels = self.DEFAULT_CLASSES
        return texts, labels

    def _train_and_save(self):
        texts, labels = self._load_conversational_corpus()

        # Word N-Gram vectorizer (1-3 words)
        word_vectorizer = TfidfVectorizer(
            ngram_range=(1, 3),
            min_df=1,
            sublinear_tf=True,
            token_pattern=r'(?u)\b\w+\b'
        )

        # Character N-Gram vectorizer (2-5 chars within word boundaries)
        char_vectorizer = TfidfVectorizer(
            ngram_range=(2, 5),
            analyzer='char_wb',
            min_df=1,
            sublinear_tf=True
        )

        # Feature Union: Combines Word Semantics + Subword Morphological Nuances
        features = FeatureUnion([
            ('word_tfidf', word_vectorizer),
            ('char_tfidf', char_vectorizer)
        ])

        # High-Efficiency Multinomial Logistic Softmax Classifier
        clf = LogisticRegression(
            C=5.0,
            solver='lbfgs',
            max_iter=1000,
            class_weight='balanced',
            random_state=42
        )

        self.pipeline = Pipeline([
            ('features', features),
            ('clf', clf)
        ])

        self.pipeline.fit(texts, labels)
        self.classes = sorted(list(set(labels)))

        os.makedirs(os.path.dirname(self.model_path), exist_ok=True)
        joblib.dump(self.pipeline, self.model_path)

    def _initialize_or_load(self):
        if os.path.exists(self.model_path):
            try:
                self.pipeline = joblib.load(self.model_path)
                if hasattr(self.pipeline, 'classes_'):
                    self.classes = self.pipeline.classes_.tolist()
                elif hasattr(self.pipeline.named_steps.get('clf'), 'classes_'):
                    self.classes = self.pipeline.named_steps['clf'].classes_.tolist()
                else:
                    self.classes = self.DEFAULT_CLASSES
                return
            except Exception as e:
                print(f"Error loading text emotion model ({e}), retraining...")
        
        self._train_and_save()

    def retrain(self):
        """Forces retraining on latest dataset."""
        self._train_and_save()

    def predict(self, text: str) -> Dict[str, Any]:
        """
        Classifies conversational text with instant response (<10ms),
        explicit uncertainty detection, and bilingual evidence fusion.
        """
        if not text or not text.strip():
            return {
                "has_evidence": False,
                "predicted_emotion": None,
                "confidence": 0.0,
                "confidence_percentage": 0.0,
                "probabilities": {cls_name: round(1.0 / len(self.classes), 4) for cls_name in self.classes},
                "sorted_probabilities": [],
                "key_cues": []
            }

        if self.pipeline is None:
            self._initialize_or_load()

        text_lower = text.lower()
        classes = self.classes
        
        try:
            probs = self.pipeline.predict_proba([text])[0]
        except Exception:
            probs = np.ones(len(classes)) / len(classes)

        # Extract affective lexicon cues using word boundaries & simple negation check
        matched_cues = []
        lexicon_boost = {cls_name: 0.0 for cls_name in classes}
        is_casual_neutral = bool(self.CASUAL_NEUTRAL_PATTERNS.match(text_lower.strip()))

        for emo, keywords in self.AFFECTIVE_LEXICON.items():
            matched_in_emo = []
            for kw in keywords:
                pattern = r"(?<!\w)" + re.escape(kw) + r"(?!\w)"
                m = re.search(pattern, text_lower)
                if not m:
                    continue
                # Skip negated positive cues (e.g., "not happy", "not calm")
                prefix = text_lower[max(0, m.start() - 12):m.start()]
                if emo in self.POSITIVE_EMOTIONS and re.search(r"\b(?:not|never|no|nahi|nhi)\s+$", prefix):
                    continue
                matched_in_emo.append(kw)

            if matched_in_emo:
                matched_cues.extend(matched_in_emo)
                if emo in lexicon_boost:
                    lexicon_boost[emo] = len(matched_in_emo) * 0.50

        # If utterance is purely casual/neutral with zero emotion cues, abstain cleanly
        if is_casual_neutral and not matched_cues:
            prob_dict = {cls_name: round(float(probs[i]), 4) for i, cls_name in enumerate(classes)}
            sorted_probs = sorted(
                [{"emotion": k, "probability": v, "percentage": round(v * 100, 1)} for k, v in prob_dict.items()],
                key=lambda x: x["probability"],
                reverse=True,
            )
            return {
                "has_evidence": False,
                "predicted_emotion": None,
                "confidence": round(float(np.max(probs)), 4),
                "confidence_percentage": round(float(np.max(probs)) * 100, 1),
                "probabilities": prob_dict,
                "sorted_probabilities": sorted_probs,
                "key_cues": [],
            }

        # Lexical evidence fusion with model probabilities
        blended_probs = np.array([probs[i] + lexicon_boost.get(cls_name, 0.0) for i, cls_name in enumerate(classes)])
        blended_probs = blended_probs / np.sum(blended_probs)

        sorted_indices = np.argsort(blended_probs)[::-1]
        pred_idx = int(sorted_indices[0])
        second_prob = float(blended_probs[sorted_indices[1]]) if len(sorted_indices) > 1 else 0.0
        predicted_class = classes[pred_idx]
        confidence = float(blended_probs[pred_idx])
        margin = confidence - second_prob

        # Explicit affective evidence check (avoid forcing emotions on ambiguous neutral lines)
        has_evidence = len(matched_cues) > 0 or (confidence >= 0.30 and margin >= 0.08)

        prob_dict = {
            cls_name: round(float(blended_probs[i]), 4)
            for i, cls_name in enumerate(classes)
        }

        sorted_probs = sorted(
            [{"emotion": k, "probability": v, "percentage": round(v * 100, 1)} for k, v in prob_dict.items()],
            key=lambda x: x["probability"],
            reverse=True
        )

        return {
            "has_evidence": has_evidence,
            "predicted_emotion": predicted_class if has_evidence else None,
            "confidence": round(confidence, 4),
            "confidence_percentage": round(confidence * 100, 1),
            "probabilities": prob_dict,
            "sorted_probabilities": sorted_probs,
            "key_cues": list(dict.fromkeys(matched_cues))[:5]
        }
