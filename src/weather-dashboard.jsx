import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Search,
  Sun,
  Moon,
  Cloud,
  CloudRain,
  CloudSnow,
  CloudDrizzle,
  CloudLightning,
  CloudFog,
  Wind,
  Droplets,
  Gauge,
  Loader2,
  AlertTriangle,
  MapPin,
  Sunrise,
  Sunset,
  X,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Static reference data
// ---------------------------------------------------------------------------

const QUICK_PICKS = [
  { name: "Mumbai", country: "India", latitude: 19.076, longitude: 72.8777 },
  { name: "New Delhi", country: "India", latitude: 28.6139, longitude: 77.209 },
  { name: "Bengaluru", country: "India", latitude: 12.9716, longitude: 77.5946 },
  { name: "Kolkata", country: "India", latitude: 22.5726, longitude: 88.3639 },
  { name: "Chennai", country: "India", latitude: 13.0827, longitude: 80.2707 },
  { name: "Hyderabad", country: "India", latitude: 17.385, longitude: 78.4867 },
];

// WMO weather codes -> human label + visual group
const WMO = {
  0: { label: "Clear sky", group: "clear" },
  1: { label: "Mainly clear", group: "clear" },
  2: { label: "Partly cloudy", group: "cloudy" },
  3: { label: "Overcast", group: "cloudy" },
  45: { label: "Fog", group: "fog" },
  48: { label: "Depositing rime fog", group: "fog" },
  51: { label: "Light drizzle", group: "drizzle" },
  53: { label: "Drizzle", group: "drizzle" },
  55: { label: "Dense drizzle", group: "drizzle" },
  56: { label: "Freezing drizzle", group: "drizzle" },
  57: { label: "Dense freezing drizzle", group: "drizzle" },
  61: { label: "Slight rain", group: "rain" },
  63: { label: "Rain", group: "rain" },
  65: { label: "Heavy rain", group: "rain" },
  66: { label: "Freezing rain", group: "rain" },
  67: { label: "Heavy freezing rain", group: "rain" },
  71: { label: "Slight snow", group: "snow" },
  73: { label: "Snow fall", group: "snow" },
  75: { label: "Heavy snow", group: "snow" },
  77: { label: "Snow grains", group: "snow" },
  80: { label: "Slight rain showers", group: "rain" },
  81: { label: "Rain showers", group: "rain" },
  82: { label: "Violent rain showers", group: "rain" },
  85: { label: "Slight snow showers", group: "snow" },
  86: { label: "Heavy snow showers", group: "snow" },
  95: { label: "Thunderstorm", group: "thunder" },
  96: { label: "Thunderstorm, slight hail", group: "thunder" },
  99: { label: "Thunderstorm, heavy hail", group: "thunder" },
};

const SKY = {
  clear_day: { grad: "linear-gradient(135deg, #FFC773 0%, #F2986B 28%, #4E8FBF 70%, #235B8C 100%)", ink: "#132436" },
  clear_night: { grad: "linear-gradient(135deg, #1B2A4C 0%, #101A33 55%, #0A1224 100%)", ink: "#EAF0FB" },
  cloudy_day: { grad: "linear-gradient(135deg, #90A2B8 0%, #62758C 55%, #465A70 100%)", ink: "#111A24" },
  cloudy_night: { grad: "linear-gradient(135deg, #33415A 0%, #1E293D 55%, #121826 100%)", ink: "#EAF0FB" },
  fog_day: { grad: "linear-gradient(135deg, #B7C0C7 0%, #8B959D 100%)", ink: "#141a1e" },
  fog_night: { grad: "linear-gradient(135deg, #4A535B 0%, #262D33 100%)", ink: "#EAF0FB" },
  drizzle_day: { grad: "linear-gradient(135deg, #6E93BE 0%, #3E5F86 55%, #223B58 100%)", ink: "#0d1620" },
  drizzle_night: { grad: "linear-gradient(135deg, #26374F 0%, #16233A 100%)", ink: "#EAF0FB" },
  rain_day: { grad: "linear-gradient(135deg, #5E82AC 0%, #345075 55%, #1D3350 100%)", ink: "#0d1620" },
  rain_night: { grad: "linear-gradient(135deg, #202F49 0%, #121D30 100%)", ink: "#EAF0FB" },
  snow_day: { grad: "linear-gradient(135deg, #E4ECF3 0%, #C2D0DE 55%, #9FB1C4 100%)", ink: "#101a24" },
  snow_night: { grad: "linear-gradient(135deg, #3E4B60 0%, #262F42 100%)", ink: "#EAF0FB" },
  thunder_day: { grad: "linear-gradient(135deg, #4D4470 0%, #33294F 55%, #1B1530 100%)", ink: "#EAF0FB" },
  thunder_night: { grad: "linear-gradient(135deg, #2B2444 0%, #16111F 100%)", ink: "#EAF0FB" },
};

