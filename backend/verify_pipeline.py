import sys
import os

# Ensure the backend directory is in python path
sys.path.append(os.path.dirname(__file__))

from data_loader import SolarFlareSimulator
from nowcaster import FlareNowcaster
from forecaster import FlareForecaster

def run_tests():
    print("====== ARKAVEDH BACKEND VERIFICATION PIPELINE ======")
    
    # 1. Test Simulator
    print("\n1. Running Solar Flare Simulator...")
    sim = SolarFlareSimulator(seed=123)
    df = sim.generate_stream(duration_sec=3600, time_step=1.0)
    print(f"   Generated {len(df)} ticks of telemetry.")
    assert len(df) == 3600, "Simulator did not generate correct duration."
    assert "solexs_flux" in df.columns, "Missing soft X-ray column."
    assert "hel1os_flux" in df.columns, "Missing hard X-ray column."
    print("   [OK] Simulator outputs correct schema.")

    # 2. Test Nowcasting
    print("\n2. Running Algorithmic Nowcaster...")
    nowcaster = FlareNowcaster(z_thresh_sxr=4.0, z_thresh_hxr=5.0)
    df_nowcasted, catalog = nowcaster.run_nowcast(df)
    
    print(f"   Flares detected: {len(catalog)}")
    for f in catalog:
        print(f"   - Flare ID: {f['id']} | Class: {f['flare_class']} | SXR Peak: {f['peak_sxr_flux']:.1f} CPS | Lag: {f['neupert_lag_sec']}s")
    
    assert len(catalog) > 0, "No flares were detected in simulated data (should detect at least C and M class flares)."
    assert "nowcast_active" in df_nowcasted.columns, "Missing nowcast flag in results."
    print("   [OK] Nowcast successfully identified and classified flares.")

    # 3. Test Forecasting
    print("\n3. Testing AI Forecaster...")
    forecaster = FlareForecaster(forecast_window_sec=600)
    
    # Test zero-shot physics rule probability
    probs_heuristic = forecaster.predict_probability(df["solexs_flux"].values, df["hel1os_flux"].values)
    print(f"   Heuristic forecast bounds: [{probs_heuristic.min():.4f}, {probs_heuristic.max():.4f}]")
    assert probs_heuristic.max() > 0.40, "Heuristic didn't trigger higher probability on flare pre-cursors."
    
    # Test training the ML Random Forest model
    print("   Training Random Forest classifier on dataset...")
    trained = forecaster.train(df_nowcasted)
    print(f"   Model trained status: {trained}")
    assert trained == True, "Failed to train machine learning model."
    
    # Test inference using trained Random Forest model
    probs_ml = forecaster.predict_probability(df["solexs_flux"].values, df["hel1os_flux"].values)
    print(f"   ML forecast bounds: [{probs_ml.min():.4f}, {probs_ml.max():.4f}]")
    print("   [OK] ML training and inference pipeline functioning.")

    print("\n==============================================")
    print("  ALL BACKEND TESTS PASSED SUCCESSFULLY! [OK]")
    print("==============================================")

if __name__ == "__main__":
    run_tests()
