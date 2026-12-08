const API_KEY = '982d1ac94a6d1e30f505e46b08d9cdff';
const WEATHER_URL = 'https://api.openweathermap.org/data/2.5/weather';
const FORECAST_URL = 'https://api.openweathermap.org/data/2.5/forecast';
const GEO_URL = 'https://api.openweathermap.org/geo/1.0/direct';

let consultaActual = null;
let gruposPronostico = new Map();
let claveDiaActivo = null;

const $ = (id) => document.getElementById(id);

const setValor = (id, valor) => {
  const el = $(id);
  if (el) el.value = valor ?? '';
};

const setTexto = (id, texto) => {
  const el = $(id);
  if (el) el.textContent = texto ?? '';
};

const formatearHora = (timestamp, offsetSegundos = 0) => {
  if (typeof timestamp !== 'number') return '--:--';
  const fecha = new Date((timestamp + offsetSegundos) * 1000);
  const horas = String(fecha.getUTCHours()).padStart(2, '0');
  const minutos = String(fecha.getUTCMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
};

const nombreDiaSemana = (timestamp, offsetSegundos = 0) => {
  const fecha = new Date((timestamp + offsetSegundos) * 1000);
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  return dias[fecha.getUTCDay()];
};

const claveFechaLocal = (timestamp, offsetSegundos = 0) => {
  const fecha = new Date((timestamp + offsetSegundos) * 1000);
  return fecha.toISOString().slice(0, 10);
};

const formatearProbLluvia = (pop) => {
  if (typeof pop !== 'number' || Number.isNaN(pop)) return 0;
  return Math.round(pop * 100);
};

const direccionViento = (grados) => {
  if (grados === undefined || grados === null) return 'N/D';
  const puntos = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return `${puntos[Math.round(grados / 45) % 8]} (${grados}°)`;
};

function abrirModal() {
  bootstrap.Modal.getOrCreateInstance($('modalClima')).show();
}

async function obtenerClimaPorCoords(lat, lon) {
  const [resClima, resPronostico] = await Promise.all([
    fetch(`${WEATHER_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=es`),
    fetch(`${FORECAST_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=es`)
  ]);

  const dataClima = await resClima.json();
  if (!resClima.ok) throw new Error(dataClima.message || `Error HTTP ${resClima.status}`);

  const dataPronostico = resPronostico.ok ? await resPronostico.json() : null;
  return { clima: dataClima, pronostico: dataPronostico };
}

function pintarHorasDeDia(clave) {
  const detalle = $('detalleHoras');
  const lista = $('listaHoras');
  const grupo = gruposPronostico.get(clave);
  if (!detalle || !lista || !grupo) return;

  claveDiaActivo = clave;
  setTexto('tituloDetalleHoras', `Cada 3 horas · ${grupo.dia} (${grupo.fechaCorta})`);

  lista.innerHTML = grupo.horas
    .map(
      (h) => `
      <div class="list-group-item px-2 py-2 d-flex justify-content-between align-items-center gap-2">
        <div class="d-flex align-items-center gap-2">
          <span class="badge text-bg-light border text-dark">${h.hora}</span>
          <img src="https://openweathermap.org/img/wn/${h.icon}.png" alt="${h.desc}" width="32" height="32" />
          <div>
            <div class="small fw-semibold text-capitalize">${h.desc}</div>
            <div class="text-muted" style="font-size: 0.75rem;">
              Sensación ${Math.round(h.feelsLike)}°C · Humedad ${h.humidity}% · Lluvia ${h.pop}%
            </div>
          </div>
        </div>
        <div class="text-end">
          <div class="fw-bold text-primary small">${Math.round(h.temp)}°C</div>
          <div class="text-info fw-semibold" style="font-size: 0.75rem;">💧 ${h.pop}%</div>
        </div>
      </div>`
    )
    .join('');

  detalle.classList.remove('d-none');
  renderizarTarjetasDias();
}

function renderizarTarjetasDias() {
  const contenedor = $('listaPronostico');
  if (!contenedor) return;

  const diasLista = Array.from(gruposPronostico.entries()).slice(0, 5);

  contenedor.innerHTML = diasLista
    .map(([clave, d]) => {
      const activo = clave === claveDiaActivo ? 'border-primary bg-primary bg-opacity-10' : 'bg-light';
      return `
      <div class="col-6 col-sm-4 col-md">
        <div
          role="button"
          tabindex="0"
          data-clave-dia="${clave}"
          class="border rounded p-2 text-center h-100 ${activo}"
        >
          <div class="fw-semibold text-capitalize small">${d.dia}</div>
          <div class="text-muted" style="font-size: 0.75rem;">${d.fechaCorta}</div>
          <img
            src="https://openweathermap.org/img/wn/${d.icon}.png"
            alt="${d.desc}"
            width="42"
            height="42"
          />
          <div class="small fw-bold text-primary">
            ${Math.round(d.max)}° <span class="text-muted fw-normal">/ ${Math.round(d.min)}°</span>
          </div>
          <div class="text-info fw-semibold" style="font-size: 0.75rem;">💧 ${d.maxPop}% lluvia</div>
          <div class="text-muted text-capitalize" style="font-size: 0.75rem;">${d.desc}</div>
        </div>
      </div>`;
    })
    .join('');

  contenedor.querySelectorAll('[data-clave-dia]').forEach((el) => {
    const activar = () => pintarHorasDeDia(el.dataset.claveDia);
    el.addEventListener('click', activar);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activar();
      }
    });
  });
}

