const GEO_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

const $ = (id) => document.getElementById(id);

let currentForecast = null;
let currentLocationName = "";
let activeTab = "temp";
let selectedDayIndex = 0;

function notifyError(title, text) {
  if (typeof Swal !== "undefined") {
    Swal.fire({
      icon: "error",
      title,
      text,
      background: "#212529",
      color: "#f8f9fa"
    });
  }
}

function weatherCodeToLabel(code) {
  const map = {
    0: "Soleado",
    1: "Mayormente soleado",
    2: "Parcialmente nublado",
    3: "Nublado",
    45: "Neblina",
    48: "Niebla",
    51: "Llovizna ligera",
    53: "Llovizna moderada",
    55: "Llovizna densa",
    61: "Lluvia débil",
    63: "Lluvia moderada",
    65: "Lluvia fuerte",
    80: "Chubascos ligeros",
    81: "Chubascos moderados",
    95: "Tormenta eléctrica"
  };
  return map[code] || "Condición variable";
}

function formatDayShort(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("es-MX", { weekday: "short" }).replace(".", "");
}

function formatCurrentDayTime(isoDateTime) {
  const dateObj = isoDateTime ? new Date(isoDateTime) : new Date();
  if (Number.isNaN(dateObj.getTime())) return "";
  const weekday = dateObj.toLocaleDateString("es-MX", { weekday: "long" });
  const time = dateObj.toLocaleTimeString("es-MX", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  });
  return `${weekday}, ${time}`;
}

function formatHourShort(isoDateTime) {
  const hourPart = isoDateTime.split("T")[1]?.slice(0, 5) || "";
  const [h] = hourPart.split(":").map(Number);
  if (!Number.isFinite(h)) return hourPart;
  const suffix = h >= 12 ? "p.m." : "a.m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

function renderHourlyCards(hourly, daily) {
  const times = hourly?.time || [];
  const temps = hourly?.temperature_2m || [];
  const precip = hourly?.precipitation_probability || [];
  const wind = hourly?.wind_speed_10m || [];
  const codes = hourly?.weather_code || [];

  const targetDate = daily?.time?.[selectedDayIndex];
  let indices = times
    .map((t, idx) => ({ t, idx }))
    .filter(({ t }) => (targetDate ? t.startsWith(targetDate) : true))
    .map(({ idx }) => idx);

  if (selectedDayIndex === 0) {
    const now = new Date();
    const upcoming = indices.filter((idx) => new Date(times[idx]) >= now);
    indices = upcoming.length >= 4 ? upcoming.slice(0, 8) : indices.slice(0, 8);
  } else {
    indices = indices.filter((_, i) => i % 3 === 0).slice(0, 8);
  }

  return `
    <div class="row row-cols-2 row-cols-sm-4 row-cols-lg-8 g-2 mb-4">
      ${indices
        .map((idx) => {
          let mainValue = `${Math.round(temps[idx])}°C`;
          let subValue = `${precip[idx] ?? 0}% prob. lluvia`;

          if (activeTab === "precip") {
            mainValue = `${precip[idx] ?? 0}%`;
            subValue = `${Math.round(temps[idx])}°C · ${Math.round(wind[idx] ?? 0)} km/h`;
          } else if (activeTab === "wind") {
            mainValue = `${Math.round(wind[idx] ?? 0)} km/h`;
            subValue = `${Math.round(temps[idx])}°C · ${precip[idx] ?? 0}% prob.`;
          }

          return `
            <div class="col">
              <div class="card bg-black border-secondary text-center h-100">
                <div class="card-body p-2">
                  <div class="small text-secondary">${formatHourShort(times[idx])}</div>
                  <div class="fw-bold text-info my-1">${mainValue}</div>
                  <div class="small text-light">${weatherCodeToLabel(codes[idx])}</div>
                  <div class="small text-secondary">${subValue}</div>
                </div>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderDailyCards(daily) {
  const days = daily?.time || [];
  const maxT = daily?.temperature_2m_max || [];
  const minT = daily?.temperature_2m_min || [];
  const codes = daily?.weather_code || [];

  return `
    <div class="row row-cols-2 row-cols-sm-4 row-cols-lg-7 g-2">
      ${days
        .slice(0, 7)
        .map((day, i) => {
          const isSelected = i === selectedDayIndex;
          return `
            <div class="col">
              <button
                type="button"
                data-day-index="${i}"
                class="btn w-100 h-100 p-2 text-center bg-black ${
                  isSelected ? "border-info text-info" : "border-secondary text-light"
                }"
              >
                <div class="fw-semibold text-capitalize small">${formatDayShort(day)}</div>
                <div class="small text-secondary my-1">${weatherCodeToLabel(codes[i])}</div>
                <div class="small">
                  <strong class="text-light">${Math.round(maxT[i])}°</strong>
                  <span class="text-secondary"> / ${Math.round(minT[i])}°</span>
                </div>
              </button>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderWeather() {
  const container = $("resultado");
  if (!container || !currentForecast) return;

  const cur = currentForecast.current_weather || {};
  const hourly = currentForecast.hourly || {};
  const daily = currentForecast.daily || {};

  const curTime = cur.time || "";
  const nowIdx = Math.max(
    0,
    (hourly.time || []).findIndex((t) => t.startsWith(curTime.slice(0, 13)))
  );

  const tempNow = cur.temperature ?? hourly.temperature_2m?.[nowIdx] ?? 0;
  const codeNow = cur.weathercode ?? hourly.weather_code?.[nowIdx] ?? 0;
  const windNow = cur.windspeed ?? hourly.wind_speed_10m?.[nowIdx] ?? 0;
  const humidityNow = hourly.relative_humidity_2m?.[nowIdx] ?? 0;
  const precipProb = hourly.precipitation_probability?.[nowIdx] ?? 0;

  const conditionText = weatherCodeToLabel(codeNow);
  const dayTimeText = formatCurrentDayTime(curTime);
  const selectedDayLabel =
    selectedDayIndex === 0
      ? "Pronóstico por horas (hoy)"
      : `Pronóstico por horas (${formatDayShort(daily.time?.[selectedDayIndex] || "")})`;

  container.innerHTML = `
    <div class="card bg-dark border-secondary">
      <div class="card-body">
        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
          <div>
            <span class="badge text-bg-info mb-1">Ubicación</span>
            <h2 class="h5 text-light mb-0">${currentLocationName}</h2>
          </div>
          <div class="text-sm-end small">
            <div class="fw-semibold text-light">Clima</div>
            <div class="text-secondary text-capitalize">${dayTimeText}</div>
            <div class="text-info">${conditionText}</div>
          </div>
        </div>

        <div class="row g-3 align-items-center mb-4">
          <div class="col-md-5 d-flex align-items-center gap-3">
            <div class="display-5 fw-bold text-info mb-0">${Math.round(tempNow)}°C</div>
            <div class="small text-secondary">
              <div>Prob. de precipitaciones: <strong class="text-light">${precipProb}%</strong></div>
              <div>Humedad: <strong class="text-light">${humidityNow}%</strong></div>
              <div>Viento: <strong class="text-light">${Math.round(windNow)} km/h</strong></div>
            </div>
          </div>

          <div class="col-md-7">
            <ul class="nav nav-tabs border-secondary justify-content-md-end">
              <li class="nav-item">
                <button
                  type="button"
                  class="nav-link ${activeTab === "temp" ? "active text-info" : "text-secondary"}"
                  data-tab="temp"
                >
                  Temperatura
                </button>
              </li>
              <li class="nav-item">
                <button
                  type="button"
                  class="nav-link ${activeTab === "precip" ? "active text-info" : "text-secondary"}"
                  data-tab="precip"
                >
                  Precipitaciones
                </button>
              </li>
              <li class="nav-item">
                <button
                  type="button"
                  class="nav-link ${activeTab === "wind" ? "active text-info" : "text-secondary"}"
                  data-tab="wind"
                >
                  Viento
                </button>
              </li>
            </ul>
          </div>
        </div>

        <h3 class="h6 text-secondary mb-2">${selectedDayLabel}</h3>
        ${renderHourlyCards(hourly, daily)}

        <h3 class="h6 text-secondary mb-2">Pronóstico por días (selecciona un día)</h3>
        ${renderDailyCards(daily)}
      </div>
    </div>
  `;

  container.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      renderWeather();
    });
  });

  container.querySelectorAll("[data-day-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedDayIndex = Number(btn.dataset.dayIndex) || 0;
      renderWeather();
    });
  });
}

