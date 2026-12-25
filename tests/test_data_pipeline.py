"""
Unit tests for data loader, inspector, and preprocessing pipelines.
"""

import os
import pytest
import pandas as pd
import numpy as np

from src.data.dataset_generator import generate_custom_academic_dataset
from src.data.inspector import DatasetInspector
from src.data.loader import CustomDataLoader
from src.preprocessing.pipeline import CustomDataPreprocessor


@pytest.fixture(scope="session")
def sample_dataset_path(tmp_path_factory):
    path = tmp_path_factory.mktemp("data") / "test_custom_dataset.csv"
    df = generate_custom_academic_dataset(n_samples=200, random_seed=42, save_path=str(path))
    return str(path)


def test_dataset_generation_and_loading(sample_dataset_path):
    loader = CustomDataLoader(filepath=sample_dataset_path)
    df = loader.load_data()
    assert len(df) == 200
    assert "target_emotion" in df.columns
    assert "heart_rate_bpm" in df.columns
    assert len(loader.classes_) == 6


def test_dataset_inspector(sample_dataset_path):
    inspector = DatasetInspector(filepath=sample_dataset_path)
    report = inspector.inspect()
    assert report["dataset_overview"]["total_samples"] == 200
    assert report["dataset_overview"]["target_column"] == "target_emotion"
    assert "numeric_statistics" in report
    assert "class_distribution" in report


def test_preprocessing_pipeline(sample_dataset_path):
    loader = CustomDataLoader(filepath=sample_dataset_path)
    splits = loader.get_splits(test_size=0.2, val_size=0.1, random_state=42)
    
    preprocessor = CustomDataPreprocessor()
    preprocessor.fit(splits["X_train"], splits["y_train"])
    
    X_train_trans = preprocessor.transform(splits["X_train"])
    y_train_trans = preprocessor.transform_target(splits["y_train"])
    
    assert X_train_trans.shape[0] == len(splits["X_train"])
    assert len(y_train_trans) == len(splits["y_train"])
    assert len(preprocessor.classes) == 6
