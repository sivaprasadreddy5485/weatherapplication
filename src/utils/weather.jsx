import React from 'react';
import { CloudRain, Sun, Cloud, CloudSnow, CloudLightning, CloudFog } from 'lucide-react';

export const getWeatherIcon = (code, className = "w-icon") => {
  if (code === 0) return <Sun className={`${className} text-yellow-400`} />;
  if (code >= 1 && code <= 3) return <Cloud className={`${className} text-gray-300`} />;
  if (code >= 45 && code <= 48) return <CloudFog className={`${className} text-gray-400`} />;
  if (code >= 51 && code <= 67) return <CloudRain className={`${className} text-blue-400`} />;
  if (code >= 71 && code <= 77) return <CloudSnow className={`${className} text-blue-300`} />;
  if (code >= 95 && code <= 99) return <CloudLightning className={`${className} text-purple-400`} />;
  return <Sun className={`${className} text-yellow-400`} />;
};

export const getWeatherDescription = (code) => {
  if (code === 0) return 'Clear Sky';
  if (code >= 1 && code <= 3) return 'Partly Cloudy';
  if (code >= 45 && code <= 48) return 'Foggy';
  if (code >= 51 && code <= 55) return 'Drizzle';
  if (code >= 61 && code <= 67) return 'Rainy';
  if (code >= 71 && code <= 77) return 'Snowy';
  if (code >= 95 && code <= 99) return 'Thunderstorm';
  return 'Clear Sky';
};

export const formatDay = (dateStr) => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
};

export const formatHour = (dateStr) => {
  const date = new Date(dateStr);
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: true }).format(date);
};
