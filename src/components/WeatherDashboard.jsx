import React, { useState, useEffect } from 'react';
import axios from 'axios';
import SearchBar from './SearchBar';
import CurrentWeather from './CurrentWeather';
import ForecastHourly from './ForecastHourly';
import ForecastDaily from './ForecastDaily';
import WeatherMap from './WeatherMap';
import { translations, getTranslatedWeatherDescription } from '../utils/translations';
import './WeatherDashboard.css';

const WeatherDashboard = () => {
  const [city, setCity] = useState('');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [theme, setTheme] = useState('day');
  const [lang, setLang] = useState('en');
  const [showMap, setShowMap] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentTime, setCurrentTime] = useState(new Date());

  const t = translations[lang];

  useEffect(() => {
    const initApp = async () => {
      const lastCity = localStorage.getItem('lastCity') || 'Pulipadu';
      if (lastCity === t.currentLocation) {
        handleGeolocation();
      } else {
        await fetchWeatherByCity(lastCity).catch(() => setLoading(false));
      }
    };
    initApp();
    
    const timer = setInterval(() => setCurrentTime(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formatDate = (date) => {
    const options = { weekday: 'short', day: 'numeric', month: 'short' };
    return date.toLocaleDateString(lang === 'en' ? 'en-US' : 'te-IN', options);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString(lang === 'en' ? 'en-US' : 'te-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const fetchWeatherByCity = async (searchCity) => {
    const trimmedCity = searchCity.trim();
    if (!trimmedCity) {
      setLoading(false);
      return;
    }
    
    // Safety check for literal strings
    if (trimmedCity === t.currentLocation) {
      handleGeolocation();
      return;
    }
    
    const query = trimmedCity.split(',')[0].trim();
    setLoading(true);
    setError('');
    
    try {
      const geoRes = await axios.get(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`,
        { timeout: 8000 }
      );
      
      if (!geoRes.data.results || geoRes.data.results.length === 0) {
        setError(t.errorCityNotFound);
        setLoading(false);
        return;
      }

      const location = geoRes.data.results[0];
      await fetchWeatherData(location.latitude, location.longitude, location.name, location.country);
      
    } catch (err) {
      console.error("Geocoding error:", err);
      setError(t.errorCityNotFound);
      setLoading(false);
    }
  };

  const handleGeolocation = () => {
    if (!navigator.geolocation) {
      setError(t.errorLocation);
      return;
    }

    setLoading(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const { latitude, longitude } = position.coords;
          
          try {
            const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`, { timeout: 4000 });
            const address = res.data.address;
            const cityName = address.city || address.town || address.village || address.suburb || address.state || t.currentLocation;
            const countryName = address.country || "";
            await fetchWeatherData(latitude, longitude, cityName, countryName);
          } catch (geoErr) {
            await fetchWeatherData(latitude, longitude, t.currentLocation, '');
          }
        } catch (err) {
          setError(t.errorFetchLocation);
          setLoading(false);
        }
      },
      (err) => {
        setError(t.errorRetrieveLocation);
        setLoading(false);
      }
    );
  };

  const fetchWeatherData = async (lat, lon, cityName, countryName) => {
    if (loading) return;
    
    setLoading(true);
    setError('');
    
    // Safety timeout: If request takes > 12s, force clear loading
    const safetyTimer = setTimeout(() => {
      setLoading(false);
    }, 12000);

    try {
      localStorage.setItem('lastCity', cityName);
      
      // 1. Fetch Weather Data
      const weatherRes = await axios.get(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m,uv_index,visibility&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto`
      );
      
      const { current, hourly, daily } = weatherRes.data;

      // 2. Fetch AQI Data (Optional - don't let it crash the app)
      let aqiValue = 0;
      try {
        const aqiRes = await axios.get(
          `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi`,
          { timeout: 5000 }
        );
        aqiValue = aqiRes.data.current.us_aqi;
      } catch (aqiErr) {
        console.warn("AQI data unavailable for this location");
      }
      
      const allHourly = hourly.time.map((time, i) => ({
        time,
        temp: hourly.temperature_2m[i],
        code: hourly.weather_code[i]
      }));

      const next7Days = daily.time.map((time, i) => ({
        time,
        code: daily.weather_code[i],
        tempMax: daily.temperature_2m_max[i],
        tempMin: daily.temperature_2m_min[i]
      }));

      setSelectedDate(daily.time[0]);

      setWeatherData({
        lat, lon, cityName, countryName,
        currentCode: current.weather_code,
        current: {
          city: cityName,
          country: countryName,
          temp: current.temperature_2m,
          feelsLike: current.apparent_temperature,
          humidity: current.relative_humidity_2m,
          windSpeed: current.wind_speed_10m,
          uvIndex: current.uv_index,
          visibility: current.visibility,
          aqi: aqiValue,
          sunrise: daily.sunrise[0],
          sunset: daily.sunset[0],
          code: current.weather_code,
          isDay: current.is_day
        },
        allHourly,
        daily: next7Days
      });
      
      setTheme(current.is_day ? 'day' : 'night');
    } catch (err) {
      console.error("Critical weather fetch error:", err);
      setError(err.code === 'ECONNABORTED' ? "Server took too long to respond." : (t.errorParseData || "Unable to load data. Check your connection."));
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  };

  const getFilteredHourlyData = () => {
    if (!weatherData) return [];
    
    const isTodaySelected = selectedDate === weatherData.daily[0].time;
    
    if (isTodaySelected) {
      // For today, show next 24 hours starting from current hour
      const now = new Date();
      const currentHourIndex = weatherData.allHourly.findIndex(item => new Date(item.time) >= now);
      return weatherData.allHourly.slice(currentHourIndex, currentHourIndex + 24);
    } else {
      // For other days, show the full 24 hours of that day
      return weatherData.allHourly.filter(item => item.time.startsWith(selectedDate));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (city.trim()) {
      fetchWeatherByCity(city);
    }
  };

  const toggleLanguage = () => {
    setLang(prev => prev === 'en' ? 'te' : 'en');
  };

  const getBackgroundImage = () => {
    if (!weatherData) return 'https://images.unsplash.com/photo-1566228015668-4c45dbc4e2f5?auto=format&fit=crop&w=1920&q=80';
    
    const code = weatherData.currentCode;
    const isDay = weatherData.current.isDay;

    // Night Theme
    if (!isDay) return 'https://images.unsplash.com/photo-1472552947727-b40d0e119bf1?auto=format&fit=crop&w=1920&q=80';

    // Thunderstorm (95-99)
    if (code >= 95) return 'https://images.unsplash.com/photo-1605727216801-e27ce1d0cc28?auto=format&fit=crop&w=1920&q=80';
    
    // Snow (71-86)
    if (code >= 71) return 'https://images.unsplash.com/photo-1491002052546-bf38f186af56?auto=format&fit=crop&w=1920&q=80';
    
    // Rain/Drizzle (51-67, 80-82)
    if (code >= 51 || (code >= 80 && code <= 82)) return 'https://images.unsplash.com/photo-1534274988757-a28bf1f539cf?auto=format&fit=crop&w=1920&q=80';
    
    // Fog (45, 48)
    if (code === 45 || code === 48) return 'https://images.unsplash.com/photo-1487621167305-5d248087c724?auto=format&fit=crop&w=1920&q=80';

    // Overcast (3)
    if (code === 3) return 'https://images.unsplash.com/photo-1483977399921-6cf381cbb615?auto=format&fit=crop&w=1920&q=80';

    // Partly Cloudy (1, 2)
    if (code === 1 || code === 2) return 'https://images.unsplash.com/photo-1504253163759-c23fccaebb55?auto=format&fit=crop&w=1920&q=80';
    
    // Clear/Sunny (0)
    return 'https://images.unsplash.com/photo-1514632595863-60838b78619d?auto=format&fit=crop&w=1920&q=80';
  };

  return (
    <div className={`app-container ${theme}`}>
      <div 
        className="background-image-container"
        style={{ 
          backgroundImage: `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), url(${getBackgroundImage()})`,
        }}
      ></div>

      <div className="clouds-container">
        <div className="cloud cloud-1"></div>
        <div className="cloud cloud-2"></div>
        <div className="cloud cloud-3"></div>
      </div>

      {weatherData && weatherData.currentCode >= 51 && weatherData.currentCode < 71 && (
        <div className="rain-container">
          {[...Array(30)].map((_, i) => (
            <div key={i} className="drop" style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 2}s`, opacity: Math.random() }}></div>
          ))}
        </div>
      )}

      {weatherData && weatherData.currentCode >= 71 && weatherData.currentCode < 86 && (
        <div className="snow-container">
          {[...Array(30)].map((_, i) => (
            <div key={i} className="flake" style={{ left: `${Math.random() * 100}%`, animationDelay: `${Math.random() * 5}s`, opacity: Math.random() }}></div>
          ))}
        </div>
      )}

      <div className="weather-dashboard glassmorphism">
        
        <div className="dashboard-header">
          <SearchBar 
            city={city} 
            setCity={setCity} 
            handleSearch={handleSubmit} 
            handleGeolocation={handleGeolocation} 
            onLocationSelect={fetchWeatherData}
            loading={loading}
            t={t}
            lang={lang}
            toggleLanguage={toggleLanguage}
            onOpenMap={() => setShowMap(true)}
          />

          <WeatherMap 
            isOpen={showMap} 
            onClose={() => setShowMap(false)}
            onLocationSelect={fetchWeatherData}
          />
          <div className="date-time-display">
            <div className="current-time">{formatTime(currentTime)}</div>
            <div className="current-date">{formatDate(currentTime)}</div>
          </div>
        </div>

        {loading && (
          <div className="state-container">
            <div className="loader"></div>
            <p>{t.fetching}</p>
            <button 
              className="cancel-loading-btn" 
              onClick={() => setLoading(false)}
            >
              Cancel
            </button>
          </div>
        )}

        {error && !loading && (
          <div className="state-container error">
            <p>{error}</p>
          </div>
        )}

        {weatherData && !loading && !error && (
          <div className="dashboard-content">
            <div className="main-panel">
              <CurrentWeather 
                data={{
                  ...weatherData.current, 
                  description: getTranslatedWeatherDescription(weatherData.currentCode, lang)
                }} 
                t={t} 
              />
              <ForecastHourly 
                hourlyData={getFilteredHourlyData()} 
                t={t} 
                lang={lang} 
                selectedDate={selectedDate}
              />
            </div>
            <div className="side-panel">
              <ForecastDaily 
                dailyData={weatherData.daily} 
                t={t} 
                lang={lang} 
                selectedDate={selectedDate}
                setSelectedDate={setSelectedDate}
              />
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default WeatherDashboard;
