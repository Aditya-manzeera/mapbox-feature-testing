import { useState } from 'react';
import MapView from './components/MapView';

function App() {
  const [opacity, setOpacity] = useState(0.8);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  // Track if custom marker placement mode is active
  const [isMarkerModeActive, setIsMarkerModeActive] = useState(false);

  // Load Mapbox Token from environment variables
  const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN;
  
  // Verify token is provided and not a placeholder
  const isTokenConfigured = mapboxToken && mapboxToken !== 'YOUR_MAPBOX_ACCESS_TOKEN';

  return (
    <main>
      {!isTokenConfigured ? (
        <div className="token-banner">
          <h3>Mapbox Token Required</h3>
          <p>
            Please set your Mapbox Access Token in the <code>.env</code> file:
          </p>
          <code>VITE_MAPBOX_TOKEN=your_actual_token_here</code>
          <p style={{ marginTop: '8px', fontSize: '0.8rem' }}>
            Then restart the development server.
          </p>
        </div>
      ) : (
        <>
          {/* Fullscreen Map Viewer */}
          <div className="map-viewport">
            <MapView 
              accessToken={mapboxToken} 
              opacity={opacity} 
              onMapLoad={() => setIsMapLoaded(true)}
              isMarkerModeActive={isMarkerModeActive}
              setIsMarkerModeActive={setIsMarkerModeActive}
            />
          </div>

          {/* Floating Glassmorphic Control Panel */}
          <div className="ui-overlay">
            <div className="control-panel">
              <h1>Drone Image Overlay</h1>
              <div className="subtitle">
                <span className="status-indicator"></span>
                POC Active &amp; Rendering
              </div>

              {/* Opacity Slider Control */}
              <div className="control-group">
                <div className="control-header">
                  <label htmlFor="opacity-slider" className="control-label">Overlay Opacity</label>
                  <span className="control-value">{Math.round(opacity * 100)}%</span>
                </div>
                <input
                  id="opacity-slider"
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={opacity}
                  onChange={(e) => setOpacity(parseFloat(e.target.value))}
                  className="slider-input"
                />
              </div>

              {/* GIS Info Panel */}
              <div className="info-section">
                <div className="info-item">
                  <span className="info-label">Layer Stack:</span>
                  <span className="info-data" style={{ color: '#60a5fa' }}>Marker &gt; Drone &gt; Base</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Base Style:</span>
                  <span className="info-data">Satellite-v9</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Overlay Src:</span>
                  <span className="info-data">/drone-image.jpg</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Map Engine:</span>
                  <span className="info-data">Mapbox GL JS v3</span>
                </div>
                <div className="info-item">
                  <span className="info-label">Map Status:</span>
                  <span className="info-data" style={{ color: isMapLoaded ? '#10b981' : '#f59e0b' }}>
                    {isMapLoaded ? 'LOADED' : 'INITIALIZING...'}
                  </span>
                </div>
              </div>
            </div>

            {/* Marker Button just below the control panel */}
            <button
              className={`marker-mode-btn ${isMarkerModeActive ? 'active' : ''}`}
              onClick={() => setIsMarkerModeActive(!isMarkerModeActive)}
              title="Click on the map after activating to add custom points (max 5)"
            >
              {isMarkerModeActive ? '🔴 Cancel Marker Placement' : '📍 Add Custom Marker (Max 5)'}
            </button>
          </div>
        </>
      )}
    </main>
  );
}

export default App;
