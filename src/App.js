import React, { useState, useEffect, useRef } from 'react';
import './App.css';

const API_KEY = '425c7e9fe61e9395da9c191a903b9af2'; // New API key

function App() {
  const [weather, setWeather] = useState(null);
  const [city, setCity] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastCoords, setLastCoords] = useState(null);
  const [lastCity, setLastCity] = useState('');
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setLastCoords({ lat: latitude, lon: longitude });
          fetchWeatherByCoords(latitude, longitude);
        },
        () => {
          setError('Location not available — please search for a city.');
        }
      );
    } else {
      setError('Geolocation not supported — please search for a city.');
    }
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      if (lastCoords) {
        fetchWeatherByCoords(lastCoords.lat, lastCoords.lon);
      } else if (lastCity) {
        fetchWeather(lastCity);
      }
    }, 15 * 60 * 1000); // every 15 minutes
    return () => clearInterval(id);
  }, [lastCoords, lastCity]);

  const fetchWeather = async (cityName) => {
    setLoading(true);
    setError(null);
    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric`;
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 401) throw new Error('Invalid API key (401).');
        if (res.status === 404) throw new Error('City not found (404).');
        throw new Error(`Weather API error ${res.status}`);
      }
      const data = await res.json();
      if (!mountedRef.current) return;
      setWeather(data);
      setLastCity(cityName);
    } catch (err) {
      setError(err.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchWeatherByCoords = async (lat, lon) => {
    setLoading(true);
    setError(null);
    try {
      const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
      const res = await fetch(url);
      if (!res.ok) {
        if (res.status === 401) throw new Error('Invalid API key (401).');
        throw new Error(`Weather API error ${res.status}`);
      }
      const data = await res.json();
      if (!mountedRef.current) return;
      setWeather(data);
      setLastCoords({ lat, lon });
    } catch (err) {
      setError(err.message);
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = city.trim();
    if (!trimmed) {
      setError('Please enter a city name.');
      return;
    }
    fetchWeather(trimmed);
    setCity('');
  };

  return (
    <div className="app">
      <h1 className="title">Weather App</h1>

      <form onSubmit={handleSearch} className="search-form">
        <input
          type="text"
          placeholder="Enter city (e.g. London)"
          value={city}
          onChange={(e) => setCity(e.target.value)}
        />
        <button type="submit">Search</button>
      </form>

      {loading && <p className="info">Loading...</p>}
      {error && <p className="error">{error}</p>}

      {weather && (
        <div className="weather-widget">
          <h2>
            {weather.name}
            {weather.sys?.country ? `, ${weather.sys.country}` : ''}
          </h2>
          <p className="desc">{weather.weather[0].description}</p>
          <p>Temp: {Math.round(weather.main.temp)}°C</p>
          <p>Feels like: {Math.round(weather.main.feels_like)}°C</p>
          <p>Humidity: {weather.main.humidity}%</p>
          <p>Wind: {weather.wind.speed} m/s</p>
        </div>
      )}
    </div>
  );
}

export default App;
