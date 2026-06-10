import React from 'react';
import { getWeatherIcon, formatHour } from '../utils/weather';
import { getTranslatedDay } from '../utils/translations';
import './ForecastHourly.css';

const ForecastHourly = ({ hourlyData, t, lang, selectedDate }) => {
  if (!hourlyData || hourlyData.length === 0) return null;

  const dayName = getTranslatedDay(selectedDate, lang);
  const isToday = new Date().toISOString().split('T')[0] === selectedDate;

  return (
    <div className="hourly-forecast fade-in">
      <h3>{isToday ? t.todaysForecast : `${dayName} ${t.todaysForecast.split(' ')[1] || ''}`}</h3>
      <div className="hourly-scroll-container">
        {hourlyData.map((hour, index) => (
          <div key={index} className="hourly-item glass-box">
            <span className="time">{formatHour(hour.time)}</span>
            <div className="hourly-icon">
              {getWeatherIcon(hour.code, "sm-icon")}
            </div>
            <span className="temp">{Math.round(hour.temp)}°</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ForecastHourly;
