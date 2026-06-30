import React, { useState, useEffect } from 'react';
import Hero from './components/Hero';
import Overview from './components/Overview';
import InteractiveSun from './components/InteractiveSun';
import FlareDashboard from './components/FlareDashboard';
import FlareCatalogue from './components/FlareCatalogue';
import TechStack from './components/TechStack';
import Team from './components/Team';
import Footer from './components/Footer';

function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [animationPhase, setAnimationPhase] = useState('dark'); // dark, sun-appear, zoom-out, complete
  const [skipAnimation, setSkipAnimation] = useState(false);

  // Cinematic opening animation scheduler
  useEffect(() => {
    // Check if user already saw animation in this session
    const sawAnimation = sessionStorage.getItem('arkavedh_intro_seen');
    if (sawAnimation) {
      setAnimationPhase('complete');
      setSkipAnimation(true);
      return;
    }

    // Phase 1: Dark screen (0 - 1.0s) -> already active
    
    // Phase 2: Sun appears (1.0s - 3.5s)
    const t1 = setTimeout(() => {
      setAnimationPhase('sun-appear');
    }, 1000);

    // Phase 3: Zoom out camera (3.5s - 5.0s)
    const t2 = setTimeout(() => {
      setAnimationPhase('zoom-out');
    }, 3500);

    // Phase 4: Fade in content (5.0s+)
    const t3 = setTimeout(() => {
      setAnimationPhase('complete');
      sessionStorage.setItem('arkavedh_intro_seen', 'true');
    }, 5000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, []);

  const handleSkip = () => {
    setAnimationPhase('complete');
    setSkipAnimation(true);
    sessionStorage.setItem('arkavedh_intro_seen', 'true');
  };

  // Generate background stars
  const renderStars = () => {
    const stars = [];
    const seed = 12345;
    const random = (s) => {
      const x = Math.sin(s) * 10000;
      return x - Math.floor(x);
    };
    
    for (let i = 0; i < 120; i++) {
      const top = random(seed + i) * 100;
      const left = random(seed + i * 2) * 100;
      const size = random(seed + i * 3) * 2 + 1;
      const delay = random(seed + i * 4) * 5;
      
      stars.push(
        <div
          key={i}
          className="star"
          style={{
            top: `${top}%`,
            left: `${left}%`,
            width: `${size}px`,
            height: `${size}px`,
            animationDelay: `${delay}s`,
          }}
        />
      );
    }
    return stars;
  };

  // Generate animated meteor streaks
  const renderMeteors = () => {
    const meteors = [];
    for (let i = 0; i < 3; i++) {
      const top = Math.random() * 50;
      const left = Math.random() * 80;
      const delay = Math.random() * 12 + 2;
      const duration = Math.random() * 4 + 4;
      meteors.push(
        <div
          key={i}
          className="meteor"
          style={{
            top: `${top}%`,
            left: `${left}%`,
            animationDelay: `${delay}s`,
            animationDuration: `${duration}s`,
          }}
        />
      );
    }
    return meteors;
  };

  const isIntroActive = animationPhase !== 'complete';

  return (
    <div style={{ position: 'relative', minHeight: '100vh', overflowX: 'hidden' }}>
      {/* 1. Global Space Background */}
      <div className="stars-container">
        {renderStars()}
        {renderMeteors()}
      </div>

      {/* 2. Cinematic Cinematic Sun Overlay */}
      {isIntroActive && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: '#050816',
            zIndex: 100,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            flexDirection: 'column',
            transition: 'opacity 1s ease',
            opacity: animationPhase === 'zoom-out' ? 0.9 : 1
          }}
        >
          {/* Glowing Sun */}
          <div
            style={{
              width: '180px',
              height: '180px',
              borderRadius: '50%',
              background: 'radial-gradient(circle, #FFF 0%, #FFD93D 30%, #FF6B00 60%, rgba(255, 107, 0, 0) 100%)',
              boxShadow: '0 0 80px 20px #FF6B00, 0 0 150px 40px rgba(255, 107, 0, 0.4)',
              transition: 'all 2s cubic-bezier(0.25, 1, 0.5, 1)',
              transform: animationPhase === 'dark' 
                ? 'scale(0)' 
                : animationPhase === 'sun-appear' 
                  ? 'scale(1)' 
                  : 'scale(0.7) translateY(-100px)',
              opacity: animationPhase === 'dark' ? 0 : 1,
              position: 'relative'
            }}
          >
            {/* Coronal Rays */}
            <div
              style={{
                position: 'absolute',
                inset: '-30px',
                borderRadius: '50%',
                border: '2px solid rgba(255, 217, 61, 0.15)',
                boxShadow: '0 0 30px rgba(255, 217, 61, 0.2)',
                animation: 'spin 20s linear infinite',
                display: animationPhase === 'dark' ? 'none' : 'block'
              }}
            />
          </div>

          <h2
            className="font-display text-glow"
            style={{
              marginTop: '40px',
              fontSize: '1.8rem',
              color: '#fff',
              letterSpacing: '6px',
              transition: 'all 1s ease',
              opacity: animationPhase === 'sun-appear' ? 1 : 0,
              transform: animationPhase === 'sun-appear' ? 'translateY(0)' : 'translateY(20px)',
              fontFamily: 'var(--font-display)'
            }}
          >
            INITIALIZING ADITYA-L1 TELEMETRY...
          </h2>

          <button
            onClick={handleSkip}
            className="btn-secondary"
            style={{
              position: 'absolute',
              bottom: '40px',
              padding: '8px 20px',
              fontSize: '0.8rem',
              opacity: animationPhase === 'sun-appear' ? 0.6 : 0,
              pointerEvents: animationPhase === 'sun-appear' ? 'auto' : 'none'
            }}
          >
            SKIP INTRODUCTION
          </button>
        </div>
      )}

      {/* Style animation spin */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin {
          100% { transform: rotate(360deg); }
        }
      `}} />

      {/* 3. Main Dashboard UI (Fades in when complete) */}
      <div
        style={{
          transition: 'opacity 1s ease',
          opacity: animationPhase === 'complete' ? 1 : 0,
          pointerEvents: animationPhase === 'complete' ? 'auto' : 'none'
        }}
      >
        {/* Navigation Bar */}
        <header className="navbar">
          <div className="logo-container">
            <div
              style={{
                width: '16px',
                height: '16px',
                borderRadius: '50%',
                background: 'var(--primary)',
                boxShadow: '0 0 10px var(--secondary)'
              }}
            />
            <span className="logo-text">ARKAVEDH</span>
          </div>

          <nav>
            <ul className="nav-links">
              <li>
                <span
                  onClick={() => setActiveTab('home')}
                  className={`nav-link ${activeTab === 'home' ? 'active' : ''}`}
                >
                  PROJECT HUB
                </span>
              </li>
              <li>
                <span
                  onClick={() => setActiveTab('dashboard')}
                  className={`nav-link ${activeTab === 'dashboard' ? 'active' : ''}`}
                >
                  MISSION CONTROL
                </span>
              </li>
            </ul>
          </nav>

          <div>
            <button
              onClick={() => setActiveTab(activeTab === 'home' ? 'dashboard' : 'home')}
              className="btn-primary"
              style={{ fontSize: '0.85rem', padding: '8px 20px' }}
            >
              {activeTab === 'home' ? 'LAUNCH MISSION CONTROL' : 'EXPLORE PROJECT'}
            </button>
          </div>
        </header>

        {/* Page Content Router */}
        <main style={{ padding: '0px' }}>
          {activeTab === 'home' ? (
            <div className="text-container-with-bg">
              {/* Radial glow background representing the Sun in corner */}
              <div className="solar-radial-glow" style={{ top: '-100px', right: '-100px' }} />
              
              <Hero onLaunch={() => setActiveTab('dashboard')} />
              <Overview />
              <InteractiveSun />
              <TechStack />
              <Team />
              <Footer />
            </div>
          ) : (
            <div>
              <FlareDashboard />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
