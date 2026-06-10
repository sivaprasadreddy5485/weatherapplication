import React from 'react';
import { Thermometer, Droplets, Wind, MapPin } from 'lucide-react';
import { getWeatherIcon } from '../utils/weather';
import './CurrentWeather.css';

const CurrentWeather = ({ data, t }) => {
  if (!data) return null;

  return (
    <div className="weather-info fade-in">
      <div className="location-header">
        <MapPin size={24} className="location-icon" />
        <h2>{data.city}{data.country && `, ${data.country}`}</h2>
      </div>
      
      <div className="main-weather">
        <div className="icon-container bounce">
          {getWeatherIcon(data.code, "w-icon")}
        </div>
        <div className="temp-container">
          <h1 className="temperature">
            {Math.round(data.temp)}°
          </h1>
          <p className="description">{data.description}</p>
        </div>
      </div>

      <div className="details-grid-simple">
        <div className="detail-box glass-box">
          <Thermometer className="detail-icon text-orange-400" />
          <span className="label">{t.feelsLike}</span>
          <span className="value">
            {Math.round(data.feelsLike)}°
          </span>
        </div>
        
        <div className="detail-box glass-box">
          <Droplets className="detail-icon text-blue-300" />
          <span className="label">{t.humidity}</span>
          <span className="value">{data.humidity}%</span>
        </div>

        <div className="detail-box glass-box">
          <Wind className="detail-icon text-teal-300" />
          <span className="label">{t.windSpeed}</span>
          <span className="value">{data.windSpeed} km/h</span>
        </div>
      </div>
    </div>
  );
};

export default CurrentWeather;
