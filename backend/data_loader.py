import numpy as np
import pandas as pd
import os
from datetime import datetime, timedelta

# Try importing astropy, but make it optional so simulation works even if astropy isn't installed yet
try:
    from astropy.io import fits
    ASTROPY_AVAILABLE = True
except ImportError:
    ASTROPY_AVAILABLE = False

class FITSLoader:
    """
    Utility to load and process Aditya-L1 SoLEXS and HEL1OS FITS data.
    Supports both Level-2 light curves and Level-1 event list binning.
    """
    @staticmethod
    def load_fits_file(filepath, bin_size_sec=1.0):
        if not ASTROPY_AVAILABLE:
            raise ImportError("Astropy is not installed. Cannot read FITS files.")
        
        if not os.path.exists(filepath):
            raise FileNotFoundError(f"File not found: {filepath}")
        
        with fits.open(filepath) as hdul:
            # Print structure info for debugging
            hdul.info()
            
            # Find the extension containing binary tables
            table_hdu = None
            gti_hdu = None
            for hdu in hdul:
                if isinstance(hdu, fits.BinTableHDU):
                    extname = hdu.name.upper()
                    if "GTI" in extname or "GOOD" in extname:
                        gti_hdu = hdu
                    elif table_hdu is None:  # Default to the first binary table for science data
                        table_hdu = hdu

            if table_hdu is None:
                # If no table, fallback to first extension with data
                if len(hdul) > 1 and hdul[1].data is not None:
                    table_hdu = hdul[1]
                else:
                    raise ValueError("No binary table or science data found in FITS file.")

            data = table_hdu.data
            header = table_hdu.header
            cols = [c.name.upper() for c in table_hdu.columns]
            
            # Extract time column
            time_col = None
            for col in cols:
                if col in ["TIME", "TIMETAG", "TIMESTAMP"]:
                    time_col = col
                    break
            
            if time_col is None:
                raise ValueError(f"No TIME column found in FITS. Available columns: {cols}")
            
            times = data[time_col]
            
            # Check if this is an Event List (Level 1) or Light Curve (Level 2)
            # Level 1 usually has individual photon event entries (like TIME, PHA/ENERGY)
            # Level 2 usually has pre-binned rates (like TIME, RATE, COUNTS)
            
            is_event_list = "RATE" not in cols and "COUNTS" not in cols and ("PHA" in cols or "ENERGY" in cols)
            
            if is_event_list:
                print(f"Detected event list FITS. Binning events with dt = {bin_size_sec}s...")
                # Extract energy / channel if available
                energy_col = "ENERGY" if "ENERGY" in cols else ("PHA" if "PHA" in cols else None)
                energies = data[energy_col] if energy_col else np.ones_like(times)
                
                # Determine bin edges
                t_start, t_end = np.min(times), np.max(times)
                bins = np.arange(t_start, t_end + bin_size_sec, bin_size_sec)
                
                # Bin events
                counts, bin_edges = np.histogram(times, bins=bins)
                bin_centers = 0.5 * (bin_edges[:-1] + bin_edges[1:])
                
                # Compute rates (counts / bin_size)
                rates = counts / bin_size_sec
                
                df = pd.DataFrame({
                    "time": bin_centers,
                    "counts": counts,
                    "rate": rates
                })
            else:
                # Binned light curve
                print("Detected pre-binned light curve FITS.")
                df = pd.DataFrame()
                df["time"] = times
                
                # Find rate or count columns
                rate_col = None
                for col in cols:
                    if col in ["RATE", "COUNTS_RATE", "FLUX", "SDD_RATE", "CZT_RATE"]:
                        rate_col = col
                        break
                
                if rate_col:
                    df["rate"] = data[rate_col]
                elif "COUNTS" in cols:
                    df["rate"] = data["COUNTS"]  # fallback to raw counts
                    df["counts"] = data["COUNTS"]
                else:
                    # If neither, just take the first non-time column as rate
                    other_cols = [c for c in cols if c != time_col]
                    if other_cols:
                        df["rate"] = data[other_cols[0]]
                    else:
                        df["rate"] = np.ones_like(times)
            
            # Handle GTI (Good Time Intervals) if present
            if gti_hdu is not None:
                print("Filtering data using Good Time Intervals (GTI)...")
                gti_data = gti_hdu.data
                gti_starts = gti_data["START"]
                gti_ends = gti_data["STOP"]
                
                # Create a mask for times that fall in any GTI window
                in_gti = np.zeros(len(df), dtype=bool)
                for start, end in zip(gti_starts, gti_ends):
                    in_gti |= (df["time"] >= start) & (df["time"] <= end)
                
                df["gti_valid"] = in_gti
                # Instead of dropping, we flag them to let nowcaster ignore non-GTI
            else:
                df["gti_valid"] = True
                
            # Parse header details
            metadata = {
                "instrument": header.get("INSTRUME", "UNKNOWN"),
                "telescope": header.get("TELESCOP", "Aditya-L1"),
                "date_obs": header.get("DATE-OBS", datetime.now().isoformat()),
                "exposure": header.get("EXPOSURE", 0.0),
            }
            
            return df, metadata

