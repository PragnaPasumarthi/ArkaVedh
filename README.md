# ARKAVEDH: Aditya-L1 Solar Flare Nowcasting & Forecasting System

ARKAVEDH is a real-time, automated data processing pipeline and cinematic mission-control dashboard designed for the ISRO Aditya-L1 solar observatory mission. It ingests combined Soft X-ray (SoLEXS) and Hard X-ray (HEL1OS) observation streams, nowcasts active flares, and forecasts imminent flare events with a quantitative lead time.

---

## 🌟 Key Features

1. **Dual-Channel Telemetry Parser (`data_loader.py`)**:
   - Parses Level-2 FITS files containing binned photon rates.
   - Bins high-resolution Level-1 event list files (individual photon timestamps) into science-ready light curves at configurable temporal cadences (e.g., 1s, 10s).
   - Extracts and filters housekeeping data based on **Good Time Intervals (GTI)** to prevent false alarms during shadow regions, eclipses, or calibration runs.

2. **Physically-Consistent Simulation Engine**:
   - Generates high-fidelity solar flare profiles using the **Neupert Effect**:
     $$\frac{d F_{\text{SXR}}}{dt} = \alpha F_{\text{HXR}}(t) - \beta (F_{\text{SXR}}(t) - F_{\text{bg}})$$
   - Simulates impulsive HXR peaks (particle acceleration) preceding the gradual SXR peak (plasma heating), accompanied by subtle HXR precursor activity.

3. **Algorithmic Nowcaster (`nowcaster.py`)**:
   - Employs rolling median baselining and adaptive Z-score triggers to dynamically filter out diurnal orbital trends and noise.
   - Classifies flare intensity classes (C, M, X) based on peak SXR flux.
   - Merges independent detections into a unified catalog and computes physical properties (e.g., peak times and Neupert lags).

4. **Time-Series AI Eruption Forecaster (`forecaster.py`)**:
   - Extracts sliding rolling-window features including flux velocity (slope), acceleration, and the physical **spectral hardness ratio** ($\text{HXR} / \text{SXR}$).
   - Trains a machine learning **Random Forest Classifier** to predict the probability of a flare occurring within the next 10–15 minutes.
   - Provides a zero-shot physics-based heuristic fallback model so forecasting is active immediately out-of-the-box.

5. **Cinematic Responsive Dashboard**:
   - Space-themed dashboard styled using premium dark space obsidian glassmorphism.
   - Cinematic entry animation: a dark screen fades in a glowing Sun, zooming out to reveal space control panels.
   - Interactive canvas-based rotating 3D Sun with hoverable active regions showing local magnetic and thermal statistics.
   - Dual-axis synced charts, visual status indicators, flashing alert panels, and synthesized audio alarms.

---

## 📁 Repository Structure

```
isro/
├── backend/
│   ├── main.py               # FastAPI application runner
│   ├── app.py                # Server endpoints & caching routes
│   ├── data_loader.py        # FITS reading, event binning & simulation
│   ├── nowcaster.py          # Adaptive Z-score flare detection
│   ├── forecaster.py         # Feature extraction & Random Forest forecasting
│   ├── verify_pipeline.py    # Pipeline test verification script
│   └── requirements.txt      # Backend Python packages
├── frontend/
│   ├── index.html            # Main HTML document & Google fonts
│   ├── vite.config.js        # Vite configurations
│   ├── package.json          # Node dependencies
│   ├── src/
│   │   ├── main.jsx          # React entry point
│   │   ├── App.jsx           # Tab routing & cinematic intro
│   │   ├── index.css         # Styling, glassmorphic styles & animations
│   │   └── components/
│   │       ├── Hero.jsx              # Landing hero container
│   │       ├── Overview.jsx          # Card objectives list
│   │       ├── InteractiveSun.jsx    # Canvas-based 3D rotating Sun
│   │       ├── FlareDashboard.jsx    # Real-time charts, gauges, live alerts
│   │       ├── FlareCatalogue.jsx    # Tabular catalog of registered flares
│   │       ├── TechStack.jsx         # Technologies category display
│   │       ├── Team.jsx              # Teammates profile cards
│   │       └── Footer.jsx            # Hackathon branding
└── README.md                 # Project guide
```

---

## 🚀 Setup & Execution Guide

### Prerequisite Checklist
- **Python**: Version `3.10` or above.
- **Node.js**: Version `18.0` or above.

### Step 1: Initialize Backend Server
1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment:
   ```bash
   python -m venv .venv
   ```
3. Activate the virtual environment:
   - **Windows (PowerShell)**:
     ```powershell
     .venv\Scripts\Activate.ps1
     ```
   - **macOS / Linux**:
     ```bash
     source .venv/bin/activate
     ```
4. Install python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
5. Launch the FastAPI server:
   ```bash
   python main.py
   ```
   *The backend will boot up at `http://localhost:8000`.*

### Step 2: Initialize Frontend Dashboard
1. Open a new terminal window and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install --legacy-peer-deps
   ```
3. Run the Vite development server:
   ```bash
   npm run dev
   ```
   *The frontend dashboard will boot up at `http://localhost:5173`.*

---

## 📈 Science-Backed Data Ingestion & Download Guide

To test the system using actual Aditya-L1 observations, follow this protocol:

1. **Access the Portal**: Register and log in to the ISRO science portal **ISSDC PRADAN** at [https://pradan.issdc.gov.in/al1](https://pradan.issdc.gov.in/al1).
2. **Select Payloads**: Locate the datasets for **SoLEXS (Level-1 or Level-2)** and **HEL1OS (Level-1 or Level-2)**.
3. **Filter Target Dates (Flare Minimization Strategy)**:
   *To avoid downloading all 786 baseline files, look up flare dates from the NOAA GOES Event Catalog and download files only for those dates.*
   - **Recommended Target Window**: **May 8 to May 15, 2024**. (This period witnessed active region AR13664 producing severe X-class flares, which are fully cataloged in both GOES and Aditya-L1 data).
4. **Load FITS Files**: Drag-and-drop the downloaded `.fits` file in the dashboard **Upload Aditya-L1 Data** panel. The system will parse it, filter Good Time Intervals, and display the live nowcast and forecast.
