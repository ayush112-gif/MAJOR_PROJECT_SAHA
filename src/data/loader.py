"""
Custom Dataset Loader and Splitter.
Handles schema validation, feature segregation, and stratified train/val/test splitting.
"""

from typing import Tuple, Dict, Any, List, Optional
import os
import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split


class CustomDataLoader:
    """
    Loads custom datasets, isolates feature sets (biometric/behavioral vs. contextual),
    and creates stratified training, validation, and test partitions.
    """

    DEFAULT_FEATURE_GROUPS = {
        "biometric_behavioral": [
            "heart_rate_bpm",
            "hrv_sdnn_ms",
            "skin_conductance_microsiemens",
            "facial_valence_score",
            "facial_arousal_score",
            "typing_speed_wpm",
            "typing_error_rate",
            "speech_pitch_hz",
            "speech_energy_db"
        ],
        "contextual": [
            "work_duration_hours",
            "sleep_hours_last_night",
            "caffeine_intake_mg",
            "cognitive_load_index",
            "task_type",
            "decision_importance",
            "time_pressure_level"
        ],
        "identifiers": [
            "participant_id",
            "session_id"
        ]
    }

    def __init__(self, filepath: str = "data/raw/custom_emotion_decision_dataset.csv", target_col: str = "target_emotion"):
        self.filepath = filepath
        self.target_col = target_col
        self.df: Optional[pd.DataFrame] = None
        self.feature_names: List[str] = []
        self.classes_: List[str] = []

    def load_data(self) -> pd.DataFrame:
        """Loads and caches dataframe from filepath."""
        if not os.path.exists(self.filepath):
            raise FileNotFoundError(f"Dataset not found at {self.filepath}")
        
        if self.filepath.endswith('.csv'):
            self.df = pd.read_csv(self.filepath)
        elif self.filepath.endswith(('.xls', '.xlsx')):
            self.df = pd.read_excel(self.filepath)
        elif self.filepath.endswith('.json'):
            self.df = pd.read_json(self.filepath)
        else:
            raise ValueError(f"Unsupported dataset format: {self.filepath}")

        if self.target_col not in self.df.columns:
            raise KeyError(f"Target column '{self.target_col}' not found in dataset columns: {list(self.df.columns)}")

        self.classes_ = sorted(self.df[self.target_col].dropna().unique().tolist())
        return self.df

    def get_splits(
        self,
        test_size: float = 0.2,
        val_size: float = 0.1,
        random_state: int = 42,
        features_subset: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        Generates stratified train, validation, and test splits.
        """
        if self.df is None:
            self.load_data()

        # Determine features to use
        exclude_cols = [self.target_col] + self.DEFAULT_FEATURE_GROUPS["identifiers"]
        available_cols = [c for c in self.df.columns if c not in exclude_cols]

        if features_subset:
            feature_cols = [c for c in features_subset if c in self.df.columns]
        else:
            feature_cols = available_cols

        self.feature_names = feature_cols

        X = self.df[feature_cols].copy()
        y = self.df[self.target_col].copy()

        # Step 1: Split into Train+Val and Test
        X_train_val, X_test, y_train_val, y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state, stratify=y
        )

        # Step 2: Split Train+Val into Train and Val
        val_ratio_adjusted = val_size / (1.0 - test_size)
        X_train, X_val, y_train, y_val = train_test_split(
            X_train_val, y_train_val, test_size=val_ratio_adjusted, random_state=random_state, stratify=y_train_val
        )

        return {
            "X_train": X_train,
            "y_train": y_train,
            "X_val": X_val,
            "y_val": y_val,
            "X_test": X_test,
            "y_test": y_test,
            "feature_names": feature_cols,
            "target_classes": self.classes_,
            "sample_counts": {
                "train": len(X_train),
                "val": len(X_val),
                "test": len(X_test),
                "total": len(self.df)
            }
        }
