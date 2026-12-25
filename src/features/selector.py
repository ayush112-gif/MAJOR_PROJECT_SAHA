"""
Feature Importance Analyzer and Selector for Emotion Modeling.
"""

from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_selection import mutual_info_classif, f_classif


class FeatureSelector:
    """
    Computes and ranks feature importance scores via Tree Ensembles,
    Mutual Information, and ANOVA F-statistic for academic reporting.
    """

    def __init__(self, random_state: int = 42):
        self.random_state = random_state
        self.importance_df: Optional[pd.DataFrame] = None

    def analyze_importance(
        self,
        X_df: pd.DataFrame,
        y: np.ndarray,
        feature_names: Optional[List[str]] = None
    ) -> pd.DataFrame:
        """
        Calculates multi-method feature importance:
        - Random Forest Gini Importance
        - Mutual Information Gain
        - ANOVA F-Value
        """
        names = feature_names if feature_names is not None else X_df.columns.tolist()

        # 1. Random Forest Gini Importance
        rf = RandomForestClassifier(n_estimators=100, random_state=self.random_state, n_jobs=-1)
        rf.fit(X_df, y)
        rf_imp = rf.feature_importances_

        # 2. Mutual Information
        mi_scores = mutual_info_classif(X_df, y, random_state=self.random_state)

        # 3. ANOVA F-Score
        f_scores, p_values = f_classif(X_df, y)

        df = pd.DataFrame({
            "feature": names,
            "rf_importance": np.round(rf_imp, 4),
            "mutual_info": np.round(mi_scores, 4),
            "f_statistic": np.round(f_scores, 2),
            "p_value": np.round(p_values, 6)
        })

        # Sort descending by RF importance
        df = df.sort_values(by="rf_importance", ascending=False).reset_index(drop=True)
        df["rank"] = df.index + 1
        self.importance_df = df
        return df

    def get_top_k_features(self, k: int = 10) -> List[str]:
        """Returns the top-k highest ranking features."""
        if self.importance_df is None:
            raise RuntimeError("Must call analyze_importance first.")
        return self.importance_df.head(k)["feature"].tolist()
