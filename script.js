/**
 * SkyCast Weather App
 * -------------------
 * Fetches live weather data using the Open-Meteo APIs:
 *  - Geocoding: https://geocoding-api.open-meteo.com/v1/search
 *  - Forecast:  https://api.open-meteo.com/v1/forecast
 *
 * Features: city search, loading spinner, error handling,
 * weather card rendering, recent searches (localStorage),
 * and a small enter animation on new results.
 */

/* =========================================
   DOM references
   ========================================= */
const searchForm = document.getElementById('search-form');
const cityInput = document.getElementById('city-input');
const searchBtn = document.getElementById('search-btn');

const loader = document.getElementById('loader');
const errorBox = document.getElementById('error-message');
const errorText = document.getElementById('error-text');

const weatherCard = document.getElementById('weather-card');
const cityNameEl = document.getElementById('city-name');
const locationMetaEl = document.getElementById('location-meta');
const weatherEmojiEl = document.getElementById('weather-emoji');
const weatherConditionEl = document.getElementById('weather-condition');
const temperatureEl = document.getElementById('temperature');
const updatedTimeEl = document.getElementById('updated-time');
const humidityEl = document.getElementById('humidity');
const windSpeedEl = document.getElementById('wind-speed');
const feelsLikeEl = document.getElementById('feels-like');

const recentSection = document.getElementById('recent-section');
const recentList = document.getElementById('recent-list');
const clearRecentBtn = document.getElementById('clear-recent');

/* =========================================
   Constants
   ========================================= */
const STORAGE_KEY = 'skycast_recent_searches';
const MAX_RECENT = 3;
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

/**
 * Maps Open-Meteo WMO weather codes to a label and emoji.
 * Reference: https://open-meteo.com/en/docs (WMO Weather interpretation codes)
 */
const WEATHER_CODE_MAP = {
  0: { label: 'Clear sky', emoji: '☀️' },
  1: { label: 'Mainly clear', emoji: '🌤️' },
  2: { label: 'Partly cloudy', emoji: '⛅' },
  3: { label: 'Overcast', emoji: '☁️' },
  45: { label: 'Foggy', emoji: '🌫️' },
  48: { label: 'Icy fog', emoji: '🌫️' },
  51: { label: 'Light drizzle', emoji: '🌦️' },
  53: { label: 'Drizzle', emoji: '🌦️' },
  55: { label: 'Heavy drizzle', emoji: '🌧️' },
  56: { label: 'Freezing drizzle', emoji: '🌧️' },
  57: { label: 'Heavy freezing drizzle', emoji: '🌧️' },
  61: { label: 'Light rain', emoji: '🌧️' },
  63: { label: 'Rain', emoji: '🌧️' },
  65: { label: 'Heavy rain', emoji: '🌧️' },
  66: { label: 'Freezing rain', emoji: '🌧️' },
  67: { label: 'Heavy freezing rain', emoji: '🌧️' },
  71: { label: 'Light snow', emoji: '🌨️' },
  73: { label: 'Snow', emoji: '🌨️' },
  75: { label: 'Heavy snow', emoji: '❄️' },
  77: { label: 'Snow grains', emoji: '🌨️' },
  80: { label: 'Light showers', emoji: '🌦️' },
  81: { label: 'Showers', emoji: '🌦️' },
  82: { label: 'Heavy showers', emoji: '⛈️' },
  85: { label: 'Light snow showers', emoji: '🌨️' },
  86: { label: 'Snow showers', emoji: '🌨️' },
  95: { label: 'Thunderstorm', emoji: '⛈️' },
  96: { label: 'Thunderstorm with hail', emoji: '⛈️' },
  99: { label: 'Thunderstorm with heavy hail', emoji: '⛈️' }
};

/* =========================================
   UI helpers
   ========================================= */

/**
 * Show or hide the loading spinner.
 * Also disables the search button while loading.
 */
function showLoader(isLoading) {
  loader.classList.toggle('is-visible', isLoading);
  loader.setAttribute('aria-hidden', String(!isLoading));
  searchBtn.disabled = isLoading;
  searchBtn.style.opacity = isLoading ? '0.75' : '';
  searchBtn.style.cursor = isLoading ? 'not-allowed' : '';
}

