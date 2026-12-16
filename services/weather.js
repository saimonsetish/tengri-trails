// Public API integration (bonus): current weather at a trail from Open-Meteo (no API key needed).
const axios = require('axios');

// Short descriptions for the WMO weather codes returned by Open-Meteo
function describeCode(code) {
  if (code === 0) return 'Clear sky';
  if ([1, 2, 3].includes(code)) return 'Partly cloudy';
  if ([45, 48].includes(code)) return 'Fog';
  if (code >= 51 && code <= 67) return 'Rain';
  if (code >= 71 && code <= 77) return 'Snow';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 85 && code <= 86) return 'Snow showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Unknown';
}

// Returns { temperature, windSpeed, description } or null if the API fails.
// A failing public API must never break the trail page, so errors are caught here.
async function getWeather(latitude, longitude) {
  try {
    const { data } = await axios.get('https://api.open-meteo.com/v1/forecast', {
      params: {
        latitude,
        longitude,
        current: 'temperature_2m,wind_speed_10m,weather_code',
      },
      timeout: 3000,
    });
    if (!data || !data.current) return null;
    return {
      temperature: Math.round(data.current.temperature_2m),
      windSpeed: Math.round(data.current.wind_speed_10m),
      description: describeCode(data.current.weather_code),
    };
  } catch (err) {
    console.warn('Weather API unavailable:', err.message);
    return null;
  }
}

module.exports = { getWeather };
