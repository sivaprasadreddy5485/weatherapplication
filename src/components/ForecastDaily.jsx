import React from 'react';
import { getWeatherIcon } from '../utils/weather';
import { getTranslatedDay } from '../utils/translations';
import './ForecastDaily.css';

const ForecastDaily = ({ dailyData, t, lang, selectedDate, setSelectedDate }) => {
  if (!dailyData || dailyData.length === 0) return null;

  return (
    <div className="daily-forecast fade-in">
      <h3>{t.sevenDayForecast}</h3>
      <div className="daily-list">
        {dailyData.map((day, index) => (
          <div 
            key={index} 
            className={`daily-item ${selectedDate === day.time ? 'active' : ''}`}
            onClick={() => setSelectedDate(day.time)}
          >
            <span className="day-name">{index === 0 ? t.today : getTranslatedDay(day.time, lang)}</span>
            <div className="daily-icon">
              {getWeatherIcon(day.code, "xs-icon")}
            </div>
            <div className="temp-range">
              <span className="temp-max">{Math.round(day.tempMax)}°</span>
              <span className="temp-min">{Math.round(day.tempMin)}°</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ForecastDaily;