function pintarPronosticoDias(pronostico, offsetSegundos = 0) {
  const seccion = $('seccionPronostico');
  const detalle = $('detalleHoras');
  if (!seccion) return;

  gruposPronostico = new Map();
  claveDiaActivo = null;
  if (detalle) detalle.classList.add('d-none');

  if (!pronostico?.list?.length) {
    seccion.classList.add('d-none');
    return;
  }

  const hoyClave = claveFechaLocal(Math.floor(Date.now() / 1000), offsetSegundos);

  for (const item of pronostico.list) {
    const clave = claveFechaLocal(item.dt, offsetSegundos);
    if (clave === hoyClave) continue;

    const horaStr = formatearHora(item.dt, offsetSegundos);
    const popPct = formatearProbLluvia(item.pop);
    const bloqueHora = {
      hora: horaStr,
      temp: item.main.temp,
      feelsLike: item.main.feels_like,
      humidity: item.main.humidity,
      pop: popPct,
      desc: item.weather?.[0]?.description || '',
      icon: item.weather?.[0]?.icon || '01d'
    };

    if (!gruposPronostico.has(clave)) {
      gruposPronostico.set(clave, {
        dia: nombreDiaSemana(item.dt, offsetSegundos),
        fechaCorta: clave.slice(5),
        min: item.main.temp_min,
        max: item.main.temp_max,
        maxPop: popPct,
        desc: bloqueHora.desc,
        icon: bloqueHora.icon,
        mejorHoraDiff: Math.abs(new Date((item.dt + offsetSegundos) * 1000).getUTCHours() - 12),
        horas: [bloqueHora]
      });
    } else {
      const g = gruposPronostico.get(clave);
      g.min = Math.min(g.min, item.main.temp_min);
      g.max = Math.max(g.max, item.main.temp_max);
      g.maxPop = Math.max(g.maxPop, popPct);
      g.horas.push(bloqueHora);

      const horaItem = new Date((item.dt + offsetSegundos) * 1000).getUTCHours();
      const diff = Math.abs(horaItem - 12);
      if (diff < g.mejorHoraDiff) {
        g.mejorHoraDiff = diff;
        g.desc = bloqueHora.desc || g.desc;
        g.icon = bloqueHora.icon || g.icon;
      }
    }
  }

  if (!gruposPronostico.size) {
    seccion.classList.add('d-none');
    return;
  }

  const totalDias = Math.min(gruposPronostico.size, 5);
  setTexto('subtituloPronostico', `Toca un día (${totalDias} próximos)`);

  renderizarTarjetasDias();
  seccion.classList.remove('d-none');
}

function pintarClima(clima, nombreExtra = '', estadoExtra = '') {
  const nombre = nombreExtra || clima.name || 'Ubicación';
  const diaHoy = nombreDiaSemana(clima.dt, clima.timezone);

  setTexto('modalClimaLabel', `Clima en ${nombre} (${diaHoy})`);
  setTexto('tempGrande', `${Math.round(clima.main.temp)}°C`);
  setTexto('descripcionGrande', `${diaHoy} · ${clima.weather?.[0]?.description || ''}`);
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
  setTexto(
    'resumenEstado',
    `${diaHoy} · ${estadoExtra ? estadoExtra + ' · ' : ''}${clima.weather?.[0]?.description || ''} · Humedad ${clima.main.humidity}%`
  );
  setTexto('resumenTemp', `${Math.round(clima.main.temp)}°C`);
}

async function ejecutarConsulta(consulta, mostrarModal = false) {
  consultaActual = consulta;
  $('cargando')?.classList.remove('d-none');
  $('contenido')?.classList.add('d-none');
  $('error')?.classList.add('d-none');

  if (mostrarModal) abrirModal();

  try {
    const { clima, pronostico } = await obtenerClimaPorCoords(consulta.lat, consulta.lon);
    pintarClima(clima, consulta.nombre, consulta.estado);
    pintarPronosticoDias(pronostico, clima.timezone);
    $('contenido')?.classList.remove('d-none');
  } catch (err) {
    console.error(err);
    setTexto('error', err.message);
    $('error')?.classList.remove('d-none');
    abrirModal();
  } finally {
    $('cargando')?.classList.add('d-none');
  }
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
        <span class="badge text-bg-primary">Consultar</span>
      `;
      btn.addEventListener('click', () => {
        lista.innerHTML = '';
        ejecutarConsulta(
          {
            lat: lugar.lat,
            lon: lugar.lon,
            nombre,
            estado
          },
          false
        );
      });
      lista.appendChild(btn);
    });
  } catch (err) {
    lista.innerHTML = `<div class="list-group-item text-danger small">${err.message}</div>`;
  }
}

$('btnCerrarHoras')?.addEventListener('click', () => {
  claveDiaActivo = null;
  $('detalleHoras')?.classList.add('d-none');
  renderizarTarjetasDias();
});

$('btnBuscar')?.addEventListener('click', manejarBusqueda);
$('inputBuscar')?.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    manejarBusqueda();
  }
});

$('btnUbicacion')?.addEventListener('click', () => {
  if (!navigator.geolocation) return;
  $('cargando')?.classList.remove('d-none');
  $('contenido')?.classList.add('d-none');
  $('error')?.classList.add('d-none');

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      ejecutarConsulta(
        {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          nombre: '',
          estado: 'Ubicación GPS actual'
        },
        false
      );
    },
    () => {
      $('cargando')?.classList.add('d-none');
      setTexto('error', 'No se pudo obtener tu ubicación. Revisa los permisos del navegador.');
      $('error')?.classList.remove('d-none');
      abrirModal();
    }
  );
});

$('btnActualizar')?.addEventListener('click', () => {
  if (consultaActual) ejecutarConsulta(consultaActual, true);
});

ejecutarConsulta(
  {
    lat: 19.6012,
    lon: -99.0507,
    nombre: 'Ecatepec de Morelos',
    estado: 'Estado de México'
  },
  false
);