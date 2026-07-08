import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';

// =========================================================================
// 📍 EDITABLE DRONE IMAGE COORDINATES SECTION
// =========================================================================
// Replace the values below with the actual GPS coordinates of your drone imagery.
// The array MUST contain exactly four [Longitude, Latitude] pairs in this exact order:
// 1. Top-Left corner coordinate
// 2. Top-Right corner coordinate
// 3. Bottom-Right corner coordinate
// 4. Bottom-Left corner coordinate
//
// Placeholder default: Coordinates situated around the Golden Gate Bridge area, SF.
const droneCoordinates = [
  [-122.4830, 37.8310], // [LNG_TOP_LEFT, LAT_TOP_LEFT]
  [-122.4630, 37.8310], // [LNG_TOP_RIGHT, LAT_TOP_RIGHT]
  [-122.4630, 37.8180], // [LNG_BOTTOM_RIGHT, LAT_BOTTOM_RIGHT]
  [-122.4830, 37.8180],  // [LNG_BOTTOM_LEFT, LAT_BOTTOM_LEFT]
];
// =========================================================================

function MapView({ accessToken, opacity, onMapLoad }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);

  // Initialize Mapbox GL instance
  useEffect(() => {
    if (!mapContainerRef.current) return;

    mapboxgl.accessToken = accessToken;

    // Default map center calculation (middle of the drone coordinates bounding box)
    const centerLng = (droneCoordinates[0][0] + droneCoordinates[1][0]) / 2;
    const centerLat = (droneCoordinates[0][1] + droneCoordinates[2][1]) / 2;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/satellite-v9', // Satellite imagery base layer
      center: [centerLng, centerLat],
      zoom: 14.8,
      attributionControl: true
    });

    mapRef.current = map;

    // Map onload event sequence
    map.on('load', () => {
      // 1. Register the Drone Image Source
      // We use Mapbox's native image source type. Under the hood, this loads the JPEG
      // and projects it dynamically onto the canvas matching the four GPS corners.
      map.addSource('drone-image-source', {
        type: 'image',
        url: '/drone-image.jpg', // Static image loaded from the public directory
        coordinates: droneCoordinates
      });

      // 2. Add the Raster Layer to display the image source
      // This is added to the canvas layer stack. Since it's a Canvas Raster layer,
      // it renders below standard Mapbox GL HTML Markers, resolving our stacking requirement.
      map.addLayer({
        id: 'drone-image-layer',
        type: 'raster',
        source: 'drone-image-source',
        paint: {
          'raster-opacity': opacity,
          'raster-fade-duration': 0 // Smooth transition on load/refresh
        }
      });

      // 3. Add Custom Marker on top of the Drone Image Overlay
      // We place the marker at the center coordinate of our overlay boundary.
      const markerLngLat = [centerLng, centerLat];
      
      // Create a premium custom HTML element for the marker pin
      const el = document.createElement('div');
      el.className = 'custom-marker';
      el.innerHTML = '<div class="drone-pin"></div>';

      // Create interactive popup description
      const popup = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div class="popup-title">Survey Station Alpha</div>
        <div class="popup-desc">GPS Control Point (Center of Drone Overlay)</div>
      `);

      // Add the marker to the map
      new mapboxgl.Marker({ element: el })
        .setLngLat(markerLngLat)
        .setPopup(popup)
        .addTo(map);

      // Trigger load callback to update UI panel state
      if (onMapLoad) {
        onMapLoad();
      }
    });

    // Cleanup hook to tear down the map object and prevent memory leaks
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [accessToken]);

  // Synchronize changes to opacity prop React state with Mapbox Layer Paint properties
  useEffect(() => {
    const map = mapRef.current;
    if (map && map.isStyleLoaded()) {
      if (map.getLayer('drone-image-layer')) {
        map.setPaintProperty('drone-image-layer', 'raster-opacity', opacity);
      }
    }
  }, [opacity]);

  return <div className="map-container" ref={mapContainerRef} />;
}

export default MapView;
