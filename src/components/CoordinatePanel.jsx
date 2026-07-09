import React from 'react';

// =========================================================================
// 🌐 COORDINATE PANEL (PURE UI COMPONENT)
// =========================================================================
// This component has absolutely NO Mapbox, marker, overlay, or GIS logic.
// It is a pure presentation component that receives the coordinates via props
// and displays them cleanly. By separating UI display from WebGL/GIS logic,
// we follow clean architecture and keep code readable.

function CoordinatePanel({ coordinates, customMarkers = [], onClearMarkers }) {
  if (!coordinates || coordinates.length < 4) return null;

  const [tl, tr, br, bl] = coordinates;

  // Helper to format values to a standard 6 decimal places for GIS precision
  const formatCoord = (val) => {
    return val !== undefined && val !== null ? val.toFixed(6) : '0.000000';
  };

  return (
    <div style={styles.panel}>
      <h3 style={styles.title}>Georeferencing</h3>
      
      <div style={styles.subtitle}>
        <span style={styles.statusDot}></span>
        Overlay Corners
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

      {/* Render Custom User Markers Section if any exist */}
      {customMarkers && customMarkers.length > 0 && (
        <>
          <div style={styles.divider}></div>
          <div style={styles.subtitle}>
            <span style={styles.markerStatusDot}></span>
            Custom Markers ({customMarkers.length}/5)
          </div>
          <div style={styles.grid}>
            {customMarkers.map((marker, index) => (
              <div key={index} style={styles.markerCard}>
                <div style={styles.markerCardHeader}>Marker {index + 1}</div>
                <div style={styles.coordRow}>
                  <span>Lng: <code style={styles.code}>{formatCoord(marker[0])}</code></span>
                  <span>Lat: <code style={styles.code}>{formatCoord(marker[1])}</code></span>
                </div>
              </div>
            ))}
          </div>
          <button 
            onClick={onClearMarkers} 
            style={styles.clearBtn}
            onMouseOver={(e) => e.target.style.backgroundColor = '#dc2626'}
            onMouseOut={(e) => e.target.style.backgroundColor = '#ef4444'}
          >
            Clear Markers
          </button>
        </>
      )}

      <div style={styles.hint}>
        💡 Drag corners to warp, or click & drag the image itself to move it.
      </div>
    </div>
  );
}

// Styling definitions designed for a floating, minimal, and highly readable GIS card
const styles = {
  panel: {
    position: 'absolute',
    top: '20px',
    right: '20px',
    width: '192px', /* Reduced from 320px by 40% */
    backgroundColor: '#ffffff',
    color: '#1e293b',
    borderRadius: '12px',
    padding: '12px', /* Reduced from 20px by 40% */
    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
    zIndex: 1000,
    fontFamily: "'Inter', sans-serif",
    border: '1px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    pointerEvents: 'auto', // Allow interactions within this panel
  },
  title: {
    fontSize: '0.85rem', /* Reduced from 1rem */
    fontWeight: '700',
    margin: 0,
    color: '#0f172a',
    letterSpacing: '-0.025em',
  },
  subtitle: {
    fontSize: '0.65rem', /* Reduced from 0.75rem */
    color: '#64748b',
    fontWeight: '600',
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '2px',
  },
  statusDot: {
    width: '5px',
    height: '5px',
    backgroundColor: '#3b82f6',
    borderRadius: '50%',
    display: 'inline-block',
    boxShadow: '0 0 6px #3b82f6',
  },
  markerStatusDot: {
    width: '5px',
    height: '5px',
    backgroundColor: '#ef4444',
    borderRadius: '50%',
    display: 'inline-block',
    boxShadow: '0 0 6px #ef4444',
  },
  grid: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
  },
  card: {
    backgroundColor: '#f8fafc',
    border: '1px solid #edf2f7',
    borderRadius: '8px',
    padding: '6px 10px',
  },
  markerCard: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fee2e2',
    borderRadius: '8px',
    padding: '6px 10px',
  },
  cardHeader: {
    fontSize: '0.68rem',
    fontWeight: '600',
    color: '#475569',
    marginBottom: '4px',
  },
  markerCardHeader: {
    fontSize: '0.68rem',
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: '4px',
  },
  coordRow: {
    display: 'flex',
    flexDirection: 'column', /* Stacked Lng and Lat vertically to fit 192px width */
    gap: '2px',
    fontSize: '0.72rem',
    fontFamily: 'monospace',
    color: '#334155',
  },
  code: {
    backgroundColor: '#e2e8f0',
    padding: '1px 3px',
    borderRadius: '3px',
    fontWeight: '600',
    color: '#0f172a',
  },
  divider: {
    height: '1px',
    backgroundColor: '#f1f5f9',
    margin: '4px 0',
  },
  clearBtn: {
    backgroundColor: '#ef4444',
    color: '#ffffff',
    border: 'none',
    borderRadius: '6px',
    padding: '6px 10px',
    fontSize: '0.7rem',
    fontWeight: '600',
    cursor: 'pointer',
    width: '100%',
    textAlign: 'center',
    transition: 'background-color 0.2s',
  },
  hint: {
    fontSize: '0.62rem',
    color: '#64748b',
    lineHeight: '1.4',
    borderTop: '1px solid #f1f5f9',
    paddingTop: '6px',
    marginTop: '2px',
  },
};

export default CoordinatePanel;
