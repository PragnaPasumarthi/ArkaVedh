import React from 'react';

function Team() {
  const members = [
    {
      initial: "01",
      role: "Lead Systems Architect",
      specialty: "Focuses on the end-to-end data pipeline, including automated retrieval from PRADAN, database indexing, and backend scalability for FITS file processing."
    },
    {
      initial: "02",
      role: "Solar Physics Analyst",
      specialty: "Responsible for scientific data validation, including GTI (Good Time Interval) filtering, energy channel selection, and implementing the Neupert effect calculation for flare analysis."
    },
    {
      initial: "03",
      role: "ML & AI Engineer",
      specialty: "Designs and trains the CNN-LSTM and Random Forest models for flare prediction, including feature extraction, class imbalance handling, and evaluation using TSS and Heidke Skill Scores."
    },
    {
      initial: "04",
      role: "Full-Stack Frontend Engineer",
      specialty: "Manages the integration of high-performance scientific visualizations, optimizing the UI for interactive telemetry streaming and real-time dashboard updates."
    }
  ];

  return (
    <section
      style={{
        padding: '60px 40px',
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
          marginBottom: '50px',
          color: '#fff'
        }}
      >
        ARKAVEDH DEVELOPMENT TEAM
      </h3>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '24px'
        }}
      >
        {members.map((m, i) => (
          <div
            key={i}
            className="glass-panel"
            style={{
              padding: '30px 24px',
              textAlign: 'center',
              borderTop: '2px solid var(--secondary)'
            }}
          >
            {/* Round Avatar with number */}
            <div
              style={{
                width: '80px',
                height: '80px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--primary) 0%, var(--secondary) 100%)',
                boxShadow: '0 0 15px rgba(255, 107, 0, 0.3)',
                margin: '0 auto 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.4rem',
                fontWeight: '900',
                color: '#000',
                fontFamily: 'var(--font-display)'
              }}
            >
              {m.initial}
            </div>

            <div
              style={{
                fontSize: '0.7rem',
                color: 'var(--text-muted)',
                fontFamily: 'var(--font-display)',
                letterSpacing: '2px',
                marginBottom: '8px'
              }}
            >
              TEAM MEMBER
            </div>

            <div
              style={{
                fontSize: '0.95rem',
                color: 'var(--secondary)',
                fontWeight: '700',
                letterSpacing: '1px',
                fontFamily: 'var(--font-display)',
                marginBottom: '14px',
                lineHeight: '1.3'
              }}
            >
              {m.role}
            </div>

            <p
              style={{
                fontSize: '0.85rem',
                color: 'var(--text-muted)',
                lineHeight: '1.5',
                fontWeight: '300'
              }}
            >
              {m.specialty}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export default Team;
