import React, { useRef, useEffect, useState } from 'react';

function InteractiveSun() {
  const canvasRef = useRef(null);
  const [hoveredRegion, setHoveredRegion] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  // Solar Active Regions definitions (positioned relative to Sun center)
  const activeRegions = [
    {
      id: "AR 13664",
      xRel: -0.4, // normalized coordinate (-1 to 1)
      yRel: 0.1,
      temp: "3.2 Million K",
      magnetic: "Beta-Gamma-Delta",
      flareProb: "88% M-Class, 32% X-Class",
      desc: "Extremely complex magnetic configuration. Responsible for historical G5 geomagnetic storm."
    },
    {
      id: "AR 13540",
      xRel: 0.3,
      yRel: -0.3,
      temp: "2.1 Million K",
      magnetic: "Beta-Gamma",
      flareProb: "45% M-Class, 5% X-Class",
      desc: "Stable region with moderate bipolar shearing. Occasional C-class eruptions."
    },
    {
      id: "AR 13720",
      xRel: 0.1,
      yRel: 0.4,
      temp: "2.8 Million K",
      magnetic: "Delta",
      flareProb: "70% M-Class, 18% X-Class",
      desc: "Rapidly growing magnetic flux tubes indicating high probability of flares in the next 12 hours."
    }
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let rotationAngle = 0;

    const resizeCanvas = () => {
      canvas.width = 400;
      canvas.height = 400;
    };
    resizeCanvas();

    const drawSun = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const radius = 130;

      // 1. Draw outer glowing corona
      const coronaGlow = ctx.createRadialGradient(cx, cy, radius - 10, cx, cy, radius + 70);
      coronaGlow.addColorStop(0, 'rgba(255, 107, 0, 0.4)');
      coronaGlow.addColorStop(0.3, 'rgba(255, 217, 61, 0.25)');
      coronaGlow.addColorStop(0.6, 'rgba(255, 78, 0, 0.08)');
      coronaGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = coronaGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 70, 0, Math.PI * 2);
      ctx.fill();

      // 2. Draw Sun sphere with radial gradient (coronal heat)
      const sunGradient = ctx.createRadialGradient(cx - 30, cy - 30, 10, cx, cy, radius);
      sunGradient.addColorStop(0, '#FFFFFF');
      sunGradient.addColorStop(0.2, '#FFF6B3');
      sunGradient.addColorStop(0.5, '#FFD93D');
      sunGradient.addColorStop(0.8, '#FF6B00');
      sunGradient.addColorStop(1, '#B33600');
      ctx.fillStyle = sunGradient;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      // 3. Draw rotating solar convection cells/patterns (visual effect)
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.clip(); // clip inside sun sphere

      rotationAngle += 0.002;
      ctx.translate(cx, cy);
      ctx.rotate(rotationAngle);
      
      // Draw concentric bands / cells
      ctx.strokeStyle = 'rgba(255, 107, 0, 0.15)';
      ctx.lineWidth = 4;
      for (let i = 1; i <= 6; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, radius * (i / 7), 0, Math.PI * 2);
        ctx.stroke();
      }
      
      // Draw wavy filaments (convective structures)
      ctx.fillStyle = 'rgba(179, 54, 0, 0.12)';
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.ellipse(
          Math.sin(rotationAngle + i) * 60, 
          Math.cos(rotationAngle * 0.7 + i) * 60, 
          35, 15, i * 45 * Math.PI / 180, 0, Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();

      // 4. Draw Active Regions hotspots
      activeRegions.forEach((region) => {
        // Calculate dynamic coordinate based on rotation (mock rotation on sphere)
        const x = cx + region.xRel * radius;
        const y = cy + region.yRel * radius;

        // Glowing hotspot
        const pulse = 1 + Math.sin(Date.now() * 0.004) * 0.25;
        const spotRadius = 10 * pulse;
        
        const spotGlow = ctx.createRadialGradient(x, y, 2, x, y, spotRadius * 2);
        spotGlow.addColorStop(0, '#FFFFFF');
        spotGlow.addColorStop(0.3, 'rgba(56, 189, 248, 0.9)'); // Cyan active highlight
        spotGlow.addColorStop(0.6, 'rgba(255, 107, 0, 0.4)');
        spotGlow.addColorStop(1, 'rgba(255, 107, 0, 0)');
        
        ctx.fillStyle = spotGlow;
        ctx.beginPath();
        ctx.arc(x, y, spotRadius * 2, 0, Math.PI * 2);
        ctx.fill();

        // Hotspot center point
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();

        // Pulse border
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x, y, spotRadius * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      });

      animationId = requestAnimationFrame(drawSun);
    };

    drawSun();

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, []);

  const handleMouseMove = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const xMouse = e.clientX - rect.left;
    const yMouse = e.clientY - rect.top;

    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = 130;

    let found = null;
    activeRegions.forEach((region) => {
      const x = cx + region.xRel * radius;
      const y = cy + region.yRel * radius;
      
      const distance = Math.sqrt((xMouse - x) ** 2 + (yMouse - y) ** 2);
      if (distance < 25) { // hover radius threshold
        found = region;
      }
    });

    if (found) {
      setHoveredRegion(found);
      setTooltipPos({ x: e.clientX - rect.left + 20, y: e.clientY - rect.top + 20 });
    } else {
      setHoveredRegion(null);
    }
  };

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
      <div 
        className="glass-panel" 
        style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', 
          gap: '40px',
          alignItems: 'center'
        }}
      >
        {/* Canvas container */}
        <div 
          style={{ 
            display: 'flex', 
            justifyContent: 'center', 
            alignItems: 'center',
            position: 'relative'
          }}
        >
          <canvas
            ref={canvasRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoveredRegion(null)}
            style={{ 
              cursor: 'pointer',
              filter: 'drop-shadow(0 0 20px rgba(255, 107, 0, 0.2))'
            }}
          />

          {/* Hover Tooltip Overlay inside glass container */}
          {hoveredRegion && (
            <div
              className="glass-panel text-glow-cyan"
              style={{
                position: 'absolute',
                left: `${tooltipPos.x}px`,
                top: `${tooltipPos.y}px`,
                zIndex: 20,
                padding: '16px',
                pointerEvents: 'none',
                minWidth: '220px',
                border: '1px solid var(--accent)',
                backgroundColor: 'rgba(5, 8, 22, 0.95)',
                boxShadow: '0 0 20px rgba(56, 189, 248, 0.2)'
              }}
            >
              <h5 
                className="font-display" 
                style={{ color: 'var(--accent)', fontSize: '1rem', marginBottom: '8px' }}
              >
                {hoveredRegion.id}
              </h5>
              <div style={{ fontSize: '0.85rem', lineHeight: '1.4', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <p><strong>Temp:</strong> {hoveredRegion.temp}</p>
                <p><strong>Magnetic:</strong> {hoveredRegion.magnetic}</p>
                <p><strong>Flare Prob:</strong> {hoveredRegion.flareProb}</p>
                <p style={{ marginTop: '4px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {hoveredRegion.desc}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Text descriptions */}
        <div>
          <h3 
            className="font-display text-glow" 
            style={{ fontSize: '1.8rem', color: '#fff', marginBottom: '20px', letterSpacing: '2px' }}
          >
            ACTIVE REGION MONITOR
          </h3>
          <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', marginBottom: '24px', fontWeight: '300' }}>
            Hover over the active regions on the interactive solar disk to view spatial telemetry. 
            Active regions are clusters of strong magnetic fluxes on the solar surface. 
            Arkavedh monitors these regions in real-time. Extreme magnetic twist configurations 
            (such as the <strong>Beta-Gamma-Delta</strong> configurations) store high amounts of energy 
            and represent the primary locations of imminent solar flares.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--accent)', boxShadow: '0 0 8px var(--accent)' }} />
              <span style={{ fontSize: '0.9rem' }}><strong>Beta-Gamma-Delta</strong>: Highly sheared magnetic fields (High Danger)</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--primary)', boxShadow: '0 0 8px var(--primary)' }} />
              <span style={{ fontSize: '0.9rem' }}><strong>Beta-Gamma</strong>: Moderately active structures (Medium Risk)</span>
            </div>
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: 'var(--secondary)', boxShadow: '0 0 8px var(--secondary)' }} />
              <span style={{ fontSize: '0.9rem' }}><strong>Alpha</strong>: Bipolar structures with low flare risk (Quiet)</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default InteractiveSun;
