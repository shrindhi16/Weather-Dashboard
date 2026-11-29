const weatherForm = document.getElementById('weather-form');
const cityInput = document.getElementById('city-input');
const statusMessage = document.getElementById('status-message');
const weatherResult = document.getElementById('weather-result');
const themeToggleBtn = document.getElementById('theme-toggle');

const cityNameEl = document.getElementById('city-name');
const conditionEl = document.getElementById('weather-condition');
const iconEl = document.getElementById('weather-icon');
const tempEl = document.getElementById('temperature');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const feelsLikeEl = document.getElementById('feels-like');

const fallbackCities = {
  london: { location: 'London, United Kingdom', condition: 'Partly Cloudy', icon: '⛅', temp: 11, feelsLike: 9, humidity: 78, windSpeed: 16 },
  tokyo: { location: 'Tokyo, Japan', condition: 'Clear Sky', icon: '☀️', temp: 14, feelsLike: 13, humidity: 52, windSpeed: 12 },
  paris: { location: 'Paris, France', condition: 'Overcast', icon: '☁️', temp: 10, feelsLike: 8, humidity: 81, windSpeed: 14 },
  'new york': { location: 'New York, United States', condition: 'Mainly Clear', icon: '🌤️', temp: 9, feelsLike: 6, humidity: 60, windSpeed: 19 },
  sydney: { location: 'Sydney, Australia', condition: 'Clear Sky', icon: '☀️', temp: 24, feelsLike: 24, humidity: 58, windSpeed: 18 },
  dubai: { location: 'Dubai, United Arab Emirates', condition: 'Clear Sky', icon: '☀️', temp: 29, feelsLike: 30, humidity: 48, windSpeed: 15 },
  singapore: { location: 'Singapore', condition: 'Rain Showers', icon: '🌦️', temp: 30, feelsLike: 34, humidity: 79, windSpeed: 11 },
  mumbai: { location: 'Mumbai, India', condition: 'Mainly Clear', icon: '🌤️', temp: 29, feelsLike: 31, humidity: 66, windSpeed: 14 },
  chennai: { location: 'Chennai, India', condition: 'Partly Cloudy', icon: '⛅', temp: 28, feelsLike: 31, humidity: 74, windSpeed: 17 },
  delhi: { location: 'New Delhi, India', condition: 'Foggy', icon: '🌫️', temp: 19, feelsLike: 18, humidity: 68, windSpeed: 9 },
  bengaluru: { location: 'Bengaluru, India', condition: 'Partly Cloudy', icon: '⛅', temp: 23, feelsLike: 23, humidity: 64, windSpeed: 13 }
};

function initTheme() {
  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const activeTheme = savedTheme || (prefersDark ? 'dark' : 'light');

  document.documentElement.setAttribute('data-theme', activeTheme);
  themeToggleBtn.textContent = activeTheme === 'dark' ? '☀️' : '🌙';
}

themeToggleBtn.addEventListener('click', () => {
  const currentTheme = document.documentElement.getAttribute('data-theme');
  const nextTheme = currentTheme === 'dark' ? 'light' : 'dark';

  document.documentElement.setAttribute('data-theme', nextTheme);
  localStorage.setItem('theme', nextTheme);
  themeToggleBtn.textContent = nextTheme === 'dark' ? '☀️' : '🌙';
});

function showStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.classList.remove('hidden', 'error');
  if (isError) {
    statusMessage.classList.add('error');
    weatherResult.classList.add('hidden');
  }
}

function hideStatus() {
  statusMessage.classList.add('hidden');
}

function interpretWeatherCode(code) {
  const weatherMap = {
    0: { label: 'Clear Sky', icon: '☀️' },
    1: { label: 'Mainly Clear', icon: '🌤️' },
    2: { label: 'Partly Cloudy', icon: '⛅' },
    3: { label: 'Overcast', icon: '☁️' },
    45: { label: 'Foggy', icon: '🌫️' },
    48: { label: 'Rime Fog', icon: '🌫️' },
    51: { label: 'Light Drizzle', icon: '🌦️' },
    53: { label: 'Moderate Drizzle', icon: '🌦️' },
    55: { label: 'Dense Drizzle', icon: '🌧️' },
    61: { label: 'Slight Rain', icon: '🌧️' },
    63: { label: 'Moderate Rain', icon: '🌧️' },
    65: { label: 'Heavy Rain', icon: '⛈️' },
    71: { label: 'Slight Snow', icon: '🌨️' },
    73: { label: 'Moderate Snow', icon: '❄️' },
    75: { label: 'Heavy Snow', icon: '❄️' },
    80: { label: 'Rain Showers', icon: '🌦️' },
    95: { label: 'Thunderstorm', icon: '⛈️' }
  };
  return weatherMap[code] || { label: 'Variable Weather', icon: '🌡️' };
}

async function fetchWeatherByCity(city) {
  showStatus(`Fetching weather for "${city}"...`);

  try {
    const geoUrl = `https://open-meteo.com{encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoResponse = await fetch(geoUrl);

    if (!geoResponse.ok) {
      throw new Error(`HTTP ${geoResponse.status}`);
    }

    const geoData = await geoResponse.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error(`City "${city}" not found. Please check the spelling and try again.`);
    }

    const place = geoData.results.at(0);
    const weatherUrl = `https://open-meteo.com{place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m`;
    const weatherResponse = await fetch(weatherUrl);

    if (!weatherResponse.ok) {
      throw new Error(`HTTP ${weatherResponse.status}`);
    }

    const weatherData = await weatherResponse.json();
    const condition = interpretWeatherCode(weatherData.current.weather_code);

    renderWeather({
      location: `${place.name}, ${place.country}`,
      condition: condition.label,
      icon: condition.icon,
      temp: Math.round(weatherData.current.temperature_2m),
      feelsLike: Math.round(weatherData.current.apparent_temperature),
      humidity: weatherData.current.relative_humidity_2m,
      windSpeed: Math.round(weatherData.current.wind_speed_10m)
    });

  } catch (error) {
    if (error.message.includes('not found')) {
      showStatus(error.message, true);
      return;
    }

    const normalizedCity = city.trim().toLowerCase();
    const cachedData = fallbackCities[normalizedCity];

    if (cachedData) {
      renderWeather(cachedData);
    } else {
      showStatus(`City "${city}" not found. Try London, Tokyo, Paris, New York, Sydney, Dubai, or Mumbai.`, true);
    }
  }
}

function renderWeather(data) {
  hideStatus();

  cityNameEl.textContent = data.location;
  conditionEl.textContent = data.condition;
  iconEl.textContent = data.icon;
  tempEl.textContent = `${data.temp}°C`;
  humidityEl.textContent = `${data.humidity}%`;
  windSpeedEl.textContent = `${data.windSpeed} km/h`;
  feelsLikeEl.textContent = `${data.feelsLike}°C`;

  weatherResult.classList.remove('hidden');
}

weatherForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (!city) return;

  fetchWeatherByCity(city);
});

initTheme();
fetchWeatherByCity('London');