class SolarFlareSimulator:
    """
    Simulates high-fidelity Soft (SoLEXS) and Hard (HEL1OS) X-ray data.
    Models the Neupert Effect (integral of non-thermal HXR emission heats the SXR thermal plasma).
    """
    def __init__(self, seed=42):
        self.rng = np.random.default_state(seed) if hasattr(np.random, 'default_state') else np.random.RandomState(seed)

    def generate_stream(self, duration_sec=7200, time_step=1.0, base_sxr=100.0, base_hxr=20.0, flare_occurrences=None):
        """
        Generates simulated time-series data of solar activity.
        
        Parameters:
        - duration_sec: total simulation time in seconds.
        - time_step: cadence (sampling interval) in seconds.
        - base_sxr: baseline soft X-ray count rate.
        - base_hxr: baseline hard X-ray count rate.
        - flare_occurrences: list of dicts specifying flares:
             [{'time': start_sec, 'duration': dur_sec, 'class': 'C'|'M'|'X'}]
        """
        N = int(duration_sec / time_step)
        times = np.arange(0, duration_sec, time_step)
        
        # 1. Generate realistic red noise (correlated background fluctuations)
        # SXR noise (slower, thermal fluctuations)
        sxr_noise = np.zeros(N)
        sxr_val = 0.0
        for i in range(1, N):
            sxr_val = 0.99 * sxr_val + self.rng.normal(0, 0.5)
            sxr_noise[i] = sxr_val
            
        # HXR noise (faster, bursty fluctuations)
        hxr_noise = np.zeros(N)
        hxr_val = 0.0
        for i in range(1, N):
            hxr_val = 0.95 * hxr_val + self.rng.normal(0, 0.3)
            hxr_noise[i] = hxr_val
            
        # Add baseline
        sxr_flux = base_sxr + sxr_noise
        hxr_flux = base_hxr + hxr_noise
        
        is_flare = np.zeros(N, dtype=bool)
        flare_labels = ["Normal"] * N
        
        # 2. Add Flare Events
        if flare_occurrences is None:
            # Default flares: a C-class, an M-class, and an X-class
            flare_occurrences = [
                {"time": 1200, "duration": 800, "class": "C", "scale": 1.2},
                {"time": 3200, "duration": 1200, "class": "M", "scale": 5.5},
                {"time": 5500, "duration": 1500, "class": "X", "scale": 25.0}
            ]
            
        for flare in flare_occurrences:
            start_t = flare["time"]
            dur = flare["duration"]
            f_class = flare["class"]
            scale = flare.get("scale", 1.0)
            
            # Map class to amplitudes
            # HEL1OS HXR has impulsive bursts
            # SoLEXS SXR follows the heated plasma curves
            hxr_amp = scale * 15.0
            
            # Find indices for the flare duration
            start_idx = int(start_t / time_step)
            end_idx = int((start_t + dur) / time_step)
            
            if start_idx >= N:
                continue
            end_idx = min(end_idx, N)
            
            # Mark flare region
            is_flare[start_idx:end_idx] = True
            for k in range(start_idx, end_idx):
                flare_labels[k] = f"{f_class}-Class Flare"
                
            # Create HXR impulsive spikes
            # Standard flare has multiple sub-peaks of particle acceleration
            flare_times = times[start_idx:end_idx] - start_t
            hxr_profile = np.zeros_like(flare_times)
            
            # Peak 1 (main impulsive peak)
            p1_center = dur * 0.25
            p1_sigma = dur * 0.08
            hxr_profile += hxr_amp * np.exp(-0.5 * ((flare_times - p1_center) / p1_sigma) ** 2)
            
            # Peak 2 (secondary impulsive burst)
            p2_center = dur * 0.4
            p2_sigma = dur * 0.05
            hxr_profile += (hxr_amp * 0.5) * np.exp(-0.5 * ((flare_times - p2_center) / p2_sigma) ** 2)
            
            # Add precursor fluctuations in HXR (crucial for forecasting!)
            precursor_center = -dur * 0.05
            precursor_sigma = dur * 0.03
            # We add a tiny HXR precursor spike before the start time
            precursor_idx_start = max(0, start_idx - int(dur * 0.15))
            precursor_times = times[precursor_idx_start:start_idx] - start_t
            precursor_profile = (hxr_amp * 0.08) * np.exp(-0.5 * ((precursor_times - precursor_center) / precursor_sigma) ** 2)
            hxr_flux[precursor_idx_start:start_idx] += precursor_profile
            
            # Add to the main HXR flux
            hxr_flux[start_idx:end_idx] += hxr_profile
            
            # 3. Simulate SXR via the Neupert Effect:
            # d(SXR)/dt = alpha * HXR(t) - beta * (SXR(t) - SXR_bg)
            # Solve using Euler method
            alpha = 0.08  # Heating efficiency
            beta = 0.003  # Cooling/radiation losses (creates slow exponential decay)
            
            temp_sxr = sxr_flux[start_idx - 1]
            for idx in range(start_idx, min(end_idx + int(dur * 0.5), N)):
                curr_hxr = hxr_flux[idx] - base_hxr
                dsxr = alpha * curr_hxr - beta * (temp_sxr - base_sxr)
                temp_sxr += dsxr * time_step
                
                # Apply simulated value
                sxr_flux[idx] = temp_sxr
                
                # Keep labelling active as decay takes longer
                if idx >= end_idx:
                    is_flare[idx] = True
                    flare_labels[idx] = f"{f_class}-Class Decay"
                    
        # Apply smoothing / clipping to avoid negative fluxes
        sxr_flux = np.clip(sxr_flux, 10.0, None)
        hxr_flux = np.clip(hxr_flux, 5.0, None)
        
        # Construct DataFrame
        df = pd.DataFrame({
            "time": times,
            "solexs_flux": sxr_flux,  # Soft X-ray
            "hel1os_flux": hxr_flux,  # Hard X-ray
            "is_flare": is_flare,
            "label": flare_labels,
            "gti_valid": True
        })
        
        return df

if __name__ == "__main__":
    # Quick visual simulation check
    sim = SolarFlareSimulator()
    df = sim.generate_stream(duration_sec=3600)
    print(df.head())
    print(df["label"].value_counts())
