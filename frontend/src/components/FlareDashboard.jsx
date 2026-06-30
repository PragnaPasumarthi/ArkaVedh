import React, { useState, useEffect, useRef } from 'react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, AreaChart, Area } from 'recharts';
import { Play, Pause, RotateCcw, AlertTriangle, ShieldAlert, Cpu, Upload, Database, RefreshCw, Volume2, VolumeX, Flame } from 'lucide-react';
import FlareCatalogue from './FlareCatalogue';

// ─── Inline Offline Simulation (works WITHOUT backend) ──────────────────────
function generateOfflineData(flareClass = 'M') {
  const N = 3600;
  const dt = 1;
  const baseSXR = 100;
  const baseHXR = 20;
  const rng = (s) => { const x = Math.sin(s + 1) * 10000; return x - Math.floor(x); };

  const scaleMap = { C: 1.5, M: 6.0, X: 30.0 };
  const scale = scaleMap[flareClass] || 6.0;

  const sxr = new Array(N);
  const hxr = new Array(N);
  const isFlare = new Array(N).fill(false);
  const labels = new Array(N).fill('Normal');

  // Red noise background
  let sv = 0, hv = 0;
  for (let i = 0; i < N; i++) {
    sv = 0.99 * sv + (rng(i) - 0.5) * 1.0;
    hv = 0.95 * hv + (rng(i * 7) - 0.5) * 0.6;
    sxr[i] = baseSXR + sv;
    hxr[i] = baseHXR + hv;
  }

  // Add flare events
  const flares = [
    { t: 1000, dur: 700, cls: 'C', sc: 1.2 },
    { t: 2200, dur: 900, cls: flareClass, sc: scale },
  ];

  for (const f of flares) {
    const si = f.t, ei = Math.min(f.t + f.dur, N);
    const hxrAmp = f.sc * 15;

    // HXR impulsive peak
    for (let i = si; i < ei; i++) {
      const t = i - si;
      const g1 = hxrAmp * Math.exp(-0.5 * ((t - f.dur * 0.25) / (f.dur * 0.08)) ** 2);
      hxr[i] += g1;
      isFlare[i] = true;
      labels[i] = `${f.cls}-Class Flare`;
    }
    // HXR precursor (before start)
    for (let i = Math.max(0, si - 80); i < si; i++) {
      const t = i - si;
      hxr[i] += hxrAmp * 0.07 * Math.exp(-0.5 * (t / 25) ** 2);
    }
    // SXR Neupert heating
    let tsxr = sxr[si - 1] || baseSXR;
    for (let i = si; i < Math.min(ei + 600, N); i++) {
      const ch = (hxr[i] || 0) - baseHXR;
      tsxr += (0.08 * ch - 0.003 * (tsxr - baseSXR)) * dt;
      sxr[i] = tsxr;
      if (i >= ei) { isFlare[i] = true; labels[i] = `${f.cls}-Class Decay`; }
    }
  }

  // Assemble records
  const result = [];
  for (let i = 0; i < N; i++) {
    const sxrVal = Math.max(10, sxr[i]);
    const hxrVal = Math.max(5, hxr[i]);
    const hr = hxrVal / sxrVal;
    // Simple heuristic forecast probability
    const sxrSlope = i > 5 ? (sxr[i] - sxr[i - 5]) / 5 : 0;
    const hxrSlope = i > 5 ? (hxr[i] - hxr[i - 5]) / 5 : 0;
    let prob = 0.03;
    if (hxrSlope > 0.1) prob += Math.min(0.4, hxrSlope * 1.5);
    if (sxrSlope > 0.2) prob += Math.min(0.2, sxrSlope * 0.4);
    prob = Math.min(0.97, Math.max(0.02, prob));

    result.push({
      time: i,
      solexs_flux: sxrVal,
      hel1os_flux: hxrVal,
      hardness_ratio: hr,
      forecast_prob: prob,
      nowcast_active: isFlare[i],
      label: labels[i],
      gti_valid: true,
    });
  }
  return result;
}
// ─────────────────────────────────────────────────────────────────────────────