async function consultarClima(queryText) {
  const query = (queryText || $("ciudadInput")?.value || "").trim();
  if (!query) {
    notifyError("Campo vacío", "Escribe el nombre de una ciudad o municipio.");
    return;
  }

  const container = $("resultado");
  if (container) {
    container.innerHTML = `
      <div class="text-center py-4 text-info">
        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
        Consultando clima para "${query}"...
      </div>
    `;
  }

  try {
    const geoParams = new URLSearchParams({
      name: query,
      count: "1",
      language: "es",
      format: "json"
    });

    const geoRes = await fetch(`${GEO_API}?${geoParams.toString()}`);
    if (!geoRes.ok) {
      throw new Error(`Error de geocodificación (HTTP ${geoRes.status})`);
    }

    const geoData = await geoRes.json();
    const place = geoData?.results?.[0];

    if (!place || !Number.isFinite(Number(place.latitude)) || !Number.isFinite(Number(place.longitude))) {
      throw new Error(`No se encontró la ubicación "${query}".`);
    }

    currentLocationName = `${place.name}${place.admin1 ? `, ${place.admin1}` : ""}`;
    selectedDayIndex = 0;

    const weatherParams = new URLSearchParams({
      latitude: String(place.latitude),
      longitude: String(place.longitude),
      current_weather: "true",
      hourly: "temperature_2m,relative_humidity_2m,precipitation_probability,wind_speed_10m,weather_code",
      daily: "weather_code,temperature_2m_max,temperature_2m_min",
      timezone: "auto"
    });

    const wRes = await fetch(`${WEATHER_API}?${weatherParams.toString()}`);
    if (!wRes.ok) {
      const errBody = await wRes.json().catch(() => ({}));
      throw new Error(errBody.reason || `Error al obtener pronóstico (HTTP ${wRes.status})`);
    }

    currentForecast = await wRes.json();
    renderWeather();
  } catch (err) {
    console.error(err);
    if (container) container.innerHTML = "";
    notifyError("Error de clima", err.message);
  }
}

$("btnBuscarClima")?.addEventListener("click", () => consultarClima());
$("ciudadInput")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    consultarClima();
  }
});

window.addEventListener("DOMContentLoaded", () => consultarClima("Tecámac"));