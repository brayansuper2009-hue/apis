const API_BASE = "https://dog.ceo/api";
const ALL_BREEDS_URL = `${API_BASE}/breeds/list/all`;
const RANDOM_ALL_URL = `${API_BASE}/breeds/image/random`;

let breedsMap = {};

const $ = (id) => document.getElementById(id);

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

function formatLabel(breed, subBreed = "") {
  const b = breed.charAt(0).toUpperCase() + breed.slice(1);
  if (!subBreed) return b;
  const s = subBreed.charAt(0).toUpperCase() + subBreed.slice(1);
  return `${s} ${b}`;
}

function populateSubbreeds(breed) {
  const subSelect = $("selectSubraza");
  if (!subSelect) return;

  const subs = Array.isArray(breedsMap[breed]) ? breedsMap[breed] : [];
  if (!subs.length) {
    subSelect.innerHTML = `<option value="">-- Sin subraza --</option>`;
    subSelect.disabled = true;
    return;
  }

  let html = `<option value="">-- Todas las subrazas --</option>`;
  subs.forEach((sub) => {
    html += `<option value="${sub}">${formatLabel(breed, sub)}</option>`;
  });
  subSelect.innerHTML = html;
  subSelect.disabled = false;
}

async function cargarRazas() {
  const select = $("selectRaza");
  if (!select) return;

  try {
    const res = await fetch(ALL_BREEDS_URL);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al cargar razas`);
    }

    const data = await res.json();
    breedsMap = data?.message || {};
    const breeds = Object.keys(breedsMap).sort();

    let html = `<option value="">-- Cualquier raza (Aleatoria) --</option>`;
    breeds.forEach((breed) => {
      html += `<option value="${breed}">${formatLabel(breed)}</option>`;
    });

    select.innerHTML = html;
    await obtenerAleatorio();
  } catch (err) {
    console.error(err);
    select.innerHTML = `<option value="">Error al cargar razas</option>`;
    notifyError("Error al cargar razas", err.message);
  }
}

function renderLoading(msg = "Cargando perritos...") {
  const container = $("resultado");
  if (!container) return;

  container.innerHTML = `
    <div class="col-12 text-center py-4 text-info">
      <div class="spinner-border spinner-border-sm me-2" role="status"></div>
      ${msg}
    </div>
  `;
}

function renderImages(urls, titlePrefix = "Perro") {
  const container = $("resultado");
  if (!container) return;

  const list = Array.isArray(urls) ? urls : [urls].filter(Boolean);
  if (!list.length) {
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-secondary mb-0 text-center">
          No se encontraron imágenes disponibles.
        </div>
      </div>
    `;
    return;
  }

  const colClass = list.length === 1 ? "col-12 col-md-6 mx-auto" : "col";

  container.innerHTML = list
    .map(
      (url, idx) => `
      <div class="${colClass}">
        <div class="card bg-dark border-secondary h-100">
          <img
            src="${url}"
            class="card-img-top"
            alt="${titlePrefix} ${idx + 1}"
            style="height: 240px; object-fit: cover;"
            loading="lazy"
          />
          <div class="card-body py-2 px-3 d-flex justify-content-between align-items-center">
            <span class="small text-info fw-semibold">${titlePrefix} #${idx + 1}</span>
            <a href="${url}" target="_blank" rel="noopener noreferrer" class="small text-decoration-none text-light">
              Abrir imagen ↗
            </a>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function buildRandomEndpoint(breed, subBreed, count = 1) {
  if (breed && subBreed) {
    return `${API_BASE}/breed/${encodeURIComponent(breed)}/${encodeURIComponent(subBreed)}/images/random${count > 1 ? `/${count}` : ""}`;
  }
  if (breed) {
    return `${API_BASE}/breed/${encodeURIComponent(breed)}/images/random${count > 1 ? `/${count}` : ""}`;
  }
  return count > 1 ? `${RANDOM_ALL_URL}/${count}` : RANDOM_ALL_URL;
}

async function obtenerAleatorio() {
  const breed = ($("selectRaza")?.value || "").trim();
  const subBreed = ($("selectSubraza")?.value || "").trim();
  const label = breed ? formatLabel(breed, subBreed) : "Aleatorio";

  renderLoading(`Buscando imagen (${label})...`);

  try {
    const res = await fetch(buildRandomEndpoint(breed, subBreed, 1));
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al obtener imagen`);
    }

    const data = await res.json();
    renderImages(data.message, label);
  } catch (err) {
    console.error(err);
    renderImages([]);
    notifyError("Error al consultar Dog API", err.message);
  }
}

async function obtenerGaleria() {
  const breed = ($("selectRaza")?.value || "").trim();
  const subBreed = ($("selectSubraza")?.value || "").trim();
  const label = breed ? formatLabel(breed, subBreed) : "Varias razas";

  renderLoading(`Cargando galería (${label})...`);

  try {
    const res = await fetch(buildRandomEndpoint(breed, subBreed, 8));
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al cargar galería`);
    }

    const data = await res.json();
    renderImages(data.message, label);
  } catch (err) {
    console.error(err);
    renderImages([]);
    notifyError("Error al cargar galería", err.message);
  }
}

$("selectRaza")?.addEventListener("change", (e) => {
  populateSubbreeds(e.target.value);
  obtenerAleatorio();
});

$("selectSubraza")?.addEventListener("change", obtenerAleatorio);
$("btnAleatorio")?.addEventListener("click", obtenerAleatorio);
$("btnGaleria")?.addEventListener("click", obtenerGaleria);

window.addEventListener("DOMContentLoaded", cargarRazas);