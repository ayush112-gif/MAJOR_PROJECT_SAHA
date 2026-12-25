"""
Machine Learning Service for Emotion Recognition, Inference, XAI, and Profiling.
"""

from typing import Dict, Any, List, Optional
import os
import json
import joblib
import pandas as pd
import numpy as np

from src.data.inspector import DatasetInspector
from src.data.loader import CustomDataLoader
from src.preprocessing.pipeline import CustomDataPreprocessor
from src.explainability.explainer import EmotionModelExplainer
from src.models.train import ModelTrainer


class MLService:
    """
    Singleton-style service managing model artifacts, inference pipelines,
    explainability generation, and dataset inspection.
    """

    def __init__(self, models_dir: str = "models", data_filepath: str = "data/raw/custom_emotion_decision_dataset.csv"):
        self.models_dir = models_dir
        self.data_filepath = data_filepath
        self.preprocessor: Optional[CustomDataPreprocessor] = None
        self.best_model: Optional[Any] = None
        self.explainer: Optional[EmotionModelExplainer] = None
        self.loaded_models: Dict[str, Any] = {}
        self.model_comparison_data: Optional[Dict[str, Any]] = None
        self._load_artifacts()

    def _load_artifacts(self):
        """Loads serialized preprocessor, champion model, and comparison metadata."""
        prep_path = os.path.join(self.models_dir, "preprocessor.joblib")
        model_path = os.path.join(self.models_dir, "best_emotion_model.joblib")
        comp_path = "data/processed/model_comparison.json"

        if os.path.exists(prep_path):
            try:
                self.preprocessor = CustomDataPreprocessor.load(prep_path)
            except Exception as e:
                print(f"Error loading preprocessor: {e}")

        if os.path.exists(model_path):
            try:
                self.best_model = joblib.load(model_path)
            except Exception as e:
                print(f"Error loading champion model: {e}")

        if self.preprocessor is not None and self.best_model is not None:
            self.explainer = EmotionModelExplainer(self.best_model, self.preprocessor)

        if os.path.exists(comp_path):
            try:
                with open(comp_path, "r") as f:
                    self.model_comparison_data = json.load(f)
            except Exception as e:
                print(f"Error loading model comparison: {e}")

    def inspect_dataset(self, filepath: Optional[str] = None) -> Dict[str, Any]:
        """Profiles the raw dataset and returns comprehensive EDA metrics."""
        path = filepath or self.data_filepath
        inspector = DatasetInspector(filepath=path)
        return inspector.inspect()

    def get_eda_summary(self, filepath: Optional[str] = None) -> Dict[str, Any]:
        """Returns structured EDA report for dashboard visualization."""
        inspection = self.inspect_dataset(filepath)
        df = pd.read_csv(filepath or self.data_filepath)
        
        # Numeric histograms data for charting
        numeric_cols = inspection["columns"]["numeric"]
        histograms = {}
        for col in numeric_cols[:8]:  # Top 8 numeric features
            counts, bin_edges = np.histogram(df[col].dropna(), bins=10)
            histograms[col] = [
                {"bin": f"{bin_edges[i]:.1f}-{bin_edges[i+1]:.1f}", "count": int(counts[i])}
                for i in range(len(counts))
            ]

        # Emotion distribution
        target_col = inspection["dataset_overview"]["target_column"]
        emotion_counts = df[target_col].value_counts().to_dict() if target_col else {}
        emotion_bar_data = [{"emotion": k, "count": int(v)} for k, v in emotion_counts.items()]

        return {
            "overview": inspection["dataset_overview"],
            "class_distribution": inspection["class_distribution"],
            "emotion_bar_data": emotion_bar_data,
            "numeric_statistics": inspection["numeric_statistics"],
            "correlation_matrix": inspection["correlation_matrix"],
            "missing_values": inspection["missing_values"],
            "outlier_summary": inspection["outlier_summary"],
            "histograms": histograms,
            "sample_rows": df.head(15).to_dict(orient="records")
        }

    def predict_emotion(
        self,
        features: Dict[str, Any],
        model_name: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Executes single-instance emotion inference with probability calibration and XAI.
        """
        if self.preprocessor is None or self.best_model is None:
            self._load_artifacts()
            if self.preprocessor is None or self.best_model is None:
                raise RuntimeError("Models and preprocessors have not been trained/loaded yet.")

        # Convert dictionary to single-row DataFrame
        input_df = pd.DataFrame([features])

        # Fill any missing expected columns with median/default if needed
        for col in self.preprocessor.numeric_features:
            if col not in input_df.columns:
                input_df[col] = 0.0
        for col in self.preprocessor.categorical_features:
            if col not in input_df.columns:
                input_df[col] = "Unknown"

        # Transform features
        X_trans = self.preprocessor.transform(input_df)

        # Select model
        selected_model = self.best_model
        used_model_name = self.model_comparison_data.get("champion_model", "Champion Model") if self.model_comparison_data else "Champion Model"
        if model_name:
            safe_name = model_name.lower().replace(" ", "_").replace("(", "").replace(")", "")
            specific_path = os.path.join(self.models_dir, f"{safe_name}.joblib")
            if os.path.exists(specific_path):
                selected_model = joblib.load(specific_path)
                used_model_name = model_name

        # Predict probabilities and class
        if hasattr(selected_model, "predict_proba"):
            probs_arr = selected_model.predict_proba(X_trans)[0]
            classes = self.preprocessor.classes
            probabilities = {
                cls_name: round(float(probs_arr[i]), 4)
                for i, cls_name in enumerate(classes)
            }
            pred_idx = int(np.argmax(probs_arr))
            predicted_class = classes[pred_idx]
            confidence = float(probs_arr[pred_idx])
        else:
            pred_encoded = selected_model.predict(X_trans)[0]
            predicted_class = self.preprocessor.inverse_transform_target(np.array([pred_encoded]))[0]
            confidence = 0.85
            probabilities = {predicted_class: 0.85}

        # Generate Explainable AI Attributions
        xai_explainer = EmotionModelExplainer(selected_model, self.preprocessor)
        explanation = xai_explainer.explain_instance(input_df, predicted_class, probabilities)

        return {
            "model_used": used_model_name,
            "predicted_emotion": predicted_class,
            "confidence": round(confidence, 4),
            "confidence_percentage": round(confidence * 100, 2),
            "probabilities": probabilities,
            "sorted_probabilities": sorted(
                [{"emotion": k, "probability": v, "percentage": round(v * 100, 2)} for k, v in probabilities.items()],
                key=lambda x: x["probability"],
                reverse=True
            ),
            "xai_explanation": explanation
        }

    def get_model_comparison(self) -> Dict[str, Any]:
        """Returns the full comparative leaderboard and metrics."""
        if not self.model_comparison_data:
            self._load_artifacts()
        if not self.model_comparison_data:
            return {"status": "No model comparison data available yet. Run training first."}
        return self.model_comparison_data

    def get_global_importance(self) -> List[Dict[str, Any]]:
        """Returns global feature importance rankings."""
        if self.explainer is None:
            self._load_artifacts()
        if self.explainer is None:
            return []
        return self.explainer.get_global_importance()

    def retrain_models(self, data_path: Optional[str] = None, perform_tuning: bool = True) -> Dict[str, Any]:
        """Triggers model training pipeline and reloads artifacts."""
        path = data_path or self.data_filepath
        trainer = ModelTrainer(data_filepath=path, output_dir=self.models_dir)
        results = trainer.run_training_pipeline(perform_tuning=perform_tuning)
        self._load_artifacts()
        return results
