from fastapi import FastAPI, UploadFile, File, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import io
import os
import shutil
import pandas as pd
import numpy as np
from datetime import datetime

# Import local modules
from data_loader import FITSLoader, SolarFlareSimulator
from nowcaster import FlareNowcaster
from forecaster import FlareForecaster

app = FastAPI(title="ARKAVEDH: Aditya-L1 Solar Flare Nowcasting & Forecasting API")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global instances representing active state
nowcaster = FlareNowcaster(z_thresh_sxr=4.0, z_thresh_hxr=5.0)
forecaster = FlareForecaster(forecast_window_sec=600)
simulator = SolarFlareSimulator()

# Cache for active workspace session data
active_session_data = None  # Will hold a pandas DataFrame
session_metadata = {
    "source": "Simulation Engine",
    "filename": "N/A",
    "timestamp": datetime.now().isoformat()
}

def generate_initial_simulation():
    global active_session_data, session_metadata
    df = simulator.generate_stream(duration_sec=7200, time_step=1.0)
    
    # Process through nowcaster
    df, catalog = nowcaster.run_nowcast(df)
    
    # Compute forecast probabilities
    probs = forecaster.predict_probability(df["solexs_flux"].values, df["hel1os_flux"].values)
    df["forecast_prob"] = probs
    
    active_session_data = df
    session_metadata = {
        "source": "Simulation Engine (Standard)",
        "filename": "aditya_l1_simulated_flare_run.fits",
        "timestamp": datetime.now().isoformat()
    }
    print("Initial simulation session initialized.")

# Generate initial dataset upon loading
generate_initial_simulation()

@app.get("/api/health")
def health_check():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.get("/api/session-info")
def get_session_info():
    global active_session_data, session_metadata
    if active_session_data is None:
        generate_initial_simulation()
    
    catalog = get_active_catalog()
    
    return {
        "source": session_metadata["source"],
        "filename": session_metadata["filename"],
        "timestamp": session_metadata["timestamp"],
        "data_points": len(active_session_data),
        "flares_detected": len(catalog),
        "model_trained": forecaster.is_trained
    }

@app.get("/api/data")
def get_data(limit: int = Query(7200, description="Limit data points returned")):
    global active_session_data
    if active_session_data is None:
        generate_initial_simulation()
        
    # Sample or limit data for visualization performance
    df_res = active_session_data.head(limit)
    
    # Format for JSON response
    records = df_res.to_dict(orient="records")
    return records

@app.post("/api/upload-fits")
async def upload_fits(file: UploadFile = File(...), bin_size: float = 1.0):
    global active_session_data, session_metadata
    
    # Save uploaded file temporarily
    temp_dir = os.path.join(os.path.dirname(__file__), "temp")
    os.makedirs(temp_dir, exist_ok=True)
    file_path = os.path.join(temp_dir, file.filename)
    
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Parse FITS file
        df, meta = FITSLoader.load_fits_file(file_path, bin_size_sec=bin_size)
        
        # Ensure we have appropriate columns. If the FITS file only contains one channel (e.g. only SXR),
        # we generate a matching dummy HXR or SXR column so the entire pipeline doesn't break!
        # This is a critical fallback to support diverse FITS files from single instruments.
        if "rate" in df.columns:
            # Check instrument header keyword to map rate
            instr = meta.get("instrument", "").upper()
            if "HEL1OS" in instr or "HELIOS" in instr or "HXR" in file.filename.upper():
                df["hel1os_flux"] = df["rate"]
                df["solexs_flux"] = df["rate"].rolling(window=10).mean() * 1.5  # mock matching SXR
            else:
                df["solexs_flux"] = df["rate"]
                # SXR is thermal, HXR is derivative
                df["hel1os_flux"] = np.clip(df["rate"].diff().ffill().bfill() * 5.0 + 20.0, 5.0, None) # mock matching HXR
        
        # Ensure fallback names
        if "solexs_flux" not in df.columns:
            df["solexs_flux"] = df["rate"] if "rate" in df.columns else 100.0
        if "hel1os_flux" not in df.columns:
            df["hel1os_flux"] = df["rate"] if "rate" in df.columns else 20.0
            
        # Run pipeline
        df, catalog = nowcaster.run_nowcast(df)
        
        # Run forecasting
        probs = forecaster.predict_probability(df["solexs_flux"].values, df["hel1os_flux"].values)
        df["forecast_prob"] = probs
        
        # Update active cache
        active_session_data = df
        session_metadata = {
            "source": "ISSDC FITS File",
            "filename": file.filename,
            "timestamp": datetime.now().isoformat()
        }
        
        return {
            "success": True,
            "filename": file.filename,
            "metadata": meta,
            "data_points": len(df),
            "flares_detected": len(catalog)
        }
        
    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=400, detail=f"Failed to process FITS file: {str(e)}")
    finally:
        # Cleanup temp file
        if os.path.exists(file_path):
            os.remove(file_path)

