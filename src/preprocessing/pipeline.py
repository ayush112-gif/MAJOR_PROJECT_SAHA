"""
Reproducible Preprocessing Pipeline for Custom Emotion & Decision Support Datasets.
"""

from typing import Dict, Any, List, Optional, Tuple
import os
import joblib
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.impute import SimpleImputer
from sklearn.preprocessing import StandardScaler, RobustScaler, OneHotEncoder, LabelEncoder


class CustomDataPreprocessor:
    """
    Modular scikit-learn based preprocessor that dynamically inspects feature types,
    handles missing values, scales numerical features, encodes categorical variables,
    and maps target labels bi-directionally.
    """

    def __init__(self, scaler_type: str = "standard"):
        self.scaler_type = scaler_type
        self.numeric_features: List[str] = []
        self.categorical_features: List[str] = []
        self.feature_names_out: List[str] = []
        self.preprocessor_pipeline: Optional[ColumnTransformer] = None
        self.label_encoder: LabelEncoder = LabelEncoder()
        self.is_fitted: bool = False

    def _identify_columns(self, X: pd.DataFrame):
        self.numeric_features = X.select_dtypes(include=[np.number]).columns.tolist()
        self.categorical_features = X.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()

    def fit(self, X: pd.DataFrame, y: Optional[pd.Series] = None) -> "CustomDataPreprocessor":
        """Fits numerical scalers, categorical encoders, and label encoder."""
        self._identify_columns(X)

        # Numerical pipeline
        scaler = RobustScaler() if self.scaler_type == "robust" else StandardScaler()
        num_pipeline = Pipeline(steps=[
            ('imputer', SimpleImputer(strategy='median')),
            ('scaler', scaler)
        ])

        # Categorical pipeline
        cat_pipeline = Pipeline(steps=[
            ('imputer', SimpleImputer(strategy='most_frequent')),
            ('encoder', OneHotEncoder(handle_unknown='ignore', sparse_output=False))
        ])

        transformers = []
        if self.numeric_features:
            transformers.append(('num', num_pipeline, self.numeric_features))
        if self.categorical_features:
            transformers.append(('cat', cat_pipeline, self.categorical_features))

        self.preprocessor_pipeline = ColumnTransformer(
            transformers=transformers,
            remainder='drop'
        )

        self.preprocessor_pipeline.fit(X)

        # Compute output feature names
        out_names = []
        if self.numeric_features:
            out_names.extend(self.numeric_features)
        if self.categorical_features:
            cat_encoder = self.preprocessor_pipeline.named_transformers_['cat'].named_steps['encoder']
            cat_out = cat_encoder.get_feature_names_out(self.categorical_features).tolist()
            out_names.extend(cat_out)
        self.feature_names_out = out_names

        # Fit target label encoder if y is provided
        if y is not None:
            self.label_encoder.fit(y)

        self.is_fitted = True
        return self

    def transform(self, X: pd.DataFrame) -> np.ndarray:
        """Transforms input feature dataframe into normalized numeric matrix."""
        if not self.is_fitted or self.preprocessor_pipeline is None:
            raise RuntimeError("Preprocessor has not been fitted yet.")
        return self.preprocessor_pipeline.transform(X)

    def transform_df(self, X: pd.DataFrame) -> pd.DataFrame:
        """Transforms input and returns a DataFrame with explicit feature column names."""
        transformed_arr = self.transform(X)
        return pd.DataFrame(transformed_arr, columns=self.feature_names_out, index=X.index)

    def fit_transform(self, X: pd.DataFrame, y: Optional[pd.Series] = None) -> np.ndarray:
        """Fits and transforms in one step."""
        return self.fit(X, y).transform(X)

    def transform_target(self, y: pd.Series) -> np.ndarray:
        """Encodes string target labels into integer labels."""
        return self.label_encoder.transform(y)

    def inverse_transform_target(self, y_encoded: np.ndarray) -> np.ndarray:
        """Decodes integer predictions back to readable string emotion labels."""
        return self.label_encoder.inverse_transform(y_encoded)

    @property
    def classes(self) -> List[str]:
        """Returns the list of target emotion class names in order."""
        return self.label_encoder.classes_.tolist() if hasattr(self.label_encoder, 'classes_') else []

    def save(self, filepath: str = "models/preprocessor.joblib"):
        """Serializes the fitted preprocessor pipeline to disk."""
        os.makedirs(os.path.dirname(filepath), exist_ok=True)
        joblib.dump(self, filepath)
        print(f"Preprocessor successfully saved to {filepath}")

    @classmethod
    def load(cls, filepath: str = "models/preprocessor.joblib") -> "CustomDataPreprocessor":
        """Loads a serialized preprocessor from disk."""
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"Preprocessor artifact not found at {filepath}")
        return joblib.load(filepath)
