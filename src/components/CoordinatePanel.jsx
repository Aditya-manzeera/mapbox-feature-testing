import React from 'react';

// =========================================================================
// 🌐 COORDINATE PANEL (PURE UI COMPONENT)
// =========================================================================
// This component has absolutely NO Mapbox, marker, overlay, or GIS logic.
// It is a pure presentation component that receives the coordinates via props
// and displays them cleanly. By separating UI display from WebGL/GIS logic,
// we follow clean architecture and keep code readable.

function CoordinatePanel({ coordinates }) {
  if (!coordinates || coordinates.length < 4) return null;

  const [tl, tr, br, bl] = coordinates;

  // Helper to format values to a standard 6 decimal places for GIS precision
  const formatCoord = (val) => {
    return val !== undefined && val !== null ? val.toFixed(6) : '0.000000';
  };

  return (
    <div style={styles.panel}>
      <h3 style={styles.title}>Georeferencing Panel</h3>
      <div style={styles.subtitle}>
        <span style={styles.statusDot}></span>
        Live Coordinates (Lng / Lat)
      </div>

      <div style={styles.grid}>
        <div style={styles.card}>
          <div style={styles.cardHeader}>Top Left (TL)</div>
          <div style={styles.coordRow}>
            <span>Lng: <code style={styles.code}>{formatCoord(tl[0])}</code></span>
            <span>Lat: <code style={styles.code}>{formatCoord(tl[1])}</code></span>
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>Top Right (TR)</div>
          <div style={styles.coordRow}>
            <span>Lng: <code style={styles.code}>{formatCoord(tr[0])}</code></span>
            <span>Lat: <code style={styles.code}>{formatCoord(tr[1])}</code></span>
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>Bottom Right (BR)</div>
          <div style={styles.coordRow}>
            <span>Lng: <code style={styles.code}>{formatCoord(br[0])}</code></span>
            <span>Lat: <code style={styles.code}>{formatCoord(br[1])}</code></span>
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.cardHeader}>Bottom Left (BL)</div>
          <div style={styles.coordRow}>
            <span>Lng: <code style={styles.code}>{formatCoord(bl[0])}</code></span>
            <span>Lat: <code style={styles.code}>{formatCoord(bl[1])}</code></span>
          </div>
        </div>
      </div>

      <div style={styles.hint}>
        💡 Drag any corner marker to manually stretch and georeference the drone image.
      </div>
    </div>
  );
}

// Styling definitions designed for a floating, minimal, and highly readable GIS card
const styles = {
  panel: {
    position: 'absolute',
    top: '24px',
    right: '24px',
    width: '320px',
    backgroundColor: '#ffffff',
    color: '#1e293b',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    zIndex: 1000,
    fontFamily: "'Inter', sans-serif",
    border: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    pointerEvents: 'auto', // Allow interactions within this panel
  },
  title: {
    fontSize: '1rem',
    fontWeight: '700',
    margin: 0,
    color: '#0f172a',
    letterSpacing: '-0.025em',
  },
  subtitle: {
    fontSize: '0.75rem',
    color: '#64748b',
    fontWeight: '500',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '4px',
  },
  statusDot: {
    width: '6px',
    height: '6px',
    backgroundColor: '#3b82f6',
    borderRadius: '50%',
    display: 'inline-block',
    boxShadow: '0 0 6px #3b82f6',
  },
  grid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
  },
  card: {
    backgroundColor: '#f8fafc',
    border: '1px solid #edf2f7',
    borderRadius: '8px',
    padding: '8px 12px',
  },
  cardHeader: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#475569',
    marginBottom: '4px',
  },
  coordRow: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '0.8rem',
    fontFamily: 'monospace',
    color: '#334155',
  },
  code: {
    backgroundColor: '#e2e8f0',
    padding: '2px 4px',
    borderRadius: '4px',
    fontWeight: '600',
    color: '#0f172a',
  },
  hint: {
    fontSize: '0.7rem',
    color: '#64748b',
    lineHeight: '1.4',
    borderTop: '1px solid #f1f5f9',
    paddingTop: '8px',
    marginTop: '4px',
  },
};

export default CoordinatePanel;