function skyKey(group, isDay) {
  const key = `${group}_${isDay ? "day" : "night"}`;
  return SKY[key] ? key : "cloudy_day";
}

function WeatherIcon({ code, isDay, size = 28, style }) {
  const group = (WMO[code] || { group: "cloudy" }).group;
  const common = { size, style };
  if (group === "clear") return isDay ? <Sun {...common} /> : <Moon {...common} />;
  if (group === "cloudy") return <Cloud {...common} />;
  if (group === "fog") return <CloudFog {...common} />;
  if (group === "drizzle") return <CloudDrizzle {...common} />;
  if (group === "rain") return <CloudRain {...common} />;
  if (group === "snow") return <CloudSnow {...common} />;
  if (group === "thunder") return <CloudLightning {...common} />;
  return <Cloud {...common} />;
}

function compass(deg) {
  const dirs = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  return dirs[Math.round(deg / 22.5) % 16];
}

function fmtTime(iso, timezone) {
  try {
    return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: timezone });
  } catch {
    return "--:--";
  }
}

function fmtHour(iso, timezone) {
  try {
    return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", timeZone: timezone });
  } catch {
    return "--";
  }
}

function fmtWeekday(iso) {
  try {
    // date-only strings from the API — construct as UTC to avoid off-by-one day shifts
    return new Date(iso + "T00:00:00").toLocaleDateString("en-US", { weekday: "short" });
  } catch {
    return "--";
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function WeatherDashboard() {
  const [query, setQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [selected, setSelected] = useState(QUICK_PICKS[1]);
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [darkMode, setDarkMode] = useState(true);

  const abortRef = useRef(null);

  const fetchWeather = useCallback(async (loc) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);

    const params = new URLSearchParams({
      latitude: loc.latitude,
      longitude: loc.longitude,
      current: [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "precipitation",
        "weather_code",
        "wind_speed_10m",
        "wind_direction_10m",
        "surface_pressure",
        "is_day",
      ].join(","),
      hourly: "temperature_2m,weather_code",
      daily: [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_probability_max",
        "uv_index_max",
        "sunrise",
        "sunset",
      ].join(","),
      timezone: "auto",
      forecast_days: "7",
    });

    try {
      const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`Weather service responded with status ${res.status}`);
      }
      const data = await res.json();
      if (!data || !data.current || !data.hourly || !data.daily) {
        throw new Error("Weather service returned an incomplete response.");
      }
      setWeather(data);
      setUpdatedAt(new Date());
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Couldn't load weather data. Please try again.");
    } finally {
      if (abortRef.current === controller) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather(selected);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectLocation = (loc) => {
    setSelected(loc);
    setSearchResults([]);
    setQuery("");
    fetchWeather(loc);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearchLoading(true);
    setError(null);
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`
      );
      if (!res.ok) {
        throw new Error(`Location search failed with status ${res.status}`);
      }
      const data = await res.json();
      const results = data && Array.isArray(data.results) ? data.results : [];
      if (results.length === 0) {
        setError(`No results found for "${q}". Try a different spelling.`);
      } else if (results.length === 1) {
        selectLocation(results[0]);
      } else {
        setSearchResults(results);
      }
    } catch (err) {
      setError(err.message || "Couldn't reach the location search service.");
    } finally {
      setSearchLoading(false);
    }
  };

  const group = weather ? (WMO[weather.current.weather_code] || { group: "cloudy", label: "Unknown" }) : null;
  const isDay = weather ? !!weather.current.is_day : true;
  const sky = weather ? SKY[skyKey(group.group, isDay)] : SKY.cloudy_day;

  // next 12 hours starting from "now" in the location's timezone
  const hourlySlice = useMemo(() => {
    if (!weather) return [];
    const times = weather.hourly.time;
    const nowIso = weather.current.time;
    let startIdx = times.findIndex((t) => t >= nowIso);
    if (startIdx === -1) startIdx = 0;
    return times.slice(startIdx, startIdx + 12).map((t, i) => ({
      time: t,
      temp: weather.hourly.temperature_2m[startIdx + i],
      code: weather.hourly.weather_code[startIdx + i],
    }));
  }, [weather]);

  const rainDrops = useMemo(
    () => Array.from({ length: 22 }, () => ({ left: Math.random() * 100, delay: Math.random() * 2, dur: 0.6 + Math.random() * 0.5 })),
    [weather?.current?.time, group?.group]
  );
  const snowFlakes = useMemo(
    () => Array.from({ length: 18 }, () => ({ left: Math.random() * 100, delay: Math.random() * 4, dur: 4 + Math.random() * 3, size: 3 + Math.random() * 3 })),
    [weather?.current?.time, group?.group]
  );
  const stars = useMemo(
    () => Array.from({ length: 40 }, () => ({ left: Math.random() * 100, top: Math.random() * 70, delay: Math.random() * 3, size: 0.5 + Math.random() * 1.3 })),
    []
  );

  return (
    <div
      style={{
        minHeight: "100%",
        width: "100%",
        fontFamily: "'Inter', sans-serif",
        background: darkMode ? "#0B1220" : "#F3F6FA",
        color: darkMode ? "#EAF0FB" : "#182336",
        transition: "background 0.6s ease",
      }}
      className={`p-4 sm:p-6 ${darkMode ? "" : "wx-light"}`}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        .wx-display { font-family: 'Space Grotesk', sans-serif; }
        .wx-mono { font-family: 'JetBrains Mono', monospace; }
        .wx-scroll::-webkit-scrollbar { height: 6px; }
        .wx-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.25); border-radius: 4px; }
        .wx-drop { position: absolute; top: -10%; width: 2px; height: 14px; background: linear-gradient(to bottom, rgba(255,255,255,0), rgba(255,255,255,0.55)); animation-name: wx-fall; animation-timing-function: linear; animation-iteration-count: infinite; }
        @keyframes wx-fall { from { transform: translateY(-10%); opacity: 0.9; } to { transform: translateY(220%); opacity: 0.2; } }
        .wx-flake { position: absolute; top: -6%; border-radius: 50%; background: rgba(255,255,255,0.85); animation-name: wx-drift; animation-timing-function: linear; animation-iteration-count: infinite; }
        @keyframes wx-drift { 0% { transform: translate(0, -6%); opacity: 0.9; } 100% { transform: translate(12px, 220%); opacity: 0.15; } }
        .wx-star { position: absolute; border-radius: 50%; background: #fff; animation-name: wx-twinkle; animation-timing-function: ease-in-out; animation-iteration-count: infinite; }
        @keyframes wx-twinkle { 0%, 100% { opacity: 0.25; } 50% { opacity: 0.95; } }
        .wx-flash { position: absolute; inset: 0; background: rgba(255,255,255,0.55); opacity: 0; animation: wx-strike 6s ease-in-out infinite; }
        @keyframes wx-strike { 0%, 92%, 100% { opacity: 0; } 93% { opacity: 0.7; } 94% { opacity: 0; } 95% { opacity: 0.5; } 96% { opacity: 0; } }
        .wx-card { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.09); backdrop-filter: blur(6px); }
        .wx-chip { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.12); }
        .wx-chip:hover { background: rgba(255,255,255,0.12); }
        .wx-input::placeholder { color: rgba(234,240,251,0.4); }
        .wx-light .wx-card { background: rgba(255,255,255,0.82) !important; border-color: rgba(24,35,54,0.12) !important; }
        .wx-light .wx-chip { background: rgba(255,255,255,0.72); border-color: rgba(24,35,54,0.16) !important; color: #536176 !important; }
        .wx-light .wx-chip:hover { background: rgba(255,255,255,1); }
        .wx-light .wx-input { background: rgba(255,255,255,0.9) !important; border-color: rgba(24,35,54,0.18) !important; color: #182336 !important; }
        .wx-light .wx-input::placeholder { color: rgba(24,35,54,0.45); }
        .wx-light .wx-mono { color: #536176 !important; }
      `}</style>

      <div style={{ maxWidth: "980px", margin: "0 auto" }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div
              className="wx-display"
              style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "0.06em" }}
            >
              SkyCast
            </div>
            <span
              className="wx-mono"
              style={{ fontSize: "10px", color: "rgba(234,240,251,0.45)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "999px", padding: "2px 8px" }}
            >
              LIVE READOUT
            </span>
          </div>
          <div className="flex items-center gap-3">
            {updatedAt && (
              <div className="wx-mono" style={{ fontSize: "11px", color: "rgba(234,240,251,0.45)" }}>
                updated {updatedAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </div>
            )}
            <button
              type="button"
              onClick={() => setDarkMode((current) => !current)}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              style={{
                width: "36px",
                height: "36px",
                display: "grid",
                placeItems: "center",
                borderRadius: "10px",
                border: darkMode ? "1px solid rgba(255,255,255,0.16)" : "1px solid rgba(24,35,54,0.16)",
                background: darkMode ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.82)",
                color: darkMode ? "#FFD166" : "#3E7BC4",
                cursor: "pointer",
              }}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>
          </div>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2 mb-3">
          <div style={{ position: "relative", flex: 1 }}>
            <Search size={16} style={{ position: "absolute", left: "14px", top: "50%", transform: "translateY(-50%)", color: "rgba(234,240,251,0.45)" }} />
            <input
              className="wx-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for a city..."
              style={{
                width: "100%",
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.14)",
                borderRadius: "12px",
                padding: "12px 14px 12px 40px",
                color: "#EAF0FB",
                fontSize: "14px",
                outline: "none",
              }}
            />
          </div>
          <button
            type="submit"
            disabled={searchLoading}
            className="wx-display"
            style={{
              background: "#3E7BC4",
              border: "none",
              borderRadius: "12px",
              padding: "0 20px",
              color: "#fff",
              fontWeight: 600,
              fontSize: "14px",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              cursor: searchLoading ? "default" : "pointer",
              opacity: searchLoading ? 0.7 : 1,
            }}
          >
            {searchLoading ? <Loader2 size={16} className="wx-spin" style={{ animation: "spin 0.9s linear infinite" }} /> : null}
            Search
          </button>
        </form>

        {/* Disambiguation results */}
        {searchResults.length > 0 && (
          <div className="wx-card" style={{ borderRadius: "12px", padding: "8px", marginBottom: "16px" }}>
            {searchResults.map((r, i) => (
              <button
                key={`${r.latitude}-${r.longitude}-${i}`}
                onClick={() => selectLocation(r)}
                style={{
                  width: "100%",
                  textAlign: "left",
                  background: "transparent",
                  border: "none",
                  color: "#EAF0FB",
                  padding: "10px 10px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  fontSize: "13px",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255,255,255,0.08)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
              >
                <MapPin size={14} style={{ opacity: 0.6, flexShrink: 0 }} />
                <span>
                  {r.name}
                  {r.admin1 ? `, ${r.admin1}` : ""}
                  <span style={{ color: "rgba(234,240,251,0.5)" }}> — {r.country}</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Quick picks */}
        <div className="flex gap-2 flex-wrap mb-6">
          {QUICK_PICKS.map((c) => (
            <button
              key={c.name}
              onClick={() => selectLocation(c)}
              className="wx-chip wx-mono"
              style={{
                borderRadius: "999px",
                padding: "6px 12px",
                fontSize: "11px",
                color: selected?.name === c.name ? "#EAF0FB" : "rgba(234,240,251,0.65)",
                cursor: "pointer",
                border: selected?.name === c.name ? "1px solid rgba(255,255,255,0.4)" : "1px solid rgba(255,255,255,0.12)",
              }}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Error banner */}
        {error && (
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
              background: "rgba(220,80,70,0.12)",
              border: "1px solid rgba(220,80,70,0.4)",
              borderRadius: "12px",
              padding: "12px 14px",
              marginBottom: "20px",
              fontSize: "13px",
            }}
          >
            <AlertTriangle size={16} style={{ color: "#E58A80", flexShrink: 0, marginTop: "1px" }} />
            <div style={{ flex: 1 }}>{error}</div>
            <button
              onClick={() => setError(null)}
              style={{ background: "transparent", border: "none", color: "rgba(234,240,251,0.6)", cursor: "pointer" }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Loading skeleton */}
        {loading && (
          <div className="wx-card" style={{ borderRadius: "20px", padding: "40px", marginBottom: "20px", textAlign: "center" }}>
            <Loader2 size={26} style={{ animation: "spin 0.9s linear infinite", opacity: 0.7 }} />
            <div className="wx-mono" style={{ marginTop: "10px", fontSize: "12px", color: "rgba(234,240,251,0.55)" }}>
              fetching live conditions…
            </div>
          </div>
        )}

        {/* Hero */}
        {!loading && weather && (
          <>
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                borderRadius: "24px",
                padding: "32px",
                background: sky.grad,
                color: sky.ink,
                marginBottom: "20px",
                boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
              }}
            >
              {group.group === "rain" || group.group === "drizzle" ? (
                <div style={{ position: "absolute", inset: 0, overflow: "hidden", opacity: 0.7 }}>
                  {rainDrops.map((d, i) => (
                    <span key={i} className="wx-drop" style={{ left: `${d.left}%`, animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }} />
                  ))}
                </div>
              ) : null}
              {group.group === "snow" ? (
                <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
                  {snowFlakes.map((f, i) => (
                    <span key={i} className="wx-flake" style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s` }} />
                  ))}
                </div>
              ) : null}
              {!isDay && (group.group === "clear" || group.group === "cloudy") ? (
                <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
                  {stars.map((s, i) => (
                    <span key={i} className="wx-star" style={{ left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, animationDuration: "2.4s", animationDelay: `${s.delay}s` }} />
                  ))}
                </div>
              ) : null}
              {group.group === "thunder" ? <div className="wx-flash" /> : null}

              <div style={{ position: "relative", zIndex: 1 }}>
                <div className="flex items-start justify-between flex-wrap gap-4">
                  <div>
                    <div className="flex items-center gap-2" style={{ opacity: 0.85, fontSize: "13px", marginBottom: "4px" }}>
                      <MapPin size={14} />
                      {selected?.name}
                      {selected?.admin1 ? `, ${selected.admin1}` : ""}
                      {selected?.country ? ` · ${selected.country}` : ""}
                    </div>
                    <div className="wx-display flex items-start" style={{ fontSize: "72px", fontWeight: 700, lineHeight: 1 }}>
                      {Math.round(weather.current.temperature_2m)}
                      <span style={{ fontSize: "28px", marginTop: "8px" }}>°{weather.current_units?.temperature_2m === "°F" ? "F" : "C"}</span>
                    </div>
                    <div style={{ fontSize: "15px", marginTop: "6px", fontWeight: 500 }}>{group.label}</div>
                    <div className="wx-mono" style={{ fontSize: "12px", opacity: 0.75, marginTop: "2px" }}>
                      feels like {Math.round(weather.current.apparent_temperature)}°
                    </div>
                  </div>
                  <WeatherIcon code={weather.current.weather_code} isDay={isDay} size={72} style={{ opacity: 0.9 }} />
                </div>

                <div className="flex gap-6 flex-wrap" style={{ marginTop: "24px", fontSize: "12px" }}>
                  <div className="flex items-center gap-2">
                    <Sunrise size={15} />
                    <span className="wx-mono">{fmtTime(weather.daily.sunrise[0], weather.timezone)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sunset size={15} />
                    <span className="wx-mono">{fmtTime(weather.daily.sunset[0], weather.timezone)}</span>
                  </div>
                  <div className="wx-mono" style={{ opacity: 0.75 }}>
                    local time {fmtTime(weather.current.time, weather.timezone)}
                  </div>
                </div>
              </div>
            </div>

            {/* Metric cards */}
            <div className="grid gap-3 mb-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))" }}>
              <MetricCard icon={<Droplets size={16} />} label="Humidity" value={`${weather.current.relative_humidity_2m}%`} />
              <MetricCard
                icon={<Wind size={16} />}
                label="Wind"
                value={`${Math.round(weather.current.wind_speed_10m)} ${weather.current_units?.wind_speed_10m || "km/h"}`}
                sub={compass(weather.current.wind_direction_10m)}
              />
              <MetricCard icon={<Gauge size={16} />} label="Pressure" value={`${Math.round(weather.current.surface_pressure)} hPa`} />
              <MetricCard icon={<CloudRain size={16} />} label="Precip. chance" value={`${weather.daily.precipitation_probability_max[0] ?? 0}%`} />
              <MetricCard icon={<Sun size={16} />} label="UV index" value={`${Math.round(weather.daily.uv_index_max[0] ?? 0)}`} />
            </div>

            {/* Hourly */}
            <div className="wx-mono" style={{ fontSize: "11px", color: "rgba(234,240,251,0.5)", marginBottom: "8px", letterSpacing: "0.05em" }}>
              NEXT 12 HOURS
            </div>
            <div className="wx-scroll flex gap-3 mb-6" style={{ overflowX: "auto", paddingBottom: "6px" }}>
              {hourlySlice.map((h, i) => (
                <div
                  key={h.time}
                  className="wx-card"
                  style={{
                    minWidth: "68px",
                    borderRadius: "14px",
                    padding: "12px 8px",
                    textAlign: "center",
                    flexShrink: 0,
                  }}
                >
                  <div className="wx-mono" style={{ fontSize: "11px", opacity: 0.6, marginBottom: "6px" }}>
                    {i === 0 ? "Now" : fmtHour(h.time, weather.timezone)}
                  </div>
                  <WeatherIcon code={h.code} isDay={true} size={20} style={{ margin: "0 auto", display: "block" }} />
                  <div className="wx-display" style={{ fontSize: "15px", fontWeight: 600, marginTop: "6px" }}>
                    {Math.round(h.temp)}°
                  </div>
                </div>
              ))}
            </div>

            {/* Daily */}
            <div className="wx-mono" style={{ fontSize: "11px", color: "rgba(234,240,251,0.5)", marginBottom: "8px", letterSpacing: "0.05em" }}>
              7-DAY OUTLOOK
            </div>
            <div className="wx-card" style={{ borderRadius: "16px", padding: "6px", marginBottom: "10px" }}>
              {weather.daily.time.map((t, i) => {
                const dCode = weather.daily.weather_code[i];
                const min = weather.daily.temperature_2m_min[i];
                const max = weather.daily.temperature_2m_max[i];
                const globalMin = Math.min(...weather.daily.temperature_2m_min);
                const globalMax = Math.max(...weather.daily.temperature_2m_max);
                const span = Math.max(globalMax - globalMin, 1);
                const leftPct = ((min - globalMin) / span) * 100;
                const widthPct = Math.max(((max - min) / span) * 100, 6);
                return (
                  <div
                    key={t}
                    className="flex items-center gap-3"
                    style={{ padding: "10px 12px", borderBottom: i < weather.daily.time.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none" }}
                  >
                    <div style={{ width: "44px", fontSize: "13px", fontWeight: 500 }}>{i === 0 ? "Today" : fmtWeekday(t)}</div>
                    <WeatherIcon code={dCode} isDay={true} size={18} />
                    <div className="wx-mono" style={{ width: "30px", fontSize: "12px", opacity: 0.6, textAlign: "right" }}>
                      {Math.round(min)}°
                    </div>
                    <div style={{ flex: 1, height: "5px", background: "rgba(255,255,255,0.1)", borderRadius: "999px", position: "relative" }}>
                      <div
                        style={{
                          position: "absolute",
                          left: `${leftPct}%`,
                          width: `${widthPct}%`,
                          height: "100%",
                          borderRadius: "999px",
                          background: "linear-gradient(90deg, #4FA8D8, #F2986B)",
                        }}
                      />
                    </div>
                    <div className="wx-mono" style={{ width: "30px", fontSize: "12px", fontWeight: 600 }}>
                      {Math.round(max)}°
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div style={{ textAlign: "center", fontSize: "11px", color: "rgba(234,240,251,0.35)", margin: "20px 0 8px" }}>
          Data from Open-Meteo · updates on each search
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function MetricCard({ icon, label, value, sub }) {
  return (
    <div className="wx-card" style={{ borderRadius: "14px", padding: "14px" }}>
      <div className="flex items-center gap-2" style={{ opacity: 0.6, fontSize: "11px", marginBottom: "8px" }}>
        {icon}
        <span className="wx-mono">{label.toUpperCase()}</span>
      </div>
      <div className="wx-display" style={{ fontSize: "20px", fontWeight: 600 }}>
        {value}
      </div>
      {sub && (
        <div className="wx-mono" style={{ fontSize: "11px", opacity: 0.5, marginTop: "2px" }}>
          {sub}
        </div>
      )}
    </div>
  );
}