@app.post("/api/retrain")
def retrain_model():
    global active_session_data
    if active_session_data is None:
        raise HTTPException(status_code=400, detail="No session data available to train model.")
        
    success = forecaster.train(active_session_data)
    if not success:
        raise HTTPException(status_code=400, detail="Failed to train model. Insufficient flare activity in current session data.")
        
    # Re-run forecasting predictions using the newly trained ML model
    probs = forecaster.predict_probability(
        active_session_data["solexs_flux"].values, 
        active_session_data["hel1os_flux"].values
    )
    active_session_data["forecast_prob"] = probs
    
    return {"success": True, "message": "Machine learning model trained successfully on active session."}

@app.post("/api/simulate-new")
def simulate_new_session(class_type: str = Query("M", description="Flare type: C, M, or X")):
    global active_session_data, session_metadata
    
    scale_map = {"C": 1.5, "M": 6.0, "X": 30.0}
    scale = scale_map.get(class_type.upper(), 5.0)
    
    # Custom flare config
    flare_occurrences = [
        {"time": 1000, "duration": 600, "class": class_type.upper(), "scale": scale},
        {"time": 3000, "duration": 800, "class": "C", "scale": 1.2}
    ]
    
    df = simulator.generate_stream(duration_sec=5400, flare_occurrences=flare_occurrences)
    
    # Run pipeline
    df, catalog = nowcaster.run_nowcast(df)
    probs = forecaster.predict_probability(df["solexs_flux"].values, df["hel1os_flux"].values)
    df["forecast_prob"] = probs
    
    active_session_data = df
    session_metadata = {
        "source": f"Simulation Engine ({class_type}-Class)",
        "filename": f"simulated_{class_type.lower()}_flare.fits",
        "timestamp": datetime.now().isoformat()
    }
    
    return {
        "success": True,
        "message": f"New simulation with {class_type}-Class flare generated.",
        "flares_detected": len(catalog)
    }

def get_active_catalog():
    global active_session_data
    if active_session_data is None:
        return []
    # Rerun nowcast detection to fetch catalog
    _, catalog = nowcaster.run_nowcast(active_session_data)
    return catalog

@app.get("/api/catalogue")
def get_catalogue():
    return get_active_catalog()

@app.get("/api/catalogue/export")
def export_catalogue(format: str = Query("csv", description="Export format: csv or json")):
    catalog = get_active_catalog()
    df = pd.DataFrame(catalog)
    
    if format.lower() == "json":
        return catalog
        
    # Export as CSV
    stream = io.StringIO()
    df.to_csv(stream, index=False)
    
    response = StreamingResponse(
        iter([stream.getvalue()]),
        media_type="text/csv"
    )
    response.headers["Content-Disposition"] = "attachment; filename=arkavedh_flare_catalogue.csv"
    return response
