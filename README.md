# SkyCast — Weather Web App

A small, responsive weather web app built with **HTML, CSS, and vanilla JavaScript**. It lets users search for any city and view live weather data using the free [Open-Meteo](https://open-meteo.com/) APIs (no API key required).

## Description

SkyCast is a clean, mobile-friendly weather app created as part of the **Interndom Frontend Development Internship (Task 4)**. Users can type a city name, fetch real-time weather information, and quickly revisit their recent searches. The app focuses on a smooth user experience with loading feedback, friendly error handling, and a polished UI.

## Features

- **City search:** Search by city name using the search button or by pressing **Enter**.
- **Live weather data:** Fetches real-time weather using the **Fetch API** with `async/await` (no `.then()` chains).
- **Loading spinner:** Shows a CSS spinner while data is being fetched and hides it when the request completes.
- **Error handling (try/catch):** Clear, user-friendly messages for:
  - Empty input (e.g., "Please enter a city name to search.")
  - City not found (e.g., "City not found. Please check the spelling and try again.")
  - Network/request failures (e.g., "Network error. Please check your internet connection and try again.")
- **Weather result card:** Displays results in a styled card (not plain text), including:
  - City name and location (region/country)
  - Temperature (°C)
  - Weather condition with an emoji icon
  - Humidity
  - Wind speed
  - "Feels like" temperature
  - Local update time
- **Recent searches (localStorage):**
  - Saves the last **3** searched cities
  - No duplicates (case-insensitive)
  - Newest first
  - Persists after page refresh
  - Rendered as clickable chips/buttons that re-run the search
  - Includes a "Clear" option
- **Animation:** The weather card fades in and slides up when new data appears.
- **Responsive design:** Works on desktop, tablet, and mobile with **no horizontal scrolling**.

## API Used

This project uses the free **Open-Meteo** APIs (no API key needed):

1. **Geocoding API** (city name → coordinates)
   - Endpoint: `https://geocoding-api.open-meteo.com/v1/search`
   - Used to find the latitude/longitude (and display name) for the searched city.

2. **Forecast API** (coordinates → current weather)
   - Endpoint: `https://api.open-meteo.com/v1/forecast`
   - Used to fetch current weather fields such as temperature, humidity, apparent temperature, weather code, and wind speed.

Weather condition labels/emojis are mapped from Open-Meteo WMO weather codes in `script.js`.

## How to Run

No build tools or dependencies are required.

### Option 1: Open directly
1. Download or clone this repository.
2. Open `index.html` in your web browser.

### Option 2: Run with a local server (recommended)
Using a local server avoids any browser restrictions and is closer to real deployment.

**With VS Code (Live Server extension):**
1. Open the project folder in VS Code.
2. Right-click `index.html` and choose **"Open with Live Server"**.

**With Python (if installed):**
```bash
# From the project folder
python -m http.server 5500
```
Then open `http://localhost:5500` in your browser.

**With Node.js (if installed):**
```bash
npx serve .
```

## Tech Used

- **HTML5** – semantic structure and accessible markup
- **CSS3** – custom properties (variables), Flexbox/Grid, responsive layout, animations
- **Vanilla JavaScript (ES6+)** – Fetch API, `async/await`, DOM manipulation, `localStorage`
- **Open-Meteo API** – free public weather and geocoding data (no key)

## Project Structure

```text
.
├── index.html   # App markup
├── style.css    # Styles, responsive layout, spinner, animation
├── script.js    # App logic (fetch, render, errors, localStorage)
└── README.md    # Project documentation
```

## Notes

- The app stores only the last 3 city names in `localStorage` (no personal data).
- An internet connection is required to fetch live weather data.

## Author

Built by **Ahmed** as part of the **Interndom Frontend Development Internship**.