/**
 * Show an error message. Pass an empty string to hide it.
 */
function showError(message) {
  const hasMessage = Boolean(message);
  errorText.textContent = message || '';
  errorBox.classList.toggle('is-visible', hasMessage);
  errorBox.setAttribute('aria-hidden', String(!hasMessage));
}

/**
 * Hide the weather card (used before a new search or on error).
 */
function hideCard() {
  weatherCard.classList.remove('is-visible', 'animate-in');
  weatherCard.setAttribute('aria-hidden', 'true');
}

/**
 * Convert a WMO weather code to a friendly label + emoji.
 */
function getWeatherInfo(code) {
  return WEATHER_CODE_MAP[code] || { label: 'Unknown conditions', emoji: '🌡️' };
}

/**
 * Format an ISO time string into a readable local time.
 * Open-Meteo returns times in the location's timezone when we request it.
 */
function formatLocalTime(isoString, timeZone) {
  try {
    const date = new Date(isoString);
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: timeZone
    }).format(date);
  } catch {
    // Fallback: show the raw time portion if formatting fails
    return isoString.split('T')[1] || isoString;
  }
}

/**
 * Build a human-readable location line (e.g. "Sindh, Pakistan").
 */
function buildLocationMeta(location) {
  const parts = [location.admin1, location.country].filter(Boolean);
  return parts.join(', ') || '—';
}

/* =========================================
   Rendering
   ========================================= */

/**
 * Render the weather data into the result card.
 * Triggers a small fade/slide animation for new results.
 */
function renderCard(data) {
  const { location, current } = data;
  const weather = getWeatherInfo(current.weatherCode);

  cityNameEl.textContent = location.name;
  locationMetaEl.textContent = buildLocationMeta(location);
  weatherEmojiEl.textContent = weather.emoji;
  weatherConditionEl.textContent = weather.label;

  // Round temperature values for a clean display
  temperatureEl.textContent = Math.round(current.temperature);
  humidityEl.textContent = `${current.humidity}%`;
  windSpeedEl.textContent = `${current.windSpeed.toFixed(1)} km/h`;
  feelsLikeEl.textContent = `${Math.round(current.apparentTemperature)}°C`;

  // Show the observation time in the city's local timezone
  const localTime = formatLocalTime(current.time, current.timeZone);
  updatedTimeEl.textContent = `Updated ${localTime} (local time)`;

  // Reveal the card and restart the animation so it plays on every search
  weatherCard.classList.add('is-visible');
  weatherCard.setAttribute('aria-hidden', 'false');
  weatherCard.classList.remove('animate-in');
  // Force a reflow so removing/adding the class restarts the CSS animation
  void weatherCard.offsetWidth;
  weatherCard.classList.add('animate-in');
}

/* =========================================
   Local storage (recent searches)
   ========================================= */

/**
 * Read the saved recent searches from localStorage.
 * Returns an array of city name strings (newest first).
 */
function getStoredSearches() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Only accept an array of strings
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item) => typeof item === 'string' && item.trim().length > 0);
  } catch {
    // If storage is corrupted or unavailable, start fresh
    return [];
  }
}

/**
 * Save a city name to recent searches.
 * - No duplicates (case-insensitive)
 * - Newest first
 * - Never more than MAX_RECENT items
 */
function saveSearch(cityName) {
  const normalized = cityName.trim();
  if (!normalized) return;

  const existing = getStoredSearches();

  // Remove any existing entry that matches (case-insensitive) to avoid duplicates
  const filtered = existing.filter(
    (name) => name.toLowerCase() !== normalized.toLowerCase()
  );

  // Add the new one to the front and cap the list length
  const updated = [normalized, ...filtered].slice(0, MAX_RECENT);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // localStorage might be full or disabled; fail silently
  }

  // Re-render the chips so the UI stays in sync
  loadSearches();
}

/**
 * Load recent searches from localStorage and render them as clickable chips.
 */
function loadSearches() {
  const searches = getStoredSearches();
  recentList.innerHTML = '';

  if (searches.length === 0) {
    recentSection.classList.remove('is-visible');
    return;
  }

  recentSection.classList.add('is-visible');

  searches.forEach((city) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'recent__chip';
    chip.textContent = city;
    chip.title = `Search for ${city}`;
    chip.setAttribute('aria-label', `Search for ${city} again`);

    // Clicking a chip searches that city again
    chip.addEventListener('click', () => {
      cityInput.value = city;
      handleSearch(city);
    });

    recentList.appendChild(chip);
  });
}

