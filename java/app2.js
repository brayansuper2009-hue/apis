const API_KEY = '982d1ac94a6d1e30f505e46b08d9cdff';
const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';
const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

let consultaActual = null;

const $ = (id) => document.getElementById(id);

const setValor = (id, valor) => {
  const el = $(id);
  if (el) el.value = valor ?? '';
};

const setTexto = (id, texto) => {
  const el = $(id);
  if (el) el.textContent = texto ?? '';
};

const formatearHora = (timestamp, offsetSegundos = 0) =>
  new Date((timestamp + offsetSegundos) * 1000).toISOString().slice(11, 16);

const direccionViento = (grados) => {
  if (grados === undefined || grados === null) return 'N/D';
  const puntos = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return `${puntos[Math.round(grados / 45) % 8]} (${grados}°)`;
};

async function obtenerClimaPorCoords(lat, lon) {
  const res = await fetch(`${WEATHER_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=es`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || `Error HTTP ${res.status}`);
  return data;
}

function pintarClima(clima, nombreExtra = '', estadoExtra = '') {
  const nombre = nombreExtra || clima.name || 'Ubicación';

  setTexto('modalClimaLabel', `Clima en ${nombre}`);
  setTexto('tempGrande', `${Math.round(clima.main.temp)}°C`);
  setTexto('descripcionGrande', clima.weather?.[0]?.description || '');
  setTexto('horaLectura', formatearHora(clima.dt, clima.timezone));
  const horasOffset = (clima.timezone || 0) / 3600;
  setTexto('zonaHoraria', `UTC${horasOffset >= 0 ? '+' : ''}${horasOffset}`);

  const icono = $('icono');
  if (icono && clima.weather?.[0]?.icon) {
    icono.src = `https://openweathermap.org/img/wn/${clima.weather[0].icon}@2x.png`;
    icono.alt = clima.weather[0].description || '';
    icono.classList.remove('d-none');
  }

  setValor('ciudad', nombre);
  setValor('estado', estadoExtra || 'N/D');
  setValor('pais', clima.sys?.country);
  setValor('lat', clima.coord?.lat);
  setValor('lng', clima.coord?.lon);
  setValor('ciudadId', clima.id);

  setValor('temp', `${clima.main.temp} °C`);
  setValor('sensacion', `${clima.main.feels_like} °C`);
  setValor('tempMin', `${clima.main.temp_min} °C`);
  setValor('tempMax', `${clima.main.temp_max} °C`);

  setValor('humedad', `${clima.main.humidity} %`);
  setValor('nubes', `${clima.clouds?.all} %`);
  setValor('visibilidad', clima.visibility ? `${(clima.visibility / 1000).toFixed(1)} km` : 'N/D');
  setValor('presion', `${clima.main.pressure} hPa`);
  setValor('nivelMar', clima.main.sea_level ? `${clima.main.sea_level} hPa` : 'N/D');
  setValor('nivelSuelo', clima.main.grnd_level ? `${clima.main.grnd_level} hPa` : 'N/D');
  setValor('viento', `${clima.wind?.speed ?? 0} m/s (${((clima.wind?.speed ?? 0) * 3.6).toFixed(1)} km/h)`);

  const rafaga = clima.wind?.gust ? ` · Ráfaga: ${clima.wind.gust} m/s` : '';
  setValor('vientoExtra', `${direccionViento(clima.wind?.deg)}${rafaga}`);

  setValor('amanecer', formatearHora(clima.sys?.sunrise, clima.timezone));
  setValor('atardecer', formatearHora(clima.sys?.sunset, clima.timezone));

  $('tarjetaResumen')?.classList.remove('d-none');
  setTexto('resumenNombre', `${nombre}, ${clima.sys?.country || ''}`);
  setTexto('resumenEstado', `${estadoExtra ? estadoExtra + ' · ' : ''}${clima.weather?.[0]?.description || ''} · Humedad ${clima.main.humidity}%`);
  setTexto('resumenTemp', `${Math.round(clima.main.temp)}°C`);
}

async function ejecutarConsulta(consulta) {
  consultaActual = consulta;
  $('cargando')?.classList.remove('d-none');
  $('contenido')?.classList.add('d-none');
  $('error')?.classList.add('d-none');

  try {
    const clima = await obtenerClimaPorCoords(consulta.lat, consulta.lon);
    pintarClima(clima, consulta.nombre, consulta.estado);
    $('contenido')?.classList.remove('d-none');
  } catch (err) {
    console.error(err);
    setTexto('error', err.message);
    $('error')?.classList.remove('d-none');
  } finally {
    $('cargando')?.classList.add('d-none');
  }
}

function abrirModal() {
  bootstrap.Modal.getOrCreateInstance($('modalClima')).show();
}

async function manejarBusqueda() {
  const texto = $('inputBuscar')?.value.trim();
  const lista = $('listaCoincidencias');
  if (!texto || !lista) return;

  lista.innerHTML = '<div class="list-group-item text-muted small">Buscando...</div>';

  try {
    const res = await fetch(`${GEO_URL}?q=${encodeURIComponent(texto)}&limit=5&appid=${API_KEY}`);
    const lugares = await res.json();
    lista.innerHTML = '';

    if (!Array.isArray(lugares) || !lugares.length) {
      lista.innerHTML = '<div class="list-group-item text-danger small">No se encontraron resultados.</div>';
      return;
    }

    lugares.forEach((lugar) => {
      const nombre = lugar.local_names?.es || lugar.name;
      const estado = lugar.state || '';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
      btn.innerHTML = `
        <span><strong>${nombre}</strong>${estado ? `, ${estado}` : ''} (${lugar.country})</span>
        <span class="badge text-bg-primary">Ver clima</span>
      `;
      btn.addEventListener('click', () => {
        lista.innerHTML = '';
        abrirModal();
        ejecutarConsulta({
          lat: lugar.lat,
          lon: lugar.lon,
          nombre,
          estado
        });
      });
      lista.appendChild(btn);
    });
  } catch (err) {
    lista.innerHTML = `<div class="list-group-item text-danger small">${err.message}</div>`;
  }
}

$('btnBuscar')?.addEventListener('click', manejarBusqueda);
$('inputBuscar')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    manejarBusqueda();
  }
});

$('btnUbicacion')?.addEventListener('click', () => {
  if (!navigator.geolocation) return;
  abrirModal();
  $('cargando')?.classList.remove('d-none');
  $('contenido')?.classList.add('d-none');
  $('error')?.classList.add('d-none');

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      ejecutarConsulta({
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        nombre: '',
        estado: 'Ubicación GPS actual'
      });
    },
    () => {
      $('cargando')?.classList.add('d-none');
      setTexto('error', 'No se pudo obtener tu ubicación. Revisa los permisos del navegador.');
      $('error')?.classList.remove('d-none');
    }
  );
});

$('btnActualizar')?.addEventListener('click', () => {
  if (consultaActual) ejecutarConsulta(consultaActual);
});

ejecutarConsulta({
  lat: 19.6012,
  lon: -99.0507,
  nombre: 'Ecatepec de Morelos',
  estado: 'Estado de México'
});