import numpy as np
import pandas as pd

class FlareNowcaster:
    """
    Algorithmic Nowcasting: Real-time detection and classification of solar flares.
    Runs independent detection on soft X-rays (SoLEXS) and hard X-rays (HEL1OS) 
    and merges them into a master catalog.
    """
    def __init__(self, z_thresh_sxr=4.0, z_thresh_hxr=5.0, baseline_window=600):
        """
        Parameters:
        - z_thresh_sxr: Z-score threshold for Soft X-ray (SoLEXS) flare trigger.
        - z_thresh_hxr: Z-score threshold for Hard X-ray (HEL1OS) flare trigger.
        - baseline_window: Window size in seconds (or steps) to compute background baseline.
        """
        self.z_thresh_sxr = z_thresh_sxr
        self.z_thresh_hxr = z_thresh_hxr
        self.baseline_window = baseline_window

    def compute_baselines(self, flux):
        """
        Computes rolling background baseline and noise level (standard deviation).
        Uses a moving median to prevent flare spikes from inflating the background estimate.
        """
        # Convert to series for pandas rolling window functions
        s = pd.Series(flux)
        
        # Background is estimated as the rolling median
        background = s.rolling(window=self.baseline_window, min_periods=30, center=False).median()
        # Fallback for initial values
        background = background.ffill().bfill()
        
        # Noise level is estimated as rolling standard deviation
        noise_std = s.rolling(window=self.baseline_window, min_periods=30, center=False).std()
        noise_std = noise_std.ffill().bfill()
        # Prevent division by zero
        noise_std = np.clip(noise_std, 1e-3, None)
        
        return background.values, noise_std.values

    def detect_single_channel(self, times, flux, z_thresh, recovery_factor=0.5):
        """
        Detects flares in a single channel using Z-scores.
        Returns a list of event dictionaries:
        [{'start_time', 'peak_time', 'end_time', 'peak_flux', 'bg_at_peak'}]
        """
        bg, std = self.compute_baselines(flux)
        z_scores = (flux - bg) / std
        
        events = []
        in_flare = False
        start_idx = None
        peak_idx = None
        
        recovery_thresh = z_thresh * recovery_factor
        
        for i in range(len(times)):
            z = z_scores[i]
            
            if not in_flare:
                # Trigger start
                if z >= z_thresh:
                    in_flare = True
                    start_idx = i
                    peak_idx = i
            else:
                # Track peak
                if flux[i] > flux[peak_idx]:
                    peak_idx = i
                
                # Trigger end (recovery below threshold)
                if z < recovery_thresh or i == len(times) - 1:
                    in_flare = False
                    events.append({
                        "start_idx": start_idx,
                        "peak_idx": peak_idx,
                        "end_idx": i,
                        "start_time": float(times[start_idx]),
                        "peak_time": float(times[peak_idx]),
                        "end_time": float(times[i]),
                        "peak_flux": float(flux[peak_idx]),
                        "bg_at_peak": float(bg[peak_idx])
                    })
                    
        return events

    @staticmethod
    def classify_flare(sxr_peak_above_bg):
        """
        Classifies flare category based on net peak soft X-ray flux (above background).
        Threshold numbers are illustrative counts/rate values that can be scaled.
        """
        flux = sxr_peak_above_bg
        if flux < 500:
            return "B"
        elif flux < 2500:
            return "C"
        elif flux < 10000:
            return "M"
        else:
            return "X"

    def run_nowcast(self, df):
        """
        Runs joint nowcasting on the input DataFrame.
        Expected columns: 'time', 'solexs_flux', 'hel1os_flux', 'gti_valid'
        Returns:
        - df: DataFrame updated with nowcast flag columns.
        - catalog: List of merged SXR/HXR events.
        """
        times = df["time"].values
        sxr_flux = df["solexs_flux"].values
        hxr_flux = df["hel1os_flux"].values
        
        # Apply mask for GTI if present
        gti_mask = df["gti_valid"].values if "gti_valid" in df.columns else np.ones(len(df), dtype=bool)
        
        # Compute baselines for Z-score flag exports
        sxr_bg, sxr_std = self.compute_baselines(sxr_flux)
        hxr_bg, hxr_std = self.compute_baselines(hxr_flux)
        
        sxr_z = (sxr_flux - sxr_bg) / sxr_std
        hxr_z = (hxr_flux - hxr_bg) / hxr_std
        
        # Mask Z-scores outside GTI to prevent false positives during calibrations/shadows
        sxr_z[~gti_mask] = 0
        hxr_z[~gti_mask] = 0
        
        # Independent detections
        sxr_events = self.detect_single_channel(times, sxr_flux, self.z_thresh_sxr)
        hxr_events = self.detect_single_channel(times, hxr_flux, self.z_thresh_hxr)
        
        # Merge independent catalogs into a Master Catalog
        master_catalog = []
        
        # We loop through Soft X-ray events and match with overlapping Hard X-ray events
        used_hxr_indices = set()
        
        for sxr_ev in sxr_events:
            # SXR flare timestamps
            s_sxr, p_sxr, e_sxr = sxr_ev["start_time"], sxr_ev["peak_time"], sxr_ev["end_time"]
            
            # Look for overlapping HXR flares
            overlapping_hxr = None
            for idx, hxr_ev in enumerate(hxr_events):
                s_hxr, e_hxr = hxr_ev["start_time"], hxr_ev["end_time"]
                
                # Check overlap: start time of one is before end time of other
                if max(s_sxr, s_hxr) <= min(e_sxr, e_hxr):
                    overlapping_hxr = hxr_ev
                    used_hxr_indices.add(idx)
                    break
            
            # Calculate metrics
            net_sxr_peak = sxr_ev["peak_flux"] - sxr_ev["bg_at_peak"]
            flare_class = self.classify_flare(net_sxr_peak)
            
            if overlapping_hxr:
                neupert_lag = p_sxr - overlapping_hxr["peak_time"]
                master_entry = {
                    "id": f"FLARE_{int(s_sxr)}",
                    "start_time": s_sxr,
                    "end_time": max(e_sxr, overlapping_hxr["end_time"]),
                    "sxr_peak_time": p_sxr,
                    "hxr_peak_time": overlapping_hxr["peak_time"],
                    "peak_sxr_flux": sxr_ev["peak_flux"],
                    "peak_hxr_flux": overlapping_hxr["peak_flux"],
                    "neupert_lag_sec": float(neupert_lag),
                    "flare_class": flare_class,
                    "has_hxr": True
                }
            else:
                # SXR only thermal flare (no energetic particle acceleration detected in HXR)
                master_entry = {
                    "id": f"FLARE_{int(s_sxr)}",
                    "start_time": s_sxr,
                    "end_time": e_sxr,
                    "sxr_peak_time": p_sxr,
                    "hxr_peak_time": None,
                    "peak_sxr_flux": sxr_ev["peak_flux"],
                    "peak_hxr_flux": 0.0,
                    "neupert_lag_sec": None,
                    "flare_class": flare_class,
                    "has_hxr": False
                }
            master_catalog.append(master_entry)
            
        # Add HXR-only events (rare, e.g. micro-bursts without significant heating)
        for idx, hxr_ev in enumerate(hxr_events):
            if idx not in used_hxr_indices:
                s_hxr, p_hxr, e_hxr = hxr_ev["start_time"], hxr_ev["peak_time"], hxr_ev["end_time"]
                master_catalog.append({
                    "id": f"FLARE_{int(s_hxr)}",
                    "start_time": s_hxr,
                    "end_time": e_hxr,
                    "sxr_peak_time": None,
                    "hxr_peak_time": p_hxr,
                    "peak_sxr_flux": 0.0,
                    "peak_hxr_flux": hxr_ev["peak_flux"],
                    "neupert_lag_sec": None,
                    "flare_class": "Impulsive Sub-flare",
                    "has_hxr": True
                })
        
        # Sort catalog by start time
        master_catalog.sort(key=lambda x: x["start_time"])
        
        # Add flags to output DataFrame
        df["sxr_z"] = sxr_z
        df["hxr_z"] = hxr_z
        df["sxr_flare_active"] = False
        df["hxr_flare_active"] = False
        
        for ev in sxr_events:
            df.loc[ev["start_idx"]:ev["end_idx"], "sxr_flare_active"] = True
        for ev in hxr_events:
            df.loc[ev["start_idx"]:ev["end_idx"], "hxr_flare_active"] = True
            
        df["nowcast_active"] = df["sxr_flare_active"] | df["hxr_flare_active"]
        
        return df, master_catalog
