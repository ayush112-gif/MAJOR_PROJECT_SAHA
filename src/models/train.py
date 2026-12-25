"""
Multi-Model Training, Cross-Validation, and Hyperparameter Optimization Pipeline.
Trains, evaluates, tunes, and serializes multiple emotion recognition classifiers.
"""

from typing import Dict, Any, List, Optional, Tuple
import os
import json
import joblib
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.svm import SVC
from sklearn.neighbors import KNeighborsClassifier
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.neural_network import MLPClassifier
from xgboost import XGBClassifier
from sklearn.model_selection import StratifiedKFold, cross_val_score, GridSearchCV

from src.data.loader import CustomDataLoader
from src.preprocessing.pipeline import CustomDataPreprocessor
from src.evaluation.metrics import ModelEvaluator


class ModelTrainer:
    """
    Orchestrates end-to-end model training across 7 algorithms, conducts 5-fold CV,
    performs hyperparameter optimization, evaluates on a held-out test split,
    and saves best model weights & performance leaderboards.
    """

    def __init__(
        self,
        data_filepath: str = "data/raw/custom_emotion_decision_dataset.csv",
        output_dir: str = "models",
        random_state: int = 42
    ):
        self.data_filepath = data_filepath
        self.output_dir = output_dir
        self.random_state = random_state
        self.preprocessor: Optional[CustomDataPreprocessor] = None
        self.evaluator: Optional[ModelEvaluator] = None
        self.trained_models: Dict[str, Any] = {}
        self.evaluation_results: List[Dict[str, Any]] = []
        self.best_model_name: Optional[str] = None
        self.best_model: Optional[Any] = None

    def get_candidate_models(self) -> Dict[str, Any]:
        """Defines the suite of candidate models."""
        return {
            "Logistic Regression": LogisticRegression(
                C=1.0, max_iter=1000, random_state=self.random_state
            ),
            "Support Vector Machine": SVC(
                C=2.0, kernel="rbf", probability=True, random_state=self.random_state
            ),
            "K-Nearest Neighbors": KNeighborsClassifier(
                n_neighbors=5, weights="distance"
            ),
            "Random Forest": RandomForestClassifier(
                n_estimators=150, max_depth=12, random_state=self.random_state, n_jobs=-1
            ),
            "Gradient Boosting": GradientBoostingClassifier(
                n_estimators=120, learning_rate=0.1, max_depth=4, random_state=self.random_state
            ),
            "XGBoost": XGBClassifier(
                n_estimators=150, learning_rate=0.08, max_depth=5,
                eval_metric="mlogloss", random_state=self.random_state, n_jobs=-1
            ),
            "Multi-Layer Perceptron": MLPClassifier(
                hidden_layer_sizes=(128, 64), max_iter=600,
                activation="relu", alpha=0.001, random_state=self.random_state
            )
        }

    def run_training_pipeline(self, perform_tuning: bool = True) -> Dict[str, Any]:
        """
        Executes the complete experimental pipeline:
        1. Loads data and splits into train/val/test
        2. Fits preprocessor
        3. Runs 5-Fold Cross Validation
        4. Performs Hyperparameter Optimization for top candidates
        5. Trains and tests all candidate models
        6. Selects the champion model based on Macro F1
        7. Saves serialized artifacts
        """
        os.makedirs(self.output_dir, exist_ok=True)
        os.makedirs("data/processed", exist_ok=True)

        # 1. Load Data
        loader = CustomDataLoader(filepath=self.data_filepath)
        splits = loader.get_splits(test_size=0.2, val_size=0.1, random_state=self.random_state)
        
        X_train_raw = splits["X_train"]
        y_train_raw = splits["y_train"]
        X_val_raw = splits["X_val"]
        y_val_raw = splits["y_val"]
        X_test_raw = splits["X_test"]
        y_test_raw = splits["y_test"]
        target_classes = splits["target_classes"]

        # 2. Preprocess Data
        self.preprocessor = CustomDataPreprocessor(scaler_type="standard")
        self.preprocessor.fit(X_train_raw, y_train_raw)
        self.preprocessor.save(os.path.join(self.output_dir, "preprocessor.joblib"))

        X_train = self.preprocessor.transform(X_train_raw)
        y_train = self.preprocessor.transform_target(y_train_raw)

        X_val = self.preprocessor.transform(X_val_raw)
        y_val = self.preprocessor.transform_target(y_val_raw)

        X_test = self.preprocessor.transform(X_test_raw)
        y_test = self.preprocessor.transform_target(y_test_raw)

        # Save processed test and train datasets for reproducibility
        X_test_raw.to_csv("data/processed/X_test_raw.csv", index=False)
        y_test_raw.to_csv("data/processed/y_test_raw.csv", index=False)

        self.evaluator = ModelEvaluator(target_names=self.preprocessor.classes)

        # Combine train + val for 5-fold CV & final model fitting
        X_train_full = np.vstack([X_train, X_val])
        y_train_full = np.concatenate([y_train, y_val])

        candidates = self.get_candidate_models()
        self.evaluation_results = []
        cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=self.random_state)

        print(f"Starting Multi-Model Training across {len(candidates)} algorithms...")

        # 3. Model Training & Cross Validation
        for name, model in candidates.items():
            print(f"--> Training & Cross-Validating: {name}")
            cv_scores = cross_val_score(model, X_train_full, y_train_full, cv=cv, scoring="f1_macro", n_jobs=-1)
            cv_mean = float(np.mean(cv_scores))
            cv_std = float(np.std(cv_scores))

            # Fit model on training set
            model.fit(X_train_full, y_train_full)
            self.trained_models[name] = model

            # Predict on test set
            y_pred = model.predict(X_test)
            y_proba = model.predict_proba(X_test) if hasattr(model, "predict_proba") else None

            # Comprehensive Evaluation
            metrics = self.evaluator.evaluate(y_test, y_pred, y_proba, model_name=name)
            metrics["cv_f1_macro_mean"] = round(cv_mean, 4)
            metrics["cv_f1_macro_std"] = round(cv_std, 4)
            self.evaluation_results.append(metrics)

        # 4. Hyperparameter Optimization for Champion candidate (Random Forest & XGBoost)
        if perform_tuning:
            print("--> Performing Hyperparameter Optimization on top Ensemble Models...")
            rf_param_grid = {
                'n_estimators': [100, 200],
                'max_depth': [10, 15, None],
                'min_samples_split': [2, 5]
            }
            grid_rf = GridSearchCV(
                RandomForestClassifier(random_state=self.random_state),
                rf_param_grid,
                cv=cv,
                scoring='f1_macro',
                n_jobs=-1
            )
            grid_rf.fit(X_train_full, y_train_full)
            best_rf = grid_rf.best_estimator_
            self.trained_models["Random Forest (Tuned)"] = best_rf

            y_pred_tuned_rf = best_rf.predict(X_test)
            y_proba_tuned_rf = best_rf.predict_proba(X_test)
            tuned_rf_metrics = self.evaluator.evaluate(y_test, y_pred_tuned_rf, y_proba_tuned_rf, model_name="Random Forest (Tuned)")
            tuned_rf_metrics["best_params"] = grid_rf.best_params_
            tuned_rf_metrics["cv_f1_macro_mean"] = round(float(grid_rf.best_score_), 4)
            self.evaluation_results.append(tuned_rf_metrics)

            # XGBoost Tuning
            xgb_param_grid = {
                'n_estimators': [100, 180],
                'max_depth': [4, 6],
                'learning_rate': [0.05, 0.1]
            }
            grid_xgb = GridSearchCV(
                XGBClassifier(eval_metric='mlogloss', random_state=self.random_state),
                xgb_param_grid,
                cv=cv,
                scoring='f1_macro',
                n_jobs=-1
            )
            grid_xgb.fit(X_train_full, y_train_full)
            best_xgb = grid_xgb.best_estimator_
            self.trained_models["XGBoost (Tuned)"] = best_xgb

            y_pred_tuned_xgb = best_xgb.predict(X_test)
            y_proba_tuned_xgb = best_xgb.predict_proba(X_test)
            tuned_xgb_metrics = self.evaluator.evaluate(y_test, y_pred_tuned_xgb, y_proba_tuned_xgb, model_name="XGBoost (Tuned)")
            tuned_xgb_metrics["best_params"] = grid_xgb.best_params_
            tuned_xgb_metrics["cv_f1_macro_mean"] = round(float(grid_xgb.best_score_), 4)
            self.evaluation_results.append(tuned_xgb_metrics)

        # 5. Select Champion Model based on Test Macro F1
        sorted_results = sorted(self.evaluation_results, key=lambda x: x["f1_macro"], reverse=True)
        champion_metric = sorted_results[0]
        self.best_model_name = champion_metric["model_name"]
        self.best_model = self.trained_models[self.best_model_name]

        print(f"==> Champion Model Selected: {self.best_model_name} (Macro F1: {champion_metric['f1_macro']:.4f})")

        # 6. Save Artifacts
        joblib.dump(self.best_model, os.path.join(self.output_dir, "best_emotion_model.joblib"))
        
        # Save all models
        for m_name, m_obj in self.trained_models.items():
            safe_name = m_name.lower().replace(" ", "_").replace("(", "").replace(")", "")
            joblib.dump(m_obj, os.path.join(self.output_dir, f"{safe_name}.joblib"))

        # Save comparison results JSON & CSV
        comparison_table = ModelEvaluator.create_comparison_table(self.evaluation_results)
        comparison_table.to_csv("data/processed/model_comparison.csv", index=False)

        summary_payload = {
            "champion_model": self.best_model_name,
            "target_classes": self.preprocessor.classes,
            "total_models_evaluated": len(self.evaluation_results),
            "results": self.evaluation_results,
            "comparison_table": comparison_table.to_dict(orient="records")
        }

        with open("data/processed/model_comparison.json", "w") as f:
            json.dump(summary_payload, f, indent=2)

        return summary_payload


if __name__ == "__main__":
    trainer = ModelTrainer()
    results = trainer.run_training_pipeline()
    print("Training pipeline finished successfully.")
