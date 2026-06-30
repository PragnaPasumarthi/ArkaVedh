import React from 'react';
import { Download, FileText, BarChart } from 'lucide-react';

function FlareCatalogue({ activeFlares = [] }) {
  
  const getBadgeStyle = (cls) => {
    if (cls.startsWith('X')) {
      return { backgroundColor: 'rgba(255, 59, 59, 0.15)', color: 'var(--danger)', border: '1px solid var(--danger)' };
    } else if (cls.startsWith('M')) {
      return { backgroundColor: 'rgba(255, 107, 0, 0.15)', color: 'var(--primary)', border: '1px solid var(--primary)' };
    } else if (cls.startsWith('C')) {
      return { backgroundColor: 'rgba(255, 217, 61, 0.15)', color: 'var(--secondary)', border: '1px solid var(--secondary)' };
    } else {
      return { backgroundColor: 'rgba(16, 185, 129, 0.15)', color: 'var(--success)', border: '1px solid var(--success)' };
    }
  };

  return (
    <div className="glass-panel" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <div 
        style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          marginBottom: '20px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          paddingBottom: '12px'
        }}
      >
        <h5 className="font-display" style={{ fontSize: '1rem', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart size={16} style={{ color: 'var(--primary)' }} />
          NOWCASTED SOLAR FLARE CATALOGUE
        </h5>
        
        {/* Export Buttons */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <a 
            href="http://localhost:8000/api/catalogue/export?format=csv"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary" 
            style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <Download size={12} />
            EXPORT CSV
          </a>
          <a 
            href="http://localhost:8000/api/catalogue/export?format=json"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-secondary" 
            style={{ padding: '6px 12px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px' }}
          >
            <FileText size={12} />
            JSON
          </a>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', maxHeight: '380px' }}>
        {activeFlares.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0', fontSize: '0.9rem' }}>
            No solar flares currently registered. Wait for events or trigger a simulation.
          </div>
        ) : (
          <table 
            style={{ 
              width: '100%', 
              borderCollapse: 'collapse', 
              fontSize: '0.85rem', 
              textAlign: 'left' 
            }}
          >
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '10px 8px' }}>ID</th>
                <th style={{ padding: '10px 8px' }}>CLASS</th>
                <th style={{ padding: '10px 8px' }}>START (s)</th>
                <th style={{ padding: '10px 8px' }}>PEAK SXR (s)</th>
                <th style={{ padding: '10px 8px' }}>PEAK SXR (CPS)</th>
                <th style={{ padding: '10px 8px' }}>PEAK HXR (CPS)</th>
                <th style={{ padding: '10px 8px' }}>NEUPERT LAG (s)</th>
              </tr>
            </thead>
            <tbody>
              {activeFlares.map((flare) => (
                <tr 
                  key={flare.id} 
                  style={{ 
                    borderBottom: '1px solid rgba(255,255,255,0.05)',
                    transition: 'background-color 0.2s'
                  }}
                  className="table-row-hover"
                >
                  <td style={{ padding: '12px 8px', fontFamily: 'var(--font-display)', color: 'var(--accent)' }}>
                    {flare.id.split('_')[1]}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <span 
                      style={{ 
                        padding: '2px 8px', 
                        borderRadius: '4px', 
                        fontSize: '0.75rem',
                        fontWeight: 'bold',
                        ...getBadgeStyle(flare.flare_class) 
                      }}
                    >
                      {flare.flare_class}
                    </span>
                  </td>
                  <td style={{ padding: '12px 8px' }}>{Math.round(flare.start_time)}</td>
                  <td style={{ padding: '12px 8px' }}>{flare.sxr_peak_time ? Math.round(flare.sxr_peak_time) : 'N/A'}</td>
                  <td style={{ padding: '12px 8px', fontWeight: 'bold' }}>{Math.round(flare.peak_sxr_flux)}</td>
                  <td style={{ padding: '12px 8px' }}>{flare.peak_hxr_flux ? Math.round(flare.peak_hxr_flux) : 'N/A'}</td>
                  <td style={{ padding: '12px 8px', color: 'var(--secondary)' }}>
                    {flare.neupert_lag_sec !== null ? `${Math.round(flare.neupert_lag_sec)}s` : 'N/A'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        .table-row-hover:hover {
          background-color: rgba(255, 255, 255, 0.02);
        }
      `}} />
    </div>
  );
}

export default FlareCatalogue;
