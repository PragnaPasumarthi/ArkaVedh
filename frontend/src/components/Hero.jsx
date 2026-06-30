import React from 'react';

function Hero({ onLaunch }) {
  const handleScrollToOverview = () => {
    const el = document.getElementById('project-overview');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      style={{
        minHeight: '85vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        textAlign: 'center',
        padding: '60px 20px',
        position: 'relative',
        zIndex: 10,
        overflow: 'hidden'
      }}
    >
      {/* Background Solar Flare Ambience */}
      <div 
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: '450px',
          height: '450px',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,107,0,0.15) 0%, transparent 70%)',
          filter: 'blur(30px)',
          animation: 'pulse-slow 8s infinite ease-in-out',
          pointerEvents: 'none',
          zIndex: -1
        }}
      />

      <div style={{ maxWidth: '900px' }} className="text-container-with-bg">
        {/* Subtle glowing badge */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            backgroundColor: 'rgba(255, 107, 0, 0.08)',
            border: '1px solid rgba(255, 107, 0, 0.3)',
            padding: '6px 16px',
            borderRadius: '50px',
            fontSize: '0.85rem',
            color: 'var(--secondary)',
            fontWeight: '600',
            letterSpacing: '2px',
            fontFamily: 'var(--font-display)',
            marginBottom: '30px',
            boxShadow: '0 0 15px rgba(255, 107, 0, 0.15)'
          }}
          className="floating-element"
        >
          <span 
            style={{ 
              width: '6px', 
              height: '6px', 
              borderRadius: '50%', 
              backgroundColor: '#FF6B00',
              animation: 'ping 1.5s infinite ease-in-out'
            }}
          />
          BHARATIYA ANTARIKSH HACKATHON
        </div>

        {/* Large Cinematic Title */}
        <h1
          className="font-display"
          style={{
            fontSize: '5.5rem',
            fontWeight: '900',
            letterSpacing: '12px',
            lineHeight: '1.05',
            background: 'linear-gradient(180deg, #FFFFFF 30%, #FFD93D 70%, #FF6B00 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 0 30px rgba(255, 107, 0, 0.25))',
            marginBottom: '15px'
          }}
        >
          ARKAVEDH
        </h1>

        {/* Subtitle */}
        <h2
          className="font-display"
          style={{
            fontSize: '1.6rem',
            fontWeight: '700',
            letterSpacing: '3px',
            color: 'var(--text)',
            opacity: 0.95,
            marginBottom: '20px',
            lineHeight: '1.4'
          }}
        >
          Forecasting & Nowcasting of Solar Flares using Aditya-L1 X-ray Data
        </h2>

        {/* Tagline */}
        <p
          style={{
            fontSize: '1.15rem',
            color: 'var(--text-muted)',
            fontWeight: '300',
            maxWidth: '650px',
            margin: '0 auto 40px',
            lineHeight: '1.6',
            letterSpacing: '1px'
          }}
        >
          Turning Solar Signals into Space Weather Intelligence to Safeguard Global Telecommunications and Earth-Orbiting Infrastructures.
        </p>

        {/* Action Buttons */}
        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <button onClick={onLaunch} className="btn-primary">
            LAUNCH MISSION CONTROL
          </button>
          <button onClick={handleScrollToOverview} className="btn-secondary">
            EXPLORE PROJECT
          </button>
        </div>
      </div>

      {/* CSS Styles for animations */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.6; transform: translate(-50%, -50%) scale(0.9); }
          50% { opacity: 1; transform: translate(-50%, -50%) scale(1.1); }
        }
        @keyframes ping {
          0% { transform: scale(1); opacity: 1; }
          100% { transform: scale(2.5); opacity: 0; }
        }
      `}} />
    </section>
  );
}

export default Hero;
