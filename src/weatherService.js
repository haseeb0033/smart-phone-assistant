const WEATHER_CONDITIONS = {
  0: 'clear skies',
  1: 'mostly clear skies',
  2: 'partly cloudy skies',
  3: 'overcast skies',
  45: 'foggy conditions',
  48: 'foggy conditions',
  51: 'light drizzle',
  53: 'drizzle',
  55: 'heavy drizzle',
  61: 'light rain',
  63: 'rain',
  65: 'heavy rain',
  71: 'light snow',
  73: 'snow',
  75: 'heavy snow',
  80: 'light rain showers',
  81: 'rain showers',
  82: 'heavy rain showers',
  95: 'thunderstorms',
  96: 'thunderstorms with hail',
  99: 'thunderstorms with hail',
};

function getCurrentPosition() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('geolocation-unavailable'));
      return;
    }

    navigator.geolocation.getCurrentPosition(resolve, () => reject(new Error('location-denied')), {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 300000,
    });
  });
}

async function getCoordinates(location) {
  if (!location || location.toLowerCase() === 'here') {
    const position = await getCurrentPosition();
    return { latitude: position.coords.latitude, longitude: position.coords.longitude, label: 'here' };
  }

  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`);
  if (!response.ok) throw new Error('geocoding-failed');
  const data = await response.json();
  const match = data.results?.[0];
  if (!match) throw new Error('city-not-found');
  return { latitude: match.latitude, longitude: match.longitude, label: match.name };
}

export async function getWeather(location = 'here') {
  try {
    const coordinates = await getCoordinates(location);
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coordinates.latitude}&longitude=${coordinates.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&temperature_unit=celsius&wind_speed_unit=kmh`);
    if (!response.ok) throw new Error('weather-failed');

    const data = await response.json();
    const current = data.current;
    const units = data.current_units;
    const fields = ['temperature_2m', 'apparent_temperature', 'relative_humidity_2m', 'wind_speed_10m'];
    if (fields.some(field => !Number.isFinite(current?.[field]) || !units?.[field])) {
      throw new Error('weather-failed');
    }

    const condition = WEATHER_CONDITIONS[current.weather_code] || 'current conditions';
    const label = coordinates.label === 'here' ? 'here' : coordinates.label;
    const reply = `It is currently ${current.temperature_2m}${units.temperature_2m} ${label}, with ${condition}. Feels like ${current.apparent_temperature}${units.apparent_temperature}; humidity is ${current.relative_humidity_2m}${units.relative_humidity_2m} and wind is ${current.wind_speed_10m} ${units.wind_speed_10m}.`;

    return {
      reply,
      details: {
        location: label,
        temperature: `${current.temperature_2m}${units.temperature_2m}`,
        feelsLike: `${current.apparent_temperature}${units.apparent_temperature}`,
        condition,
        humidity: `${current.relative_humidity_2m}${units.relative_humidity_2m}`,
        wind: `${current.wind_speed_10m} ${units.wind_speed_10m}`,
      },
    };
  } catch (error) {
    const message = error.message === 'location-denied' || error.message === 'geolocation-unavailable'
      ? 'Please allow location access, or tell me your city.'
      : error.message === 'city-not-found'
        ? 'I could not find that city. Please try another city name.'
        : 'I could not retrieve the weather right now. Please try again.';
    return { reply: message, details: { weatherError: true } };
  }
}
