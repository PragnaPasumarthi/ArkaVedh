import React from 'react';

function Footer() {
  return (
    <footer
      style={{
        padding: '40px 20px',
        textAlign: 'center',
        borderTop: '1px solid rgba(255, 255, 255, 0.05)',
        backgroundColor: 'rgba(2, 4, 10, 0.6)',
        position: 'relative',
        zIndex: 10,
        marginTop: '60px'
      }}
    >
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h4
          className="font-display"
          style={{
            fontSize: '1.2rem',
            fontWeight: '900',
            letterSpacing: '2px',
            background: 'linear-gradient(90deg, var(--primary), var(--secondary))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '8px'
          }}
        >
          ARKAVEDH
        </h4>
        <p
          style={{
            fontSize: '0.85rem',
            color: 'var(--text-muted)',
            marginBottom: '4px',
            letterSpacing: '1px'
          }}
        >
          Built for the <strong>Bharatiya Antariksh Hackathon</strong>
        </p>
        <p
          style={{
            fontSize: '0.75rem',
            color: 'rgba(255, 255, 255, 0.35)',
            fontWeight: '300'
          }}
        >
          Powered by Artificial Intelligence, Space Weather Analytics, and Aditya-L1 Science Data
        </p>
      </div>
    </footer>
  );
}

export default Footer;
