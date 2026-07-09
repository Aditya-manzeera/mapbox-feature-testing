import { useState, useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import CoordinatePanel from './CoordinatePanel';

// =========================================================================
// STEP 1:
// Create initial corner coordinates for the image overlay.
// Replace the values below with the actual GPS coordinates of your drone imagery.
// The array MUST contain exactly four [Longitude, Latitude] pairs in this exact order:
// 1. Top-Left corner coordinate: [LNG_TOP_LEFT, LAT_TOP_LEFT]
// 2. Top-Right corner coordinate: [LNG_TOP_RIGHT, LAT_TOP_RIGHT]
// 3. Bottom-Right corner coordinate: [LNG_BOTTOM_RIGHT, LAT_BOTTOM_RIGHT]
// 4. Bottom-Left corner coordinate: [LNG_BOTTOM_LEFT, LAT_BOTTOM_LEFT]
//
// WHY 4 COORDINATES ARE REQUIRED:
// A 2D drone image has 4 corners. To project it onto a 3D curved Earth surface,
// Mapbox requires these 4 anchor points to map image coordinates to geographic coordinates.
//
// WHY MAPBOX IMAGE OVERLAYS USE CORNER COORDINATES:
// Mapbox GL JS uses these 4 points to construct a texture mapping grid. Under the hood,
// WebGL warps, rotates, scales, and renders the image texture dynamically so that
// the image corners align exactly with these physical geographic locations.
//
// HOW THESE COORDINATES AFFECT IMAGE PLACEMENT:
// Moving any single corner stretches the image between that corner and the other 3 anchors.
// Swapping or misordering the coordinates will result in a mirrored or highly distorted overlay.
//
// Placeholder default: Coordinates situated around the Golden Gate Bridge area, SF.
const initialCoordinates = [
  [-122.4830, 37.8310], // Top Left [LNG_TOP_LEFT, LAT_TOP_LEFT]
  [-122.4630, 37.8310], // Top Right [LNG_TOP_RIGHT, LAT_TOP_RIGHT]
  [-122.4630, 37.8180], // Bottom Right [LNG_BOTTOM_RIGHT, LAT_BOTTOM_RIGHT]
  [-122.4830, 37.8180], // Bottom Left [LNG_BOTTOM_LEFT, LAT_BOTTOM_LEFT]
];
// =========================================================================

// Ray-casting algorithm to check if a clicked coordinate point lies within the overlay image boundary polygon
function isPointInPolygon(point, polygon) {
  const x = point[0], y = point[1];
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0], yi = polygon[i][1];
    const xj = polygon[j][0], yj = polygon[j][1];
    const intersect = ((yi > y) !== (yj > y))
      && (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function MapView({ accessToken, opacity, onMapLoad, isMarkerModeActive, setIsMarkerModeActive }) {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef([]); // Reference to clean up corner markers on unmount

  // Track custom user markers
  const [customMarkers, setCustomMarkers] = useState([]);
  const customMarkersRef = useRef([]);
  const userMarkersRef = useRef([]); // Reference to clean up custom user markers on unmount/clear

  // Sync marker mode state to a ref to avoid stale closures in Mapbox callbacks
  const isMarkerModeActiveRef = useRef(isMarkerModeActive);
  useEffect(() => {
    isMarkerModeActiveRef.current = isMarkerModeActive;
  }, [isMarkerModeActive]);

  // Initialize React state to track coordinates of the four corners in real-time.
  // This state is shared with the CoordinatePanel for instant numerical display.
  const [coordinates, setCoordinates] = useState(initialCoordinates);
  const coordinatesRef = useRef(initialCoordinates);
  useEffect(() => {
    coordinatesRef.current = coordinates;
  }, [coordinates]);

  // Drag state refs for moving the entire drone image overlay
  const isDraggingImageRef = useRef(false);
  const dragStartMouseCoordsRef = useRef([0, 0]);
  const dragStartImageCoordsRef = useRef([]);

  // Clear custom user markers handler
  const handleClearMarkers = () => {
    if (userMarkersRef.current) {
      userMarkersRef.current.forEach(m => m.remove());
      userMarkersRef.current = [];
    }
    customMarkersRef.current = [];
    setCustomMarkers([]);
  };

  // Initialize Mapbox GL instance
  useEffect(() => {
    if (!mapContainerRef.current) return;

    mapboxgl.accessToken = accessToken;

    // Default map center calculation (middle of the drone coordinates bounding box)
    const centerLng = (initialCoordinates[0][0] + initialCoordinates[1][0]) / 2;
    const centerLat = (initialCoordinates[0][1] + initialCoordinates[2][1]) / 2;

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
        url: '/drone-image.png', // Static image loaded from the public directory
        coordinates: initialCoordinates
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

      // =========================================================================
      // STEP 2:
      // Create draggable markers that represent image corners.
      // =========================================================================
      // Draggable HTML markers represent each corner control point.
      // Manual georeferencing works by dragging these markers to align the drone image corners
      // with visible reference landmarks on the satellite base map.
      // Mapbox provides the updated coordinates in real-time as the marker is dragged.
      const cornerDetails = [
        { name: 'TL', label: 'Top Left', color: '#3b82f6' },
        { name: 'TR', label: 'Top Right', color: '#3b82f6' },
        { name: 'BR', label: 'Bottom Right', color: '#3b82f6' },
        { name: 'BL', label: 'Bottom Left', color: '#3b82f6' }
      ];

      const markers = cornerDetails.map((detail, index) => {
        // Create custom round DOM elements for corner markers
        const el = document.createElement('div');
        el.className = 'corner-marker';
        el.style.width = '28px';
        el.style.height = '28px';
        el.style.borderRadius = '50%';
        el.style.backgroundColor = detail.color;
        el.style.border = '2.5px solid #ffffff';
        el.style.boxShadow = '0 3px 8px rgba(0, 0, 0, 0.4)';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.color = '#ffffff';
        el.style.fontWeight = 'bold';
        el.style.fontSize = '11px';
        el.style.cursor = 'grab';
        el.innerText = detail.name;

        const popup = new mapboxgl.Popup({ offset: 12 }).setHTML(`
          <div style="font-weight: 700; font-size: 0.85rem; color: #1e293b;">${detail.label} Corner</div>
          <div style="font-size: 0.75rem; color: #64748b;">Drag to align image corner.</div>
        `);

        const marker = new mapboxgl.Marker({
          element: el,
          draggable: true
        })
          .setLngLat(initialCoordinates[index])
          .setPopup(popup)
          .addTo(map);

        return marker;
      });

      // Save references for cleanup
      markersRef.current = markers;

      // Update callback triggered continuously during dragging
      const handleMarkerDrag = () => {
        // Retrieve current coordinates from all 4 markers
        const currentCoords = markers.map(m => m.getLngLat().toArray());

        // STEP 4:
        // Rebuild image overlay using latest coordinates.
        // We modify the existing image source coordinates on the fly. WebGL warps the image texture
        // in real-time to fit the updated quad boundaries, producing instant visual updates.
        const source = map.getSource('drone-image-source');
        if (source) {
          source.setCoordinates(currentCoords);
        }

        // STEP 3:
        // When marker moves, update React state.
        // Setting state triggers a re-render of MapView to feed the new coordinates to CoordinatePanel.
        setCoordinates(currentCoords);
      };

      // Bind the drag listener to all corner markers.
      // Using 'drag' (instead of 'dragend') ensures the image warps and visual placement updates in real time.
      markers.forEach(marker => {
        marker.on('drag', handleMarkerDrag);
      });

      // 3. Add Custom Marker on top of the Drone Image Overlay (Center Survey Pin)
      const markerLngLat = [centerLng, centerLat];
      const elCenter = document.createElement('div');
      elCenter.className = 'custom-marker';
      elCenter.innerHTML = '<div class="drone-pin"></div>';

      const popupCenter = new mapboxgl.Popup({ offset: 25 }).setHTML(`
        <div class="popup-title">Survey Station Alpha</div>
        <div class="popup-desc">GPS Control Point (Center of Drone Overlay)</div>
      `);

      new mapboxgl.Marker({ element: elCenter })
        .setLngLat(markerLngLat)
        .setPopup(popupCenter)
        .addTo(map);

      // =========================================================================
      // INTERACTIVE USER MARKERS & IMAGE OVERLAY DRAG LISTENERS
      // =========================================================================

      // Click on map to drop user marker pins when marker mode is active
      const handleMapClick = (e) => {
        if (!isMarkerModeActiveRef.current) return;
        if (customMarkersRef.current.length >= 5) return;

        const newCoord = [e.lngLat.lng, e.lngLat.lat];
        const nextIndex = customMarkersRef.current.length + 1;

        // Create HTML element for the marker pin
        const el = document.createElement('div');
        el.className = 'custom-user-marker';
        el.style.backgroundColor = '#ef4444'; // Red
        el.style.color = '#ffffff';
        el.style.width = '22px';
        el.style.height = '22px';
        el.style.borderRadius = '50%';
        el.style.border = '2px solid #ffffff';
        el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.4)';
        el.style.display = 'flex';
        el.style.alignItems = 'center';
        el.style.justifyContent = 'center';
        el.style.fontWeight = 'bold';
        el.style.fontSize = '11px';
        el.innerText = `${nextIndex}`;

        const newMarkerObj = new mapboxgl.Marker({ element: el })
          .setLngLat(newCoord)
          .addTo(map);

        userMarkersRef.current.push(newMarkerObj);

        const updated = [...customMarkersRef.current, newCoord];
        customMarkersRef.current = updated;
        setCustomMarkers(updated);

        // Turn off mode if we hit max count
        if (updated.length === 5) {
          setIsMarkerModeActive(false);
        }
      };

      // Mousedown on map to start dragging entire image overlay
      const handleMouseDown = (e) => {
        if (isMarkerModeActiveRef.current) return;

        // Skip if user is dragging one of the corner markers
        const target = e.originalEvent.target;
        if (target.classList.contains('corner-marker') || target.closest('.corner-marker')) {
          return;
        }

        const clickCoords = [e.lngLat.lng, e.lngLat.lat];
        // If clicking inside the image bounds, start the drag operation
        if (isPointInPolygon(clickCoords, coordinatesRef.current)) {
          isDraggingImageRef.current = true;
          dragStartMouseCoordsRef.current = clickCoords;
          dragStartImageCoordsRef.current = coordinatesRef.current.map(c => [...c]);
          map.dragPan.disable();
        }
      };

      // Mousemove on map to handle overlay drag position shifts and cursor shapes
      const handleMouseMove = (e) => {
        const currentMouseCoords = [e.lngLat.lng, e.lngLat.lat];

        // 1. Crosshair cursor for active marker dropping
        if (isMarkerModeActiveRef.current) {
          map.getCanvas().style.cursor = 'crosshair';
          return;
        }

        // 2. Perform whole image dragging calculations
        if (isDraggingImageRef.current) {
          map.getCanvas().style.cursor = 'grabbing';

          const deltaLng = currentMouseCoords[0] - dragStartMouseCoordsRef.current[0];
          const deltaLat = currentMouseCoords[1] - dragStartMouseCoordsRef.current[1];

          const newCoords = dragStartImageCoordsRef.current.map(coord => [
            coord[0] + deltaLng,
            coord[1] + deltaLat
          ]);

          const source = map.getSource('drone-image-source');
          if (source) {
            source.setCoordinates(newCoords);
          }

          // Move the control handles in sync
          if (markersRef.current) {
            markersRef.current.forEach((marker, index) => {
              marker.setLngLat(newCoords[index]);
            });
          }

          setCoordinates(newCoords);
          return;
        }

        // 3. Grab cursor hover style when on image overlay
        if (isPointInPolygon(currentMouseCoords, coordinatesRef.current)) {
          map.getCanvas().style.cursor = 'grab';
        } else {
          map.getCanvas().style.cursor = '';
        }
      };

      // Mouseup to end overlay drag movement
      const handleMouseUp = () => {
        if (isDraggingImageRef.current) {
          isDraggingImageRef.current = false;
          map.dragPan.enable();
        }
      };

      map.on('click', handleMapClick);
      map.on('mousedown', handleMouseDown);
      map.on('mousemove', handleMouseMove);
      map.on('mouseup', handleMouseUp);

      // Trigger load callback to update UI panel state
      if (onMapLoad) {
        onMapLoad();
      }
    });

    // Cleanup hook to tear down the map object and markers to prevent memory leaks
    return () => {
      if (markersRef.current) {
        markersRef.current.forEach(m => m.remove());
        markersRef.current = [];
      }
      if (userMarkersRef.current) {
        userMarkersRef.current.forEach(m => m.remove());
        userMarkersRef.current = [];
      }
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // STEP 5:
  // Coordinate panel automatically re-renders.
  // Rendering the panel inside MapView links it directly to coordinates state.
  return (
    <>
      <div className="map-container" ref={mapContainerRef} />
      <CoordinatePanel
        coordinates={coordinates}
        customMarkers={customMarkers}
        onClearMarkers={handleClearMarkers}
      />
    </>
  );
}

export default MapView;