/**
 * Clear all saved recent searches.
 */
function clearRecentSearches() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  loadSearches();
}

/* =========================================
   Data fetching (Open-Meteo, no API key)
   ========================================= */

/**
 * Look up a city name using the Open-Meteo Geocoding API.
 * Returns the best matching location object, or null if none found.
 */
async function geocodeCity(cityName) {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Could not reach the location service. Please try again.');
  }

  const data = await response.json();

  // The API returns { results: [...] } when matches exist.
  if (!data.results || data.results.length === 0) {
    return null;
  }

  return data.results[0];
}

/**
 * Fetch current weather for a latitude/longitude using the Open-Meteo Forecast API.
 */
async function fetchCurrentWeather(latitude, longitude) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m',
    timezone: 'auto'
  });

  const url = `${FORECAST_URL}?${params.toString()}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Could not reach the weather service. Please try again.');
  }

  return response.json();
}

/**
 * Fetch weather for a city name end-to-end.
 * 1. Geocode the city name to coordinates
 * 2. Fetch the current weather for those coordinates
 * Returns a combined data object ready for rendering.
 */
async function fetchWeather(cityName) {
  // Step 1: resolve the city name to a location
  const location = await geocodeCity(cityName);

  if (!location) {
    // Friendly "not found" error (handled by the caller)
    const notFound = new Error(`City not found. Please check the spelling and try again.`);
    notFound.name = 'NotFoundError';
    throw notFound;
  }

  // Step 2: fetch current weather for the resolved coordinates
  const weatherData = await fetchCurrentWeather(location.latitude, location.longitude);

  const current = weatherData.current;
  if (!current) {
    throw new Error('Weather data is unavailable for this location right now.');
  }

  // Return a clean, predictable object for the renderer
  return {
    location: {
      name: location.name,
      country: location.country || '',
      admin1: location.admin1 || ''
    },
    current: {
      temperature: current.temperature_2m,
      apparentTemperature: current.apparent_temperature,
      humidity: current.relative_humidity_2m,
      windSpeed: current.wind_speed_10m,
      weatherCode: current.weather_code,
      time: current.time,
      timeZone: weatherData.timezone || 'UTC'
    }
  };
}

/* =========================================
   Search handler
   ========================================= */

/**
 * Handle a weather search for the given city name.
 * Validates input, manages loading/error UI, fetches data,
 * renders the result, and saves the search.
 */
async function handleSearch(rawInput) {
  const cityName = String(rawInput || '').trim();

  // Input validation: empty / whitespace-only
  if (!cityName) {
    hideCard();
    showError('Please enter a city name to search.');
    cityInput.focus();
    return;
  }

  // Reset UI for a fresh request
  showError('');
  hideCard();
  showLoader(true);

  try {
    const data = await fetchWeather(cityName);

    // Render the result card
    renderCard(data);

    // Save the resolved city name (uses the canonical name from the API)
    saveSearch(data.location.name);
  } catch (error) {
    hideCard();

    // Network failures in fetch() throw a TypeError
    if (error instanceof TypeError) {
      showError('Network error. Please check your internet connection and try again.');
    } else if (error && error.name === 'NotFoundError') {
      showError(error.message);
    } else {
      // Generic fallback for unexpected errors
      showError(error.message || 'Something went wrong. Please try again.');
    }
  } finally {
    // Always hide the loader, even if something failed
    showLoader(false);
  }
}

/* =========================================
   Event listeners
   ========================================= */

// Form submit covers both the button click and pressing Enter
searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  handleSearch(cityInput.value);
});

// Clear recent searches button
clearRecentBtn.addEventListener('click', () => {
  clearRecentSearches();
});

/* =========================================
   Initialise
   ========================================= */

// Load saved recent searches on page load so they persist after refresh
loadSearches();

// Optional: focus the input on load for convenience (desktop)
if (window.matchMedia('(pointer: fine)').matches) {
  cityInput.focus();
}
