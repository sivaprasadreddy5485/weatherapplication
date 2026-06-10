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
        map.flyTo([latitude, longitude], 12);
        setMarkerPos([latitude, longitude]);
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
          <h3>Explore World Map</h3>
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
            center={[20, 0]} 
            zoom={2} 
            scrollWheelZoom={true} 
            className="leaflet-container-custom"
          >
            <TileLayer
              attribution='&copy; ESRI & contributors'
              url={mapType === 'street' ? streetUrl : satelliteUrl}
            />
            {mapType === 'satellite' && (
              <TileLayer url={labelUrl} />
            )}
            <MapEvents />
            <LocationButton />
          </MapContainer>
        </div>
        <div className="map-footer">
          <p>Click anywhere to select a city. Labels are visible in satellite view.</p>
        </div>
      </div>
    </div>
  );
};

export default WeatherMap;
