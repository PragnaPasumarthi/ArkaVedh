import React from 'react';

const stages = [
  {
    number: "01",
    title: "Data Collection & Understanding",
    color: "var(--accent)",
    items: [
      "SoLEXS (1–15 keV soft X-ray) + HEL1OS (10–100 keV hard X-ray) time-series from Aditya-L1 at Lagrange Point L1",
      "Level-1 event lists and Level-2 binned light curves downloaded from ISSDC PRADAN portal",
      "Cross-referenced with NOAA GOES flare event catalog for targeted acquisition"
    ]
  },
  {
    number: "02",
    title: "Data Preprocessing & Cleaning",
    color: "#a78bfa",
    items: [
      "GTI (Good Time Interval) filtering to remove orbital shadow, eclipse, and calibration segments",
      "Noise removal via rolling median baselining and signal smoothing",
      "Normalization, unit conversion, and temporal alignment of dual-channel streams"
    ]
  },
  {
    number: "03",
    title: "Event Labeling & Ground Truth",
    color: "var(--secondary)",
    items: [
      "Map NOAA/GOES flare catalog entries to Aditya-L1 time-series windows",
      "Label each window as: No Flare / Precursor / C-class / M-class / X-class",
      "Handle class imbalance (#1 challenge) via SMOTE oversampling and class-weighted loss"
    ]
  },
  {
    number: "04",
    title: "Model Selection & Training",
    color: "var(--primary)",
    items: [
      "CNN-LSTM or Transformer architecture for time-series pattern recognition",
      "Binary output (flare / no-flare) for nowcasting + multi-class output for forecasting",
      "Rolling window feature extraction: flux velocity, acceleration, spectral hardness ratio (HXR/SXR)"
    ]
  },
  {
    number: "05",
    title: "Evaluation & Metrics",
    color: "#f472b6",
    items: [
      "True Skill Statistic (TSS) and Heidke Skill Score (HSS) for imbalanced flare classes",
      "Precision, recall, and F1 across A, B, C, M, X flare categories",
      "Lead-time analysis: How many minutes before peak does the alert trigger?"
    ]
  },
  {
    number: "06",
    title: "Automated Pipeline & Alert System",
    color: "var(--danger)",
    items: [
      "Real-time ingestion of SoLEXS + HEL1OS data → preprocessing → ML inference",
      "Threshold-based alert triggers with probability score and lead-time estimate",
      "Interactive dashboard: dual light-curve charts, nowcast status, forecast gauge, downloadable catalog"
    ]
  }
];

function TechStack() {
  return (
    <section
      style={{
        padding: '80px 40px',
        maxWidth: '1200px',
        margin: '0 auto',
        position: 'relative',
        zIndex: 10
      }}
    >
      <h3
        className="font-display text-glow"
        style={{
          fontSize: '2rem',
          textAlign: 'center',
          letterSpacing: '4px',
          marginBottom: '16px',
          color: '#fff'
        }}
      >
        PROJECT PIPELINE FLOW
      </h3>
      <p style={{ textAlign: 'center', color: 'var(--text-muted)', marginBottom: '60px', fontSize: '0.95rem', fontWeight: '300' }}>
        End-to-end methodology from raw Aditya-L1 telemetry to actionable space weather alerts
      </p>

      {/* Vertical pipeline flow */}
      <div style={{ position: 'relative' }}>
        {/* Vertical connecting line */}
        <div style={{
          position: 'absolute',
          left: '38px',
          top: '60px',
          bottom: '60px',
          width: '2px',
          background: 'linear-gradient(to bottom, var(--accent), var(--primary), var(--danger))',
          opacity: 0.3,
          zIndex: 0
        }} />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {stages.map((stage, i) => (
            <div
              key={i}
              style={{ display: 'flex', gap: '24px', alignItems: 'flex-start', position: 'relative', zIndex: 1 }}
            >
              {/* Stage Number Circle */}
              <div
                className="font-display"
                style={{
                  minWidth: '78px',
                  height: '78px',
                  borderRadius: '50%',
                  border: `2px solid ${stage.color}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.4rem',
                  fontWeight: '900',
                  color: stage.color,
                  background: 'rgba(5, 8, 22, 0.95)',
                  boxShadow: `0 0 20px ${stage.color}30`,
                  flexShrink: 0
                }}
              >
                {stage.number}
              </div>

              {/* Stage Content */}
              <div
                className="glass-panel"
                style={{
                  flex: 1,
                  padding: '20px 28px',
                  borderLeft: `3px solid ${stage.color}`,
                  background: `linear-gradient(90deg, ${stage.color}06 0%, rgba(255,255,255,0.02) 100%)`
                }}
              >
                <h4
                  className="font-display"
                  style={{
                    fontSize: '1.05rem',
                    fontWeight: '700',
                    color: stage.color,
                    letterSpacing: '1.5px',
                    marginBottom: '14px'
                  }}
                >
                  STAGE {stage.number} — {stage.title.toUpperCase()}
                </h4>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {stage.items.map((item, j) => (
                    <li
                      key={j}
                      style={{
                        fontSize: '0.9rem',
                        color: 'var(--text-muted)',
                        lineHeight: '1.5',
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'flex-start',
                        fontWeight: '300'
                      }}
                    >
                      <span style={{ color: stage.color, marginTop: '3px', flexShrink: 0 }}>▸</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Arrow connector (except last) */}
              {i < stages.length - 1 && (
                <div style={{
                  position: 'absolute',
                  left: '32px',
                  bottom: '-18px',
                  fontSize: '1.2rem',
                  color: stage.color,
                  opacity: 0.5,
                  zIndex: 2
                }}>
                  ↓
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Key Concepts at a Glance */}
      <div
        className="glass-panel"
        style={{
          marginTop: '60px',
          padding: '32px 40px',
          borderTop: '2px solid var(--secondary)',
          background: 'rgba(255, 217, 61, 0.03)'
        }}
      >
        <h4
          className="font-display"
          style={{ fontSize: '1.1rem', color: 'var(--secondary)', letterSpacing: '2px', marginBottom: '20px' }}
        >
          KEY CONCEPTS AT A GLANCE
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
          {[
            { label: "Nowcasting", def: "Detect a flare happening NOW in real-time from current sensor readings" },
            { label: "Forecasting", def: "Predict a flare BEFORE it peaks using precursor signal patterns" },
            { label: "Flare Classes", def: "A → B → C → M → X — each class is ~10× stronger than the previous" },
            { label: "SoLEXS (Soft)", def: "1–15 keV soft X-ray — measures thermal plasma heating in the corona" },
            { label: "HEL1OS (Hard)", def: "10–100 keV hard X-ray — tracks non-thermal electron acceleration bursts" },
            { label: "Dual Sensor Advantage", def: "Combined SXR + HXR provides better flare signatures than either sensor alone" },
          ].map((c, i) => (
            <div key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
              <span style={{ color: 'var(--secondary)', fontSize: '1rem', marginTop: '2px', flexShrink: 0 }}>•</span>
              <div>
                <span style={{ color: 'var(--text)', fontWeight: '600', fontSize: '0.9rem' }}>{c.label}: </span>
                <span style={{ color: 'var(--text-muted)', fontWeight: '300', fontSize: '0.9rem' }}>{c.def}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TechStack;
