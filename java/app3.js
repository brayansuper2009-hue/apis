const API_BASE = "https://rickandmortyapi.com/api/character";
const TOTAL_PAGES = 42;

let currentCharacters = [];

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

function initPageSelect() {
  const select = $("pageSelect");
  if (!select) return;

  select.innerHTML = Array.from({ length: TOTAL_PAGES }, (_, idx) => {
    const page = idx + 1;
    return `<option value="${page}">Página ${page}</option>`;
  }).join("");
}

function getStatusBadge(status) {
  if (status === "Alive") return "text-bg-success";
  if (status === "Dead") return "text-bg-danger";
  return "text-bg-secondary";
}

function renderCharacters(list) {
  const container = $("resultado");
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-secondary mb-0 text-center">
          No hay personajes que coincidan con la búsqueda.
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = list
    .map(
      (item) => `
      <div class="col">
        <div class="card bg-dark border-secondary h-100">
          <img src="${item.image}" class="card-img-top" alt="${item.name}" loading="lazy" />
          <div class="card-body">
            <h2 class="h6 card-title text-info mb-2">${item.name}</h2>
            <p class="card-text small mb-1">
              <strong>Estado:</strong>
              <span class="badge ${getStatusBadge(item.status)}">${item.status}</span>
            </p>
            <p class="card-text small mb-1"><strong>Especie:</strong> ${item.species}</p>
            <p class="card-text small mb-0"><strong>Género:</strong> ${item.gender}</p>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function applyFilter() {
  const term = ($("searchInput")?.value || "").trim().toLowerCase();
  if (!term) {
    renderCharacters(currentCharacters);
    return;
  }

  const filtered = currentCharacters.filter((char) =>
    char.name.toLowerCase().includes(term)
  );
  renderCharacters(filtered);
}

async function apiRick(page = 1) {
  const container = $("resultado");
  if (container) {
    container.innerHTML = `
      <div class="col-12 text-center py-4 text-info">
        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
        Cargando personajes de la página ${page}...
      </div>
    `;
  }

  try {
    const res = await fetch(`${API_BASE}?page=${page}`);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al consultar la página ${page}`);
    }

    const data = await res.json();
    currentCharacters = Array.isArray(data.results) ? data.results : [];
    applyFilter();
  } catch (err) {
    console.error(err);
    notifyError("Error al consultar la API", err.message);
    if (container) {
      container.innerHTML = `
        <div class="col-12">
          <div class="alert alert-danger mb-0 text-center">
            No se pudieron cargar los personajes.
          </div>
        </div>
      `;
    }
  }
}

$("pageSelect")?.addEventListener("change", (e) => {
  apiRick(Number(e.target.value));
});

$("searchInput")?.addEventListener("input", applyFilter);

$("btnReload")?.addEventListener("click", () => {
  const page = Number($("pageSelect")?.value || 1);
  apiRick(page);
});

initPageSelect();
apiRick(1);