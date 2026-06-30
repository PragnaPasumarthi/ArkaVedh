import React from 'react';

function Overview() {
  const objectives = [
    {
      num: "01",
      title: "Nowcasting Solar Flares",
      desc: "Detect ongoing solar flares in real-time by analyzing combined soft and hard X-ray light curves from Aditya-L1 SoLEXS and HEL1OS payloads.",
      color: "var(--accent)"
    },
    {
      num: "02",
      title: "Forecasting Solar Flares",
      desc: "Predict imminent flares several minutes before they occur by identifying precursor patterns — rapid HXR spikes and rising spectral hardness ratios — in the time-series data.",
      color: "var(--primary)"
    },
    {
      num: "03",
      title: "Multi-Class Flare Classification",
      desc: "Automatically classify detected flares into standard NOAA categories (A, B, C, M, X), with each class being ~10× more energetic than the previous, to quantify the threat level.",
      color: "var(--secondary)"
    },
    {
      num: "04",
      title: "Automated Early Warning System",
      desc: "Generate actionable alerts with quantifiable lead times to protect Earth-bound satellite communications, GPS navigation systems, and power grid infrastructure.",
      color: "var(--danger)"
    }
  ];

  return (
    <section
      id="project-overview"
      style={{
        padding: '80px 40px 60px',
        maxWidth: '1200px',
        margin: '0 auto',
        position: 'relative',
        zIndex: 10
      }}
    >
      {/* 1. Main Project Description Card */}
      <div
        className="glass-panel"
        style={{
          marginBottom: '80px',
          padding: '40px',
          borderLeft: '4px solid var(--primary)',
          background: 'linear-gradient(90deg, rgba(255, 107, 0, 0.04) 0%, rgba(255, 255, 255, 0.02) 100%)'
        }}
      >
        <h3
          className="font-display"
          style={{
            fontSize: '1.8rem',
            color: 'var(--primary)',
            letterSpacing: '3px',
            marginBottom: '20px'
          }}
        >
          PROBLEM STATEMENT
        </h3>
        <p
          style={{
            fontSize: '1.1rem',
            lineHeight: '1.9',
            color: 'var(--text)',
            fontWeight: '300',
            letterSpacing: '0.3px'
          }}
        >
          Solar flares are sudden, intense bursts of radiation originating from the release of magnetic energy
          in the solar atmosphere. These events can trigger severe space weather disruptions, impacting
          Earth-bound <strong>satellite communications</strong>, <strong>GPS navigation</strong>, and <strong>power grids</strong>.
          Anticipating these disruptions is critical for infrastructure safeguarding.
        </p>
        <p
          style={{
            fontSize: '1.1rem',
            lineHeight: '1.9',
            color: 'var(--text)',
            fontWeight: '300',
            marginTop: '16px',
            letterSpacing: '0.3px'
          }}
        >
          ISRO's <strong>Aditya-L1</strong> mission continuously monitors the Sun from Lagrange Point L1 using
          two X-ray payloads: <strong>SoLEXS</strong> (Solar Low Energy X-ray Spectrometer, 1–15 keV soft X-rays)
          and <strong>HEL1OS</strong> (High Energy L1 Orbiting X-ray Spectrometer, 10–100 keV hard X-rays).
          This challenge requires building an automated algorithmic pipeline that uses combined time-series data
          from both instruments to <strong>nowcast</strong> (detect in real-time) and <strong>forecast</strong> (predict before occurrence)
          these solar flares.
        </p>

        {/* Key Concepts Summary Row */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px',
            marginTop: '30px',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255,255,255,0.06)'
          }}
        >
          {[
            { label: "Nowcasting", value: "Detect flare happening NOW in real-time" },
            { label: "Forecasting", value: "Predict flare BEFORE it happens" },
            { label: "Flare Classes", value: "A, B, C, M, X — each 10× stronger" },
            { label: "SoLEXS Range", value: "1–15 keV Soft X-ray (thermal)" },
            { label: "HEL1OS Range", value: "10–100 keV Hard X-ray (non-thermal)" },
            { label: "#1 Challenge", value: "Class imbalance — flares are rare events" },
          ].map((item, i) => (
            <div key={i} style={{ padding: '12px', background: 'rgba(255,255,255,0.02)', borderRadius: '6px', borderLeft: '2px solid var(--accent)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--accent)', fontFamily: 'var(--font-display)', letterSpacing: '1px', marginBottom: '4px' }}>{item.label}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text)', fontWeight: '300', lineHeight: '1.3' }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Objectives Section */}
      <div>
        <h3
          className="font-display text-glow"
          style={{
            fontSize: '2rem',
            textAlign: 'center',
            letterSpacing: '4px',
            marginBottom: '50px',
            color: '#fff'
          }}
        >
          CORE OBJECTIVES
        </h3>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '24px'
          }}
        >
          {objectives.map((obj, i) => (
            <div
              key={i}
              className="glass-panel"
              style={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '220px',
                borderTop: `2px solid ${obj.color}`
              }}
            >
              <span
                className="font-display"
                style={{
                  fontSize: '2rem',
                  fontWeight: '900',
                  color: obj.color,
                  opacity: 0.8,
                  display: 'block',
                  marginBottom: '10px'
                }}
              >
                {obj.num}
              </span>
              <h4
                className="font-display"
                style={{
                  fontSize: '1.1rem',
                  fontWeight: '700',
                  color: '#fff',
                  marginBottom: '12px',
                  letterSpacing: '1px'
                }}
              >
                {obj.title}
              </h4>
              <p
                style={{
                  fontSize: '0.9rem',
                  color: 'var(--text-muted)',
                  lineHeight: '1.6',
                  fontWeight: '300'
                }}
              >
                {obj.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Overview;
