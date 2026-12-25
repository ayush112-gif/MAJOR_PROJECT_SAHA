"""
Comprehensive Model Evaluation Metrics for Multi-Class Emotion Recognition.
Computes Accuracy, Macro/Weighted Precision, Recall, F1, Multi-Class ROC-AUC,
Per-Class Metrics, and Confusion Matrices.
"""

from typing import Dict, Any, List, Optional
import numpy as np
import pandas as pd
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    confusion_matrix,
    classification_report
)


class ModelEvaluator:
    """
    Evaluates classification performance across multiple statistical metrics
    to ensure unbiased assessment under class imbalance.
    """

    def __init__(self, target_names: Optional[List[str]] = None):
        self.target_names = target_names

    def evaluate(
        self,
        y_true: np.ndarray,
        y_pred: np.ndarray,
        y_proba: Optional[np.ndarray] = None,
        model_name: str = "CandidateModel"
    ) -> Dict[str, Any]:
        """
        Computes standard academic classification metrics.
        """
        acc = float(accuracy_score(y_true, y_pred))
        p_macro = float(precision_score(y_true, y_pred, average="macro", zero_division=0))
        p_weighted = float(precision_score(y_true, y_pred, average="weighted", zero_division=0))
        r_macro = float(recall_score(y_true, y_pred, average="macro", zero_division=0))
        r_weighted = float(recall_score(y_true, y_pred, average="weighted", zero_division=0))
        f1_macro = float(f1_score(y_true, y_pred, average="macro", zero_division=0))
        f1_weighted = float(f1_score(y_true, y_pred, average="weighted", zero_division=0))

        # ROC-AUC computation if probability predictions are provided
        roc_auc_macro = None
        roc_auc_weighted = None
        if y_proba is not None:
            try:
                # Multi-class OvR ROC-AUC
                roc_auc_macro = float(roc_auc_score(y_true, y_proba, multi_class="ovr", average="macro"))
                roc_auc_weighted = float(roc_auc_score(y_true, y_proba, multi_class="ovr", average="weighted"))
            except Exception:
                roc_auc_macro = None
                roc_auc_weighted = None

        # Confusion Matrix
        cm = confusion_matrix(y_true, y_pred)
        cm_norm = confusion_matrix(y_true, y_pred, normalize='true').round(4)

        # Per-class metrics
        class_labels = self.target_names if self.target_names is not None else [f"Class_{i}" for i in range(len(cm))]
        report_dict = classification_report(y_true, y_pred, target_names=self.target_names, output_dict=True, zero_division=0)
        
        per_class_metrics = {}
        for cls_name in class_labels:
            if cls_name in report_dict:
                per_class_metrics[cls_name] = {
                    "precision": round(report_dict[cls_name]["precision"], 4),
                    "recall": round(report_dict[cls_name]["recall"], 4),
                    "f1_score": round(report_dict[cls_name]["f1-score"], 4),
                    "support": int(report_dict[cls_name]["support"])
                }

        return {
            "model_name": model_name,
            "accuracy": round(acc, 4),
            "precision_macro": round(p_macro, 4),
            "precision_weighted": round(p_weighted, 4),
            "recall_macro": round(r_macro, 4),
            "recall_weighted": round(r_weighted, 4),
            "f1_macro": round(f1_macro, 4),
            "f1_weighted": round(f1_weighted, 4),
            "roc_auc_macro": round(roc_auc_macro, 4) if roc_auc_macro is not None else None,
            "roc_auc_weighted": round(roc_auc_weighted, 4) if roc_auc_weighted is not None else None,
            "confusion_matrix": {
                "counts": cm.tolist(),
                "normalized": cm_norm.tolist(),
                "labels": class_labels
            },
            "per_class_metrics": per_class_metrics
        }

    @staticmethod
    def create_comparison_table(results_list: List[Dict[str, Any]]) -> pd.DataFrame:
        """
        Creates a clean summary DataFrame comparing all evaluated models.
        """
        rows = []
        for res in results_list:
            rows.append({
                "Model": res["model_name"],
                "Accuracy": f"{res['accuracy'] * 100:.2f}%",
                "Macro F1": f"{res['f1_macro']:.4f}",
                "Weighted F1": f"{res['f1_weighted']:.4f}",
                "Macro Precision": f"{res['precision_macro']:.4f}",
                "Macro Recall": f"{res['recall_macro']:.4f}",
                "ROC-AUC (Macro)": f"{res['roc_auc_macro']:.4f}" if res.get('roc_auc_macro') is not None else "N/A"
            })
        return pd.DataFrame(rows).sort_values(by="Macro F1", ascending=False).reset_index(drop=True)
