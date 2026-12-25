"""
Dataset API Endpoints: Inspection, EDA statistics, and custom dataset uploads.
"""

from typing import Dict, Any, Optional
import os
import shutil
from fastapi import APIRouter, UploadFile, File, HTTPException
from pydantic import BaseModel

from backend.services.ml_service import MLService

router = APIRouter(prefix="/api/dataset", tags=["Dataset"])
ml_service = MLService()


class InspectRequest(BaseModel):
    filepath: Optional[str] = None
    target_column: Optional[str] = None


@router.post("/inspect")
def inspect_dataset(payload: InspectRequest = InspectRequest()):
    """Inspects and profiles the specified or default dataset."""
    try:
        inspection = ml_service.inspect_dataset(payload.filepath)
        return {"status": "success", "data": inspection}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/eda")
def get_eda():
    """Returns exploratory data analysis metrics, histograms, correlations, and sample rows."""
    try:
        eda_data = ml_service.get_eda_summary()
        return {"status": "success", "data": eda_data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/upload")
async def upload_custom_dataset(file: UploadFile = File(...)):
    """Uploads a new custom dataset file (.csv, .xlsx, .json) and immediately profiles it."""
    try:
        upload_dir = "data/raw"
        os.makedirs(upload_dir, exist_ok=True)
        dest_path = os.path.join(upload_dir, file.filename)
        
        with open(dest_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        inspection = ml_service.inspect_dataset(dest_path)
        return {
            "status": "success",
            "message": f"Successfully uploaded and profiled {file.filename}",
            "filepath": dest_path,
            "profile": inspection
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")
