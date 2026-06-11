import React, { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { X, Layers, Navigation } from 'lucide-react';
import axios from 'axios';
import 'leaflet/dist/leaflet.css';
import './WeatherMap.css';

// Fix for default marker icon in Leaflet + React
import L from 'leaflet';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// ✅ India bounding box & center
const INDIA_BOUNDS = [[6.4627, 68.1097], [35.5133, 97.3953]];
const INDIA_CENTER = [20.5937, 78.9629];

const WeatherMap = ({ isOpen, onClose, onLocationSelect }) => {
  const [mapType, setMapType] = useState('street'); 
  const [markerPos, setMarkerPos] = useState(null);
  const [isLocating, setIsLocating] = useState(false);

  if (!isOpen) return null;

  const MapEvents = () => {
    const map = useMap();
    
    useMapEvents({
      async click(e) {
        const { lat, lng } = e.latlng;
        setMarkerPos([lat, lng]);
        
        try {
          // Reverse Geocoding with a short timeout
          const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10`, { timeout: 3000 });
          const address = res.data.address;
          const cityName = address.city || address.town || address.village || address.suburb || address.state || "Selected Area";
          const countryName = address.country || "";
          
          onLocationSelect(lat, lng, cityName, countryName);
          onClose();
        } catch (err) {
          console.warn("Reverse geocoding failed, using coordinates", err);
          onLocationSelect(lat, lng, `Location (${lat.toFixed(2)}, ${lng.toFixed(2)})`, "");
          onClose();
        }
      },
    });
    return markerPos ? <Marker position={markerPos} /> : null;
  };

  const LocationButton = () => {
    const map = useMap();
    
    const handleLocate = () => {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude, longitude } = pos.coords;

        // ✅ Clamp to India bounds before flying
        const clampedLat = Math.min(Math.max(latitude, INDIA_BOUNDS[0][0]), INDIA_BOUNDS[1][0]);
        const clampedLng = Math.min(Math.max(longitude, INDIA_BOUNDS[0][1]), INDIA_BOUNDS[1][1]);

        map.flyTo([clampedLat, clampedLng], 12);
        setMarkerPos([clampedLat, clampedLng]);
        setIsLocating(false);
      }, () => {
        setIsLocating(false);
        alert("Could not find your location");
      });
    };

    return (
      <button 
        className={`locate-btn ${isLocating ? 'loading' : ''}`}
        onClick={handleLocate}
        title="Go to my location"
      >
        <Navigation size={20} />
      </button>
    );
  };

  const streetUrl = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
  // ESRI Satellite with Labels (Hybrid)
  const satelliteUrl = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
  const labelUrl = "https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png";

  return (
    <div className="map-modal-overlay fade-in">
      <div className="map-modal-container glassmorphism">
        <div className="map-header">
          <h3>🇮🇳 India Map</h3>
          <div className="map-controls">
            <button 
              className={`map-type-btn ${mapType === 'satellite' ? 'active' : ''}`}
              onClick={() => setMapType(prev => prev === 'street' ? 'satellite' : 'street')}
            >
              <Layers size={20} />
              <span>{mapType === 'satellite' ? 'Street View' : 'Satellite View'}</span>
            </button>
            <button className="close-map-btn" onClick={onClose}>
              <X size={24} />
            </button>
          </div>
        </div>
        
        <div className="map-body">
          <MapContainer 
            center={INDIA_CENTER}         // ✅ Centered on India
            zoom={5}                       // ✅ Zoom level to see full India
            minZoom={4}                    // ✅ Can't zoom out past India
            maxZoom={18}
            scrollWheelZoom={true} 
            maxBounds={INDIA_BOUNDS}       // ✅ Blocks panning outside India
            maxBoundsViscosity={1.0}       // ✅ Hard wall — no rubber banding
            className="leaflet-container-custom"
          >
            <TileLayer
              attribution='&copy; ESRI & contributors'
              url={mapType === 'street' ? streetUrl : satelliteUrl}
              bounds={INDIA_BOUNDS}        // ✅ Only loads tiles within India
            />
            {mapType === 'satellite' && (
              <TileLayer
                url={labelUrl}
                bounds={INDIA_BOUNDS}      // ✅ Label tiles also restricted
              />
            )}
            <MapEvents />
            <LocationButton />
          </MapContainer>
        </div>
        <div className="map-footer">
          <p>Click anywhere in India to select a city.</p>
        </div>
      </div>
    </div>
  );
};

export default WeatherMap;