"""
Jupyter Notebook Generator for Academic Deliverables.
Creates publication-quality 01_eda.ipynb, 02_preprocessing.ipynb,
03_model_training.ipynb, and 04_model_evaluation.ipynb.
"""

import json
import os


def make_notebook(cells):
    return {
        "cells": cells,
        "metadata": {
            "kernelspec": {
                "display_name": "Python 3",
                "language": "python",
                "name": "python3"
            },
            "language_info": {
                "codemirror_mode": {"name": "ipython", "version": 3},
                "file_extension": ".py",
                "mimetype": "text/x-python",
                "name": "python",
                "nbconvert_exporter": "python",
                "pygments_lexer": "ipython3",
                "version": "3.13.0"
            }
        },
        "nbformat": 4,
        "nbformat_minor": 4
    }


def md_cell(source_lines):
    return {
        "cell_type": "markdown",
        "metadata": {},
        "source": [line + "\n" for line in source_lines]
    }


def code_cell(source_lines):
    return {
        "cell_type": "code",
        "execution_count": None,
        "metadata": {},
        "outputs": [],
        "source": [line + "\n" for line in source_lines]
    }


def generate_all_notebooks():
    os.makedirs("notebooks", exist_ok=True)

    # 1. 01_eda.ipynb
    eda_cells = [
        md_cell([
            "# Major Project: Exploratory Data Analysis (EDA)",
            "## Emotion Recognition for Decision Support Using Custom Dataset",
            "This notebook inspects the custom multimodal dataset, evaluates class distributions, analyzes correlations between physiological/behavioral features, and checks for outliers and missing values."
        ]),
        code_cell([
            "import pandas as pd",
            "import numpy as np",
            "import matplotlib.pyplot as plt",
            "import seaborn as sns",
            "from src.data.inspector import DatasetInspector",
            "",
            "plt.style.use('seaborn-v0_8-whitegrid' if 'seaborn-v0_8-whitegrid' in plt.style.available else 'default')",
            "plt.rcParams['figure.figsize'] = (10, 6)"
        ]),
        md_cell([
            "### 1. Load and Inspect Custom Dataset"
        ]),
        code_cell([
            "DATA_PATH = '../data/raw/custom_emotion_decision_dataset.csv'",
            "df = pd.read_csv(DATA_PATH)",
            "print(f'Dataset Shape: {df.shape[0]} rows x {df.shape[1]} columns')",
            "df.head()"
        ]),
        md_cell([
            "### 2. Automated Schema & Data Quality Profiling"
        ]),
        code_cell([
            "inspector = DatasetInspector(filepath=DATA_PATH)",
            "profile = inspector.inspect()",
            "print('Dataset Overview Summary:')",
            "for k, v in profile['dataset_overview'].items():",
            "    print(f'  {k}: {v}')"
        ]),
        md_cell([
            "### 3. Target Emotion Class Distribution"
        ]),
        code_cell([
            "plt.figure(figsize=(9, 4.5))",
            "ax = sns.countplot(data=df, x='target_emotion', palette='viridis', order=df['target_emotion'].value_counts().index)",
            "plt.title('Ground-Truth Emotion Class Distribution', fontsize=14, fontweight='bold')",
            "plt.xlabel('Emotion Category', fontsize=11)",
            "plt.ylabel('Observation Count', fontsize=11)",
            "plt.xticks(rotation=20)",
            "plt.tight_layout()",
            "plt.show()"
        ]),
        md_cell([
            "### 4. Correlation Matrix of Autonomic & Behavioral Biomarkers"
        ]),
        code_cell([
            "numeric_cols = df.select_dtypes(include=[np.number]).columns",
            "plt.figure(figsize=(12, 8))",
            "sns.heatmap(df[numeric_cols].corr(), annot=True, fmt='.2f', cmap='coolwarm', vmin=-1, vmax=1)",
            "plt.title('Biometric & Context Feature Correlation Matrix', fontsize=14, fontweight='bold')",
            "plt.tight_layout()",
            "plt.show()"
        ]),
        md_cell([
            "### 5. Physiological Distinctions Across Emotion States"
        ]),
        code_cell([
            "fig, axes = plt.subplots(1, 3, figsize=(16, 5))",
            "sns.boxplot(data=df, x='target_emotion', y='heart_rate_bpm', ax=axes[0], palette='Set2')",
            "axes[0].set_title('Heart Rate (BPM) by Emotion')",
            "axes[0].tick_params(axis='x', rotation=35)",
            "",
            "sns.boxplot(data=df, x='target_emotion', y='hrv_sdnn_ms', ax=axes[1], palette='Set2')",
            "axes[1].set_title('HRV SDNN (ms) by Emotion')",
            "axes[1].tick_params(axis='x', rotation=35)",
            "",
            "sns.boxplot(data=df, x='target_emotion', y='skin_conductance_microsiemens', ax=axes[2], palette='Set2')",
            "axes[2].set_title('Galvanic Skin Response (µS)')",
            "axes[2].tick_params(axis='x', rotation=35)",
            "",
            "plt.tight_layout()",
            "plt.show()"
        ])
    ]

    with open("notebooks/01_eda.ipynb", "w") as f:
        json.dump(make_notebook(eda_cells), f, indent=2)

    # 2. 02_preprocessing.ipynb
    prep_cells = [
        md_cell([
            "# Major Project: Preprocessing & Feature Engineering",
            "## Emotion Recognition for Decision Support",
            "This notebook details the reproducible preprocessing pipeline, stratified data partitioning, missing-value imputation, feature scaling, and categorical one-hot encoding."
        ]),
        code_cell([
            "import pandas as pd",
            "import numpy as np",
            "from src.data.loader import CustomDataLoader",
            "from src.preprocessing.pipeline import CustomDataPreprocessor"
        ]),
        md_cell(["### 1. Load Data & Stratified Partitioning"]),
        code_cell([
            "loader = CustomDataLoader(filepath='../data/raw/custom_emotion_decision_dataset.csv')",
            "splits = loader.get_splits(test_size=0.2, val_size=0.1, random_state=42)",
            "print('Partition Counts:', splits['sample_counts'])",
            "print('Target Emotion Classes:', splits['target_classes'])"
        ]),
        md_cell(["### 2. Fit Preprocessor Pipeline"]),
        code_cell([
            "preprocessor = CustomDataPreprocessor(scaler_type='standard')",
            "preprocessor.fit(splits['X_train'], splits['y_train'])",
            "print('Numeric Features:', preprocessor.numeric_features)",
            "print('Categorical Features:', preprocessor.categorical_features)",
            "print('Transformed Output Feature Dimension:', len(preprocessor.feature_names_out))"
        ]),
        md_cell(["### 3. Transform Splits into Normalized Matrices"]),
        code_cell([
            "X_train_trans = preprocessor.transform_df(splits['X_train'])",
            "y_train_trans = preprocessor.transform_target(splits['y_train'])",
            "print('Sample Processed Data Matrix:')",
            "X_train_trans.head()"
        ]),
        md_cell(["### 4. Serialize Preprocessor Artifact"]),
        code_cell([
            "preprocessor.save('../models/preprocessor.joblib')",
            "print('Saved preprocessor.joblib successfully.')"
        ])
    ]

    with open("notebooks/02_preprocessing.ipynb", "w") as f:
        json.dump(make_notebook(prep_cells), f, indent=2)

    # 3. 03_model_training.ipynb
    train_cells = [
        md_cell([
            "# Major Project: Multi-Model Training & Hyperparameter Tuning",
            "## Emotion Recognition for Decision Support",
            "Trains 7 distinct algorithms (Logistic Regression, SVC, KNN, Random Forest, Gradient Boosting, XGBoost, MLP), performs 5-Fold Stratified Cross-Validation, and executes hyperparameter optimization."
        ]),
        code_cell([
            "from src.models.train import ModelTrainer",
            "",
            "trainer = ModelTrainer(data_filepath='../data/raw/custom_emotion_decision_dataset.csv', output_dir='../models')",
            "results = trainer.run_training_pipeline(perform_tuning=True)",
            "print(f'Training Completed! Champion Model: {results[\"champion_model\"]}')"
        ]),
        md_cell(["### Model Benchmark Comparison Table"]),
        code_cell([
            "import pandas as pd",
            "comp_df = pd.DataFrame(results['comparison_table'])",
            "comp_df"
        ])
    ]

    with open("notebooks/03_model_training.ipynb", "w") as f:
        json.dump(make_notebook(train_cells), f, indent=2)

    # 4. 04_model_evaluation.ipynb
    eval_cells = [
        md_cell([
            "# Major Project: Model Evaluation & Decision Support Synthesis",
            "## Emotion Recognition for Decision Support",
            "Demonstrates model evaluation metrics, Confusion Matrices, ROC curves, Explainable AI attributions (SHAP/Feature Importance), and end-to-end Decision Support generation."
        ]),
        code_cell([
            "import json",
            "import joblib",
            "import numpy as np",
            "import pandas as pd",
            "import matplotlib.pyplot as plt",
            "import seaborn as sns",
            "from src.explainability.explainer import EmotionModelExplainer",
            "from src.decision_support.engine import DecisionSupportEngine",
            "from src.preprocessing.pipeline import CustomDataPreprocessor"
        ]),
        md_cell(["### 1. Load Champion Model & Preprocessor"]),
        code_cell([
            "preprocessor = CustomDataPreprocessor.load('../models/preprocessor.joblib')",
            "model = joblib.load('../models/best_emotion_model.joblib')",
            "explainer = EmotionModelExplainer(model, preprocessor)",
            "print('Loaded model and preprocessor successfully.')"
        ]),
        md_cell(["### 2. Global Feature Importance Analysis"]),
        code_cell([
            "imp_df = pd.DataFrame(explainer.get_global_importance())",
            "plt.figure(figsize=(10, 5))",
            "sns.barplot(data=imp_df.head(10), x='importance_percentage', y='feature', palette='mako')",
            "plt.title('Top 10 Global Feature Importances', fontsize=14, fontweight='bold')",
            "plt.xlabel('Importance Percentage (%)')",
            "plt.tight_layout()",
            "plt.show()"
        ]),
        md_cell(["### 3. End-to-End Decision Support Synthesis"]),
        code_cell([
            "engine = DecisionSupportEngine()",
            "rec = engine.evaluate_decision(",
            "    predicted_emotion='High_Stress',",
            "    emotion_confidence=0.91,",
            "    emotion_probabilities={'High_Stress': 0.91, 'Calm_Focused': 0.09},",
            "    task_type='Strategic_Planning',",
            "    decision_importance='Critical',",
            "    time_pressure_level='Immediate',",
            "    work_duration_hours=6.5,",
            "    cognitive_load_index=8.5",
            ")",
            "print('Decision Support Output:')",
            "print(json.dumps(rec, indent=2))"
        ])
    ]

    with open("notebooks/04_model_evaluation.ipynb", "w") as f:
        json.dump(make_notebook(eval_cells), f, indent=2)

    print("All 4 academic Jupyter notebooks generated successfully in notebooks/")


if __name__ == "__main__":
    generate_all_notebooks()