function FlareDashboard() {
  const [data, setData] = useState([]);
  const [sessionInfo, setSessionInfo] = useState(null);
  const [backendOnline, setBackendOnline] = useState(null); // null = checking
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(120);
  const [playbackSpeed, setPlaybackSpeed] = useState(5);
  const [activeFlares, setActiveFlares] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const [audioMuted, setAudioMuted] = useState(true);
  const [flareClass, setFlareClass] = useState('M');

  const timerRef = useRef(null);
  const audioContextRef = useRef(null);

  // ── Try backend; fall back to offline simulation ──────────────────────────
  const loadData = async (cls = 'M') => {
    try {
      const health = await fetch('http://localhost:8000/api/health', { signal: AbortSignal.timeout(1500) });
      if (health.ok) {
        setBackendOnline(true);
        // Fetch real data
        const res = await fetch('http://localhost:8000/api/data');
        if (res.ok) {
          const json = await res.json();
          setData(json);
          setCurrentIndex(Math.min(120, json.length));
        }
        const sres = await fetch('http://localhost:8000/api/session-info');
        if (sres.ok) setSessionInfo(await sres.json());
        return;
      }
    } catch (_) {}
    // Backend offline — use offline simulation
    setBackendOnline(false);
    const offline = generateOfflineData(cls);
    setData(offline);
    setCurrentIndex(120);
    setSessionInfo({
      source: `Offline Simulation (${cls}-Class)`,
      filename: `simulated_${cls.toLowerCase()}_flare.fits`,
      flares_detected: 2,
      model_trained: false,
    });
  };

  useEffect(() => { loadData('M'); }, []);

  // ── Playback loop ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentIndex(prev => {
          if (prev + playbackSpeed >= data.length) { setIsPlaying(false); return data.length; }
          return prev + playbackSpeed;
        });
      }, 300);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isPlaying, data, playbackSpeed]);

  // ── Audio alert ───────────────────────────────────────────────────────────
  const playAlertSound = (freq = 600, dur = 0.3) => {
    if (audioMuted) return;
    try {
      if (!audioContextRef.current) audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioContextRef.current;
      if (ctx.state === 'suspended') ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + dur);
    } catch (_) {}
  };

  // ── Derived current state ─────────────────────────────────────────────────
  const chartWindowSize = 180;
  const visibleData = data.slice(Math.max(0, currentIndex - chartWindowSize), currentIndex);
  const cp = data[currentIndex - 1] || { solexs_flux: 100, hel1os_flux: 20, forecast_prob: 0.02, nowcast_active: false, label: 'Normal', time: 0, hardness_ratio: 0.2 };
  const nowcastActive = !!cp.nowcast_active;
  const forecastTriggered = cp.forecast_prob >= 0.5 && !nowcastActive;

  useEffect(() => {
    if (nowcastActive) playAlertSound(750, 0.4);
    else if (forecastTriggered) playAlertSound(520, 0.25);
  }, [nowcastActive, forecastTriggered, currentIndex]);

  // Build simple offline catalogue from data
  useEffect(() => {
    if (data.length === 0) return;
    const catalog = [];
    let inFlare = false, startIdx = null, peakIdx = null;
    const currentTime = cp.time || 0;
    for (let i = 0; i < data.length; i++) {
      const d = data[i];
      if (d.time > currentTime) break;
      if (!inFlare && d.nowcast_active) { inFlare = true; startIdx = i; peakIdx = i; }
      if (inFlare && d.nowcast_active && d.solexs_flux > data[peakIdx].solexs_flux) peakIdx = i;
      if (inFlare && !d.nowcast_active) {
        const peakFlux = data[peakIdx].solexs_flux;
        catalog.push({
          id: `FLARE_${Math.round(data[startIdx].time)}`,
          start_time: data[startIdx].time,
          sxr_peak_time: data[peakIdx].time,
          end_time: d.time,
          peak_sxr_flux: peakFlux,
          peak_hxr_flux: data[peakIdx].hel1os_flux,
          flare_class: peakFlux > 15000 ? 'X' : peakFlux > 3000 ? 'M' : peakFlux > 1000 ? 'C' : 'B',
          neupert_lag_sec: Math.round(data[peakIdx].time - data[startIdx].time),
          has_hxr: true,
        });
        inFlare = false; startIdx = null; peakIdx = null;
      }
    }
    setActiveFlares(catalog);
  }, [currentIndex, data]);

  // ── Command handlers ──────────────────────────────────────────────────────
  const handleSimulate = async (cls) => {
    setIsPlaying(false);
    setFlareClass(cls);
    if (backendOnline) {
      try {
        const res = await fetch(`http://localhost:8000/api/simulate-new?class_type=${cls}`, { method: 'POST' });
        if (res.ok) { await loadData(cls); setCurrentIndex(120); setIsPlaying(true); return; }
      } catch (_) {}
    }
    const offline = generateOfflineData(cls);
    setData(offline);
    setCurrentIndex(120);
    setSessionInfo({ source: `Offline Simulation (${cls}-Class)`, filename: `simulated_${cls.toLowerCase()}_flare.fits`, flares_detected: 2, model_trained: false });
    setIsPlaying(true);
  };

  const handleRetrain = async () => {
    if (!backendOnline) { alert('Backend is offline. Start the FastAPI server to use ML training.'); return; }
    setIsTraining(true);
    try {
      const res = await fetch('http://localhost:8000/api/retrain', { method: 'POST' });
      if (res.ok) { alert('Random Forest trained!'); await loadData(); }
    } catch (_) { alert('Backend offline.'); } finally { setIsTraining(false); }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    if (!backendOnline) { setUploadStatus('Backend is offline. Start the FastAPI server to upload FITS files.'); return; }
    setIsUploading(true); setUploadStatus('Uploading and parsing FITS binary tables...');
    const fd = new FormData(); fd.append('file', file);
    try {
      const res = await fetch('http://localhost:8000/api/upload-fits', { method: 'POST', body: fd });
      const result = await res.json();
      if (result.success) {
        setUploadStatus(`Processed ${result.data_points} steps. ${result.flares_detected} flares nowcasted.`);
        await loadData();
      } else { setUploadStatus(`Error: ${result.detail}`); }
    } catch (err) { setUploadStatus(`Failed: ${err.message}`); } finally { setIsUploading(false); }
  };

  // ── Status badge ──────────────────────────────────────────────────────────
  const statusBadge = (
    <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '4px', marginLeft: '10px', fontFamily: 'var(--font-display)',
      background: backendOnline ? 'rgba(16,185,129,0.12)' : 'rgba(255,107,0,0.12)',
      border: `1px solid ${backendOnline ? 'var(--success)' : 'var(--primary)'}`,
      color: backendOnline ? 'var(--success)' : 'var(--primary)'
    }}>
      {backendOnline === null ? 'CONNECTING...' : backendOnline ? 'BACKEND LIVE' : 'OFFLINE SIMULATION MODE'}
    </span>
  );

  const threatLabel = cp.solexs_flux > 15000 ? 'CRITICAL (X)' : cp.solexs_flux > 3000 ? 'HIGH (M)' : cp.solexs_flux > 1000 ? 'ELEVATED (C)' : 'STABLE';
  const threatColor = cp.solexs_flux > 3000 ? 'var(--danger)' : cp.solexs_flux > 1000 ? 'var(--primary)' : 'var(--success)';

  return (
    <div style={{ padding: '30px 40px', maxWidth: '1440px', margin: '0 auto' }}>

      {/* Header */}
      <div className="glass-panel" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h4 className="font-display" style={{ fontSize: '1.2rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Cpu size={18} style={{ color: 'var(--primary)' }} />
            ARKAVEDH MISSION CONTROL {statusBadge}
          </h4>
          {sessionInfo && (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '4px' }}>
              <strong>Dataset:</strong> {sessionInfo.filename} &nbsp;|&nbsp;
              <strong>Source:</strong> {sessionInfo.source} &nbsp;|&nbsp;
              <strong>Flares Detected:</strong> {sessionInfo.flares_detected}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <button onClick={() => setAudioMuted(!audioMuted)} className="btn-secondary" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem' }}>
            {audioMuted ? <VolumeX size={14} /> : <Volume2 size={14} style={{ color: 'var(--primary)' }} />}
            {audioMuted ? 'AUDIO MUTED' : 'AUDIO LIVE'}
          </button>
          <select value={playbackSpeed} onChange={e => setPlaybackSpeed(Number(e.target.value))}
            style={{ background: 'rgba(5,8,22,0.8)', color: 'var(--text)', border: '1px solid var(--card-border)', borderRadius: '4px', padding: '5px 10px', fontFamily: 'var(--font-sans)', cursor: 'pointer' }}>
            <option value={1}>1× Cadence</option>
            <option value={5}>5× Cadence</option>
            <option value={10}>10× Cadence</option>
            <option value={20}>20× Cadence</option>
          </select>
        </div>
      </div>

      {/* Alert strip */}
      <div style={{ marginBottom: '24px' }}>
        {nowcastActive ? (
          <div className="pulse-indicator" style={{ background: 'rgba(255,59,59,0.15)', border: '2px solid var(--danger)', borderRadius: '8px', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            <ShieldAlert size={28} style={{ color: 'var(--danger)' }} />
            <div>
              <h5 className="font-display" style={{ color: 'var(--danger)', fontSize: '1.1rem', fontWeight: 900 }}>
                ⚡ NOWCAST CRITICAL ALERT: {(cp.label || 'SOLAR FLARE').toUpperCase()} IN PROGRESS
              </h5>
              <p style={{ fontSize: '0.83rem', color: 'var(--text)', marginTop: '2px' }}>
                SoLEXS peaking at <strong>{Math.round(cp.solexs_flux)} CPS</strong>. HEL1OS hard X-ray spikes active. Ionospheric disruption alert active.
              </p>
            </div>
          </div>
        ) : forecastTriggered ? (
          <div style={{ background: 'rgba(255,107,0,0.12)', border: '2px solid var(--primary)', borderRadius: '8px', padding: '14px 24px', display: 'flex', alignItems: 'center', gap: '14px', animation: 'alert-glow-orange 1.5s infinite' }}>
            <AlertTriangle size={28} style={{ color: 'var(--primary)' }} />
            <div>
              <h5 className="font-display" style={{ color: 'var(--primary)', fontSize: '1.1rem', fontWeight: 900 }}>
                🔮 AI FORECAST: HIGH PROBABILITY ({Math.round(cp.forecast_prob * 100)}%) OF SOLAR ERUPTION
              </h5>
              <p style={{ fontSize: '0.83rem', color: 'var(--text)', marginTop: '2px' }}>
                Estimated lead time: <strong>8–12 min</strong>. Anomalous HXR electron acceleration detected. Hardness Ratio rising: {cp.hardness_ratio?.toFixed(3)}.
              </p>
            </div>
          </div>
        ) : (
          <div className="pulse-indicator-success" style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid var(--success)', borderRadius: '8px', padding: '10px 24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--success)' }} />
            <h5 className="font-display" style={{ color: 'var(--success)', fontSize: '0.85rem', letterSpacing: '1px' }}>
              SYSTEM READY — HEL1OS & SOLEXS SUN SENSOR MONITORING STABLE
            </h5>
          </div>
        )}
      </div>

      {/* Charts + controls */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: '24px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Dual light curves */}
          <div className="glass-panel">
            <h5 className="font-display" style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <span>X-RAY DUAL-CHANNEL TELEMETRY (ADITYA-L1)</span>
              <span style={{ color: 'var(--primary)', fontSize: '0.8rem' }}>🟠 SoLEXS SXR (Thermal) &nbsp; 🔵 HEL1OS HXR (Non-Thermal)</span>
            </h5>
            <div style={{ width: '100%', height: 280 }}>
              <ResponsiveContainer>
                <LineChart data={visibleData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="time" stroke="var(--text-muted)" tickFormatter={v => `${Math.round(v)}s`} style={{ fontSize: '0.72rem' }} />
                  <YAxis yAxisId="left" stroke="var(--primary)" style={{ fontSize: '0.72rem' }} />
                  <YAxis yAxisId="right" orientation="right" stroke="var(--accent)" style={{ fontSize: '0.72rem' }} />
                  <Tooltip contentStyle={{ background: 'rgba(5,8,22,0.95)', border: '1px solid rgba(255,255,255,0.08)' }} />
                  <Line yAxisId="left" type="monotone" dataKey="solexs_flux" stroke="var(--primary)" strokeWidth={2.5} dot={false} name="SXR (SoLEXS)" />
                  <Line yAxisId="right" type="monotone" dataKey="hel1os_flux" stroke="var(--accent)" strokeWidth={1.5} dot={false} name="HXR (HEL1OS)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Forecast probability */}
          <div className="glass-panel">
            <h5 className="font-display" style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginBottom: '12px', display: 'flex', justifyContent: 'space-between' }}>
              <span>AI ERUPTION PROBABILITY FORECAST</span>
              <span style={{ color: 'var(--secondary)', fontSize: '0.8rem' }}>Critical Threshold: 50%</span>
            </h5>
            <div style={{ width: '100%', height: 150 }}>
              <ResponsiveContainer>
                <AreaChart data={visibleData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gProb" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--secondary)" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="var(--secondary)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                  <XAxis dataKey="time" stroke="var(--text-muted)" tickFormatter={v => `${Math.round(v)}s`} style={{ fontSize: '0.72rem' }} />
                  <YAxis stroke="var(--secondary)" domain={[0, 1]} tickFormatter={v => `${Math.round(v * 100)}%`} style={{ fontSize: '0.72rem' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="forecast_prob" stroke="var(--secondary)" fill="url(#gProb)" strokeWidth={2} name="Eruption Probability" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right column: controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Playback */}
          <div className="glass-panel" style={{ textAlign: 'center' }}>
            <h5 className="font-display" style={{ fontSize: '0.9rem', color: '#fff', marginBottom: '14px' }}>PLAYBACK TELEMETRY</h5>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginBottom: '14px' }}>
              <button onClick={() => setIsPlaying(!isPlaying)} className="btn-primary" style={{ padding: '8px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isPlaying ? <Pause size={13} /> : <Play size={13} />}
                {isPlaying ? 'PAUSE' : 'START FEED'}
              </button>
              <button onClick={() => { setIsPlaying(false); setCurrentIndex(120); }} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <RotateCcw size={13} /> RESET
              </button>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <span>T = {Math.round(cp.time || 0)}s</span>
              <span>Total: {data.length}s</span>
            </div>
            <div style={{ width: '100%', height: 4, background: 'rgba(255,255,255,0.05)', borderRadius: 2, overflow: 'hidden' }}>
              <div style={{ width: `${data.length > 0 ? (currentIndex / data.length) * 100 : 0}%`, height: '100%', background: 'var(--primary)' }} />
            </div>
          </div>

          {/* Telemetry readouts */}
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h5 className="font-display" style={{ fontSize: '0.85rem', color: '#fff' }}>TELEMETRY READOUTS</h5>
            {[
              { label: 'SXR Flux (SoLEXS)', val: `${Math.round(cp.solexs_flux)} CPS`, color: 'var(--primary)' },
              { label: 'HXR Flux (HEL1OS)', val: `${Math.round(cp.hel1os_flux)} CPS`, color: 'var(--accent)' },
              { label: 'Hardness Ratio', val: (cp.hardness_ratio || 0).toFixed(4), color: 'var(--secondary)' },
              { label: 'Solar Threat', val: threatLabel, color: threatColor },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: i < 3 ? '1px solid rgba(255,255,255,0.05)' : 'none', paddingBottom: i < 3 ? '10px' : 0 }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{r.label}</span>
                <span className="font-display" style={{ color: r.color, fontWeight: 'bold', fontSize: '0.85rem' }}>{r.val}</span>
              </div>
            ))}
          </div>

          {/* ML Engine */}
          <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h5 className="font-display" style={{ fontSize: '0.85rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Cpu size={13} style={{ color: 'var(--primary)' }} /> AI PREDICTOR ENGINE
            </h5>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.4 }}>
              {sessionInfo?.model_trained ? <span style={{ color: 'var(--success)' }}>✓ Random Forest active.</span> : 'Using physics heuristics. Start backend to enable ML training.'}
            </p>
            <button onClick={handleRetrain} disabled={isTraining} className="btn-primary" style={{ width: '100%', padding: '9px 12px', fontSize: '0.8rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
              <RefreshCw size={13} className={isTraining ? 'spin-icon' : ''} />
              {isTraining ? 'TRAINING...' : 'RETRAIN ML ENGINE'}
            </button>
          </div>
        </div>
      </div>

      {/* Bottom: upload + catalogue */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '24px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Upload */}
          <div className="glass-panel">
            <h5 className="font-display" style={{ fontSize: '0.9rem', color: '#fff', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Upload size={13} style={{ color: 'var(--accent)' }} /> UPLOAD ADITYA-L1 FITS
            </h5>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.4 }}>
              Import Level-1 or Level-2 <code>.fits</code> files from the ISSDC PRADAN portal. Requires backend to be running.
            </p>
            <div style={{ border: '1px dashed rgba(255,255,255,0.12)', borderRadius: 8, padding: '16px', textAlign: 'center', position: 'relative', cursor: 'pointer' }}>
              <input type="file" accept=".fits,.fit" onChange={handleFileUpload} disabled={isUploading}
                style={{ position: 'absolute', inset: 0, opacity: 0, cursor: 'pointer' }} />
              <Database size={22} style={{ color: 'var(--accent)', marginBottom: 6 }} />
              <div style={{ fontSize: '0.82rem', color: 'var(--text)', fontWeight: 'bold' }}>{isUploading ? 'Processing...' : 'Select FITS File'}</div>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>BinTableHDU required</span>
            </div>
            {uploadStatus && <p style={{ marginTop: 10, fontSize: '0.72rem', color: 'var(--secondary)', lineHeight: 1.3 }}>{uploadStatus}</p>}
          </div>

          {/* Simulate */}
          <div className="glass-panel">
            <h5 className="font-display" style={{ fontSize: '0.9rem', color: '#fff', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Flame size={13} style={{ color: 'var(--primary)' }} /> SIMULATE ERUPTION
            </h5>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '14px', lineHeight: 1.4 }}>
              Generate Neupert-effect solar flare streams with precursor patterns. Works fully offline.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button onClick={() => handleSimulate('C')} className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: '0.78rem', borderLeft: '3px solid #10B981' }}>C-CLASS</button>
                <button onClick={() => handleSimulate('M')} className="btn-secondary" style={{ flex: 1, padding: '8px', fontSize: '0.78rem', borderLeft: '3px solid var(--primary)' }}>M-CLASS</button>
              </div>
              <button onClick={() => handleSimulate('X')} className="btn-secondary" style={{ padding: '8px', fontSize: '0.78rem', borderLeft: '3px solid var(--danger)', color: 'var(--danger)' }}>
                X-CLASS FLARE TRIGGER (HAZARDOUS)
              </button>
            </div>
          </div>
        </div>

        <FlareCatalogue activeFlares={activeFlares} />
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes alert-glow-orange { 0%,100% { box-shadow: 0 0 10px rgba(255,107,0,0.2); } 50% { box-shadow: 0 0 25px rgba(255,107,0,0.5); } }
        .spin-icon { animation: spin-kf 1.5s infinite linear; }
        @keyframes spin-kf { 100% { transform: rotate(360deg); } }
      ` }} />
    </div>
  );
}

export default FlareDashboard;
