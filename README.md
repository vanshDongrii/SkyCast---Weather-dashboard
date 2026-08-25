# SkyCast Weather Dashboard

SkyCast is a responsive, client-side weather dashboard built with React and Vite. It displays live conditions, weather details, a 12-hour forecast, and a seven-day outlook for cities around the world.

## Features

- Search for cities using Open-Meteo geocoding.
- Choose quickly from six featured Indian cities.
- View current temperature, feels-like temperature, condition, local time, sunrise, and sunset.
- View humidity, wind speed and direction, pressure, precipitation chance, and UV index.
- Browse the next 12 hours and the next seven days.
- Adapt the visual scene to clear, cloudy, foggy, rainy, snowy, and stormy conditions.
- Switch between dark and light themes.
- Responsive layout for desktop and mobile screens.
- Installable Progressive Web App with a service worker and web manifest.

## Tech Stack

- React 19
- Vite 8
- Tailwind CSS 3
- Lucide React icons
- Open-Meteo Forecast API and Geocoding API
- Oxlint

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- Internet access for live weather and location data

## Getting Started

```bash
git clone https://github.com/vanshDongrii/SkyCast---Weather-dashboard.git
cd SkyCast---Weather-dashboard
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with hot reload. |
| `npm run build` | Create an optimized production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | Run Oxlint against the project. |

Before deploying, run:

```bash
npm run lint
npm run build
```

## Project Structure

```text
SkyCast---Weather-dashboard/
├── public/
│   ├── favicon.svg              # Browser and PWA icon
│   ├── icons.svg                # Shared icon assets
│   ├── manifest.webmanifest     # PWA metadata
│   └── sw.js                    # Service worker registration target
├── src/
│   ├── assets/                  # Bundled image and starter assets
│   ├── App.jsx                  # Application root component
│   ├── App.css                  # App-level styles
│   ├── index.css                # Global styles and Tailwind layers
│   ├── main.jsx                 # React entrypoint and service worker setup
│   └── weather-dashboard.jsx    # Dashboard UI, API calls, and weather logic
├── index.html                   # HTML shell and PWA links
├── package.json                 # Scripts and dependencies
├── postcss.config.js            # PostCSS configuration
├── tailwind.config.js           # Tailwind configuration
└── vite.config.js               # Vite configuration
```

## Data Sources

SkyCast uses the free [Open-Meteo API](https://open-meteo.com/):

- `https://geocoding-api.open-meteo.com/v1/search` finds matching cities.
- `https://api.open-meteo.com/v1/forecast` returns current, hourly, and daily weather data.

No API key or environment variables are required. Weather requests are made directly from the browser, so the app needs network access and depends on Open-Meteo availability. Temperatures are shown in Celsius and wind speed uses the units returned by the API.

## Deployment

The app is a static Vite site and can be deployed to Vercel, Netlify, GitHub Pages, or any static hosting provider.

Use these settings for most providers:

```text
Build command: npm run build
Output directory: dist
Install command: npm install
```

For GitHub Pages or another host served from a subpath, configure the Vite `base` option in `vite.config.js` to match that subpath before building.

## Browser Support

The dashboard requires a modern browser with support for `fetch`, `AbortController`, CSS backdrop filters, and service workers. The service worker is registered automatically when the browser supports it.

## License

No license has been specified for this repository yet.
