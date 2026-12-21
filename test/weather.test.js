import test from 'node:test';
import assert from 'node:assert/strict';
import { getWeather } from '../src/weatherService.js';

test('weather accepts zero values and rejects partial forecasts', async t => {
  const forecast = {
    current: { temperature_2m: 0, apparent_temperature: -1, relative_humidity_2m: 80, wind_speed_10m: 0, weather_code: 0 },
    current_units: { temperature_2m: '°C', apparent_temperature: '°C', relative_humidity_2m: '%', wind_speed_10m: 'km/h' },
  };
  t.mock.method(globalThis, 'fetch', async url => ({
    ok: true,
    json: async () => url.includes('geocoding-api')
      ? { results: [{ name: 'Oslo', latitude: 60, longitude: 11 }] }
      : forecast,
  }));
  assert.equal((await getWeather('Oslo')).details.temperature, '0°C');
  forecast.current.temperature_2m = null;
  assert.equal((await getWeather('Oslo')).details.weatherError, true);
  forecast.current.temperature_2m = 0;
  delete forecast.current_units.wind_speed_10m;
  assert.equal((await getWeather('Oslo')).details.weatherError, true);
});
