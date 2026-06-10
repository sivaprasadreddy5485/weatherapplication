import React, { useState, useEffect } from 'react';
import { Search, MapPin, Globe } from 'lucide-react';
import axios from 'axios';
import './SearchBar.css';

const SearchBar = ({ city, setCity, handleSearch, handleGeolocation, onLocationSelect, loading, t, lang, toggleLanguage, onOpenMap }) => {
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const fetchSuggestions = async () => {
      if (city.length < 3) {
        setSuggestions([]);
        return;
      }

      try {
        const res = await axios.get(`https://geocoding-api.open-meteo.com/v1/search?name=${city}&count=5&language=en&format=json`);
        if (res.data.results) {
          setSuggestions(res.data.results);
        } else {
          setSuggestions([]);
        }
      } catch (err) {
        console.error("Error fetching suggestions:", err);
      }
    };

    const timeoutId = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(timeoutId);
  }, [city]);

  const handleSelect = (loc) => {
    setCity(`${loc.name}, ${loc.country}`);
    setSuggestions([]);
    setShowSuggestions(false);
    onLocationSelect(loc.latitude, loc.longitude, loc.name, loc.country);
  };

  return (
    <div className="search-wrapper">
      <div className="search-main-container">
        <form onSubmit={handleSearch} className="search-container">
          <input 
            type="text" 
            placeholder={t.searchPlaceholder} 
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            className="search-input"
          />
          <button type="submit" className="search-btn" disabled={loading}>
            <Search size={20} />
          </button>
        </form>

        {showSuggestions && suggestions.length > 0 && (
          <ul className="suggestions-list glassmorphism">
            {suggestions.map((loc, i) => (
              <li key={i} onClick={() => handleSelect(loc)} className="suggestion-item">
                <span className="suggestion-name">{loc.name}</span>
                <span className="suggestion-details">
                  {loc.admin1 ? `${loc.admin1}, ` : ''}{loc.country}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button 
        type="button" 
        className="geo-btn" 
        onClick={handleGeolocation} 
        disabled={loading}
        title={t.currentLocation}
      >
        <MapPin size={20} />
      </button>
      <button 
        type="button" 
        className="map-open-btn" 
        onClick={onOpenMap} 
        disabled={loading}
        title="Open World Map"
      >
        <Globe size={20} />
      </button>
      <button 
        type="button" 
        className="lang-btn" 
        onClick={toggleLanguage} 
        title="Toggle Language"
      >
        {lang === 'en' ? 'తె' : 'EN'}
      </button>
    </div>
  );
};

export default SearchBar;
