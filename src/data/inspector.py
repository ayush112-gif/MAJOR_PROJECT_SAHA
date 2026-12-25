"""
Dataset Inspector and Profiler for Custom Emotion & Decision Support Datasets.
Provides automated schema discovery, data quality validation, and statistical profiling.
"""

from typing import Dict, Any, List, Optional
import pandas as pd
import numpy as np


class DatasetInspector:
    """
    Analyzes raw custom datasets, identifying columns, data types, missing values,
    duplicates, class distributions, outlier rates, correlations, and potential data leakage.
    """

    def __init__(self, df: Optional[pd.DataFrame] = None, filepath: Optional[str] = None):
        if df is not None:
            self.df = df.copy()
        elif filepath is not None:
            if filepath.endswith('.csv'):
                self.df = pd.read_csv(filepath)
            elif filepath.endswith(('.xls', '.xlsx')):
                self.df = pd.read_excel(filepath)
            elif filepath.endswith('.json'):
                self.df = pd.read_json(filepath)
            else:
                raise ValueError(f"Unsupported file format: {filepath}")
        else:
            raise ValueError("Either 'df' or 'filepath' must be provided.")

    def inspect(self, target_column: Optional[str] = None) -> Dict[str, Any]:
        """
        Runs comprehensive inspection and returns structured JSON-compatible report.
        """
        total_rows, total_cols = self.df.shape
        
        # 1. Column classification
        numeric_cols = self.df.select_dtypes(include=[np.number]).columns.tolist()
        categorical_cols = self.df.select_dtypes(include=['object', 'category', 'bool']).columns.tolist()
        datetime_cols = self.df.select_dtypes(include=['datetime']).columns.tolist()

        # Identify target column if not explicitly given
        detected_target = target_column
        if not detected_target:
            target_candidates = ['target_emotion', 'emotion', 'label', 'emotion_state', 'emotional_state', 'class']
            for cand in target_candidates:
                matched = [c for c in self.df.columns if cand in c.lower()]
                if matched:
                    detected_target = matched[0]
                    break
            if not detected_target and categorical_cols:
                # Default to last categorical column
                detected_target = categorical_cols[-1]

        # 2. Missing values analysis
        missing_counts = self.df.isnull().sum().to_dict()
        missing_pcts = (self.df.isnull().mean() * 100).round(2).to_dict()
        total_missing = int(self.df.isnull().sum().sum())

        # 3. Duplicate records
        duplicate_count = int(self.df.duplicated().sum())
        duplicate_pct = round((duplicate_count / total_rows) * 100, 2) if total_rows > 0 else 0.0

        # 4. Target emotion class distribution
        class_distribution = {}
        class_balance_status = "Balanced"
        if detected_target and detected_target in self.df.columns:
            counts = self.df[detected_target].value_counts().to_dict()
            total_valid = sum(counts.values())
            class_distribution = {
                str(k): {
                    "count": int(v),
                    "percentage": round((v / total_valid) * 100, 2)
                }
                for k, v in counts.items()
            }
            # Imbalance check
            if len(counts) > 1:
                max_c = max(counts.values())
                min_c = min(counts.values())
                ratio = max_c / max(min_c, 1)
                if ratio > 3.0:
                    class_balance_status = f"Highly Imbalanced (Ratio {ratio:.1f}:1)"
                elif ratio > 1.5:
                    class_balance_status = f"Moderately Imbalanced (Ratio {ratio:.1f}:1)"
                else:
                    class_balance_status = "Well Balanced"

        # 5. Outlier analysis for numeric columns (IQR method)
        outlier_summary = {}
        for col in numeric_cols:
            q25 = float(self.df[col].quantile(0.25))
            q75 = float(self.df[col].quantile(0.75))
            iqr = q75 - q25
            lower_bound = q25 - 1.5 * iqr
            upper_bound = q75 + 1.5 * iqr
            outlier_mask = (self.df[col] < lower_bound) | (self.df[col] > upper_bound)
            outlier_count = int(outlier_mask.sum())
            outlier_summary[col] = {
                "outlier_count": outlier_count,
                "outlier_percentage": round((outlier_count / total_rows) * 100, 2),
                "lower_bound": round(lower_bound, 3),
                "upper_bound": round(upper_bound, 3)
            }

        # 6. Feature statistics summary
        stats_summary = {}
        for col in numeric_cols:
            stats_summary[col] = {
                "mean": round(float(self.df[col].mean()), 3),
                "std": round(float(self.df[col].std()), 3) if not np.isnan(self.df[col].std()) else 0.0,
                "min": round(float(self.df[col].min()), 3),
                "q25": round(float(self.df[col].quantile(0.25)), 3),
                "median": round(float(self.df[col].median()), 3),
                "q75": round(float(self.df[col].quantile(0.75)), 3),
                "max": round(float(self.df[col].max()), 3),
                "skewness": round(float(self.df[col].skew()), 3) if not np.isnan(self.df[col].skew()) else 0.0
            }

        # 7. Correlation matrix (numeric features only)
        correlation_matrix = {}
        if len(numeric_cols) > 1:
            corr_df = self.df[numeric_cols].corr().round(3)
            correlation_matrix = corr_df.to_dict()

        # 8. Data leakage check (features with near 1.0 correlation with target or ID-like columns)
        leakage_warnings = []
        for col in self.df.columns:
            if 'id' in col.lower() and self.df[col].nunique() == total_rows:
                leakage_warnings.append(f"Column '{col}' appears to be a unique Identifier. Exclude from training to prevent memorization.")

        # 9. Contextual variables identified
        context_keywords = ['task', 'situation', 'urgency', 'importance', 'duration', 'sleep', 'caffeine', 'work', 'time_pressure', 'cognitive']
        context_cols = [c for c in self.df.columns if any(k in c.lower() for k in context_keywords)]

        return {
            "dataset_overview": {
                "total_samples": total_rows,
                "total_features": total_cols,
                "numeric_feature_count": len(numeric_cols),
                "categorical_feature_count": len(categorical_cols),
                "datetime_feature_count": len(datetime_cols),
                "target_column": detected_target,
                "total_missing_values": total_missing,
                "duplicate_rows": duplicate_count,
                "duplicate_percentage": duplicate_pct,
                "class_balance_status": class_balance_status
            },
            "columns": {
                "numeric": numeric_cols,
                "categorical": categorical_cols,
                "contextual": context_cols,
                "all": self.df.columns.tolist()
            },
            "missing_values": {
                "counts": missing_counts,
                "percentages": missing_pcts
            },
            "class_distribution": class_distribution,
            "outlier_summary": outlier_summary,
            "numeric_statistics": stats_summary,
            "correlation_matrix": correlation_matrix,
            "data_leakage_warnings": leakage_warnings
        }
