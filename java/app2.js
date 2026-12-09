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

function weatherCodeToEmoji(code) {
  if (code === 0 || code === 1) return "☀️";
  if (code === 2 || code === 3) return "⛅";
  if (code === 45 || code === 48) return "🌫️";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "🌧️";
  if (code >= 95) return "⛈️";
  return "🌤️";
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

function renderSelectedDayHourly(hourly, daily) {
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
    if (upcoming.length >= 4) {
      indices = upcoming.slice(0, 8);
    } else {
      indices = indices.slice(0, 8);
    }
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
              <div class="p-2 rounded bg-black border border-secondary text-center h-100">
                <div class="small text-secondary">${formatHourShort(times[idx])}</div>
                <div class="fs-5 my-1">${weatherCodeToEmoji(codes[idx])}</div>
                <div class="fw-bold text-info small">${mainValue}</div>
                <div class="small text-secondary" style="font-size: 0.72rem;">${subValue}</div>
              </div>
            </div>
          `;
        })
        .join("")}
    </div>
  `;
}

function renderDailyForecast(daily) {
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
                class="w-100 p-2 rounded text-center h-100 btn ${
                  isSelected ? "btn-outline-info bg-black border-info" : "btn-outline-secondary bg-black"
                }"
              >
                <div class="fw-semibold text-light text-capitalize small">${formatDayShort(day)}</div>
                <div class="fs-4 my-1">${weatherCodeToEmoji(codes[i])}</div>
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

function renderWeatherPanel() {
  const panel = $("climaPanel");
  if (!panel || !currentForecast) return;

  const cur = currentForecast.current || {};
  const hourly = currentForecast.hourly || {};
  const daily = currentForecast.daily || {};

  const nowIdx = Math.max(
    0,
    (hourly.time || []).findIndex((t) => t.startsWith((cur.time || "").slice(0, 13)))
  );
  const precipProb = hourly.precipitation_probability?.[nowIdx] ?? 0;
  const conditionText = weatherCodeToLabel(cur.weather_code);
  const dayTimeText = formatCurrentDayTime(cur.time);
  const selectedDayLabel =
    selectedDayIndex === 0
      ? "Pronóstico por horas (hoy)"
      : `Pronóstico del día (${formatDayShort(daily.time?.[selectedDayIndex] || "")})`;

  panel.innerHTML = `
    <div class="card-body p-4">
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
          <div class="fs-1">${weatherCodeToEmoji(cur.weather_code)}</div>
          <div>
            <div class="display-5 fw-bold text-info lh-1">${Math.round(cur.temperature_2m)}°C</div>
            <div class="small text-secondary mt-1">
              <div>Prob. de precipitaciones: <strong class="text-light">${precipProb}%</strong></div>
              <div>Humedad: <strong class="text-light">${cur.relative_humidity_2m}%</strong></div>
              <div>Viento: <strong class="text-light">a ${Math.round(cur.wind_speed_10m)} km/h</strong></div>
            </div>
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

      <h3 class="h6 text-secondary text-uppercase mb-2">${selectedDayLabel}</h3>
      ${renderSelectedDayHourly(hourly, daily)}

      <h3 class="h6 text-secondary text-uppercase mb-2">Pronóstico por días (haz clic en un día)</h3>
      ${renderDailyForecast(daily)}
    </div>
  `;

  panel.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      renderWeatherPanel();
    });
  });

  panel.querySelectorAll("[data-day-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedDayIndex = Number(btn.dataset.dayIndex) || 0;
      renderWeatherPanel();
    });
  });
}

async function consultarClima(queryText) {
  const query = (queryText || $("ciudadInput")?.value || "").trim();
  if (!query) {
    notifyError("Campo vacío", "Escribe el nombre de una ciudad o municipio.");
    return;
  }

  const panel = $("climaPanel");
  if (panel) {
    panel.innerHTML = `
      <div class="card-body p-4 text-center text-info">
        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
        Consultando clima para "${query}"...
      </div>
    `;
  }

  try {
    const geoRes = await fetch(`${GEO_API}?name=${encodeURIComponent(query)}&count=1&language=es&format=json`);
    if (!geoRes.ok) throw new Error(`Error de geocodificación (HTTP ${geoRes.status})`);
    const geoData = await geoRes.json();
    const place = geoData?.results?.[0];

    if (!place) {
      throw new Error(`No se encontró la ubicación "${query}".`);
    }

    currentLocationName = `${place.name}${place.admin1 ? `, ${place.admin1}` : ""}`;
    selectedDayIndex = 0;

    const weatherUrl =
      `${WEATHER_API}?latitude=${place.latitude}&longitude=${place.longitude}` +
      `¤t=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m` +
      `&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
      `&timezone=auto`;

    const wRes = await fetch(weatherUrl);
    if (!wRes.ok) throw new Error(`Error al obtener pronóstico (HTTP ${wRes.status})`);

    currentForecast = await wRes.json();
    renderWeatherPanel();
  } catch (err) {
    console.error(err);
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

window.addEventListener("DOMContentLoaded", () => consultarClima("Tecámac de Felipe Villanueva"));