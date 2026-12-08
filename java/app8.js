const URL_API = "https://akabab.github.io/superhero-api/api/all.json";

const contenedor = document.getElementById("personajes");
const buscador = document.getElementById("buscador");
const estado = document.getElementById("estado");
const alignButtons = document.querySelectorAll("[data-align]");

let marvel = [];
let selectedAlignment = "all";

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

function getAlignmentBadge(alignment) {
  if (alignment === "good") return `<span class="badge text-bg-success">Héroe (good)</span>`;
  if (alignment === "bad") return `<span class="badge text-bg-danger">Villano (bad)</span>`;
  return `<span class="badge text-bg-secondary">${alignment || "Desconocido"}</span>`;
}

function renderStatBar(label, value) {
  const num = Number.isFinite(Number(value)) ? Math.max(0, Math.min(100, Number(value))) : 0;
  return `
    <div class="mb-2">
      <div class="d-flex justify-content-between small mb-1">
        <span class="text-secondary">${label}</span>
        <strong class="text-info">${num}/100</strong>
      </div>
      <div class="progress bg-black" style="height: 6px;">
        <div class="progress-bar bg-info" role="progressbar" style="width: ${num}%;"></div>
      </div>
    </div>
  `;
}

function verDetallePersonaje(id) {
  const p = marvel.find((item) => Number(item.id) === Number(id));
  if (!p || typeof Swal === "undefined") return;

  const bio = p.biography || {};
  const stats = p.powerstats || {};
  const work = p.work || {};
  const aliases = Array.isArray(bio.aliases) && bio.aliases.length
    ? bio.aliases.slice(0, 3).join(", ")
    : "Ninguno registrado";

  Swal.fire({
    title: p.name,
    width: 680,
    background: "#212529",
    color: "#f8f9fa",
    confirmButtonText: "Cerrar",
    confirmButtonColor: "#0dcaf0",
    html: `
      <div class="text-start">
        <div class="row g-3 align-items-center mb-3">
          <div class="col-sm-4 text-center">
            <img
              src="${p.images?.md || p.images?.sm || ""}"
              alt="${p.name}"
              class="img-fluid rounded border border-secondary"
            />
          </div>
          <div class="col-sm-8 small">
            <div class="mb-2">${getAlignmentBadge(bio.alignment)}</div>
            <p class="mb-1"><strong class="text-info">Nombre real:</strong> ${bio.fullName?.trim() || "Desconocido"}</p>
            <p class="mb-1"><strong class="text-info">Primera aparición:</strong> ${bio.firstAppearance?.trim() || "No disponible"}</p>
            <p class="mb-1"><strong class="text-info">Alias:</strong> ${aliases}</p>
            <p class="mb-1"><strong class="text-info">Ocupación:</strong> ${work.occupation?.trim() || "No especificada"}</p>
            <p class="mb-0"><strong class="text-info">Base:</strong> ${work.base?.trim() || "No especificada"}</p>
          </div>
        </div>

        <hr class="border-secondary" />
        <h6 class="text-info mb-2">Estadísticas de poder</h6>
        ${renderStatBar("Inteligencia", stats.intelligence)}
        ${renderStatBar("Fuerza", stats.strength)}
        ${renderStatBar("Velocidad", stats.speed)}
        ${renderStatBar("Durabilidad", stats.durability)}
        ${renderStatBar("Poder", stats.power)}
        ${renderStatBar("Combate", stats.combat)}
      </div>
    `
  });
}

function mostrar(lista) {
  if (!contenedor || !estado) return;

  contenedor.innerHTML = lista
    .map(
      (p) => `
      <div class="col">
        <article
          class="card bg-dark border-secondary h-100"
          data-hero-id="${p.id}"
          style="cursor: pointer;"
          title="Clic para ver información detallada"
        >
          <img
            src="${p.images.md}"
            alt="${p.name}"
            class="card-img-top"
            style="aspect-ratio: 2 / 3; object-fit: cover;"
            loading="lazy"
          />
          <div class="card-body py-2 px-3 d-flex flex-column justify-content-between">
            <h2 class="h6 card-title text-info mb-1">${p.name}</h2>
            <span class="small text-secondary">${p.biography?.fullName?.trim() || "Ver ficha →"}</span>
          </div>
        </article>
      </div>
    `
    )
    .join("");

  contenedor.querySelectorAll("[data-hero-id]").forEach((card) => {
    card.addEventListener("click", () => {
      verDetallePersonaje(card.dataset.heroId);
    });
  });

  estado.textContent = lista.length
    ? `${lista.length} personajes (haz clic en una tarjeta para ver detalles)`
    : "No hay resultados. Prueba con otro nombre o filtro.";
}

function aplicarFiltros() {
  if (!marvel.length) return;
  const texto = (buscador?.value || "").trim().toLowerCase();

  const filtrados = marvel.filter((p) => {
    const matchesName = !texto || p.name.toLowerCase().includes(texto);
    const matchesAlign = selectedAlignment === "all" || p.biography?.alignment === selectedAlignment;
    return matchesName && matchesAlign;
  });

  mostrar(filtrados);
}

buscador?.addEventListener("input", aplicarFiltros);

alignButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    selectedAlignment = btn.dataset.align || "all";

    alignButtons.forEach((b) => {
      const isSelected = b === btn;
      b.classList.toggle("active", isSelected);
      b.classList.toggle("btn-info", isSelected);
      b.classList.toggle("fw-semibold", isSelected);
      b.classList.toggle("btn-outline-info", !isSelected);
    });

    aplicarFiltros();
  });
});

async function cargarMarvel() {
  try {
    const res = await fetch(URL_API);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status}`);
    }

    const data = await res.json();
    marvel = data.filter((p) => p.biography?.publisher === "Marvel Comics");
    aplicarFiltros();
  } catch (err) {
    console.error(err);
    if (estado) {
      estado.textContent = "No se pudieron cargar los personajes. Revisa tu internet y recarga la página.";
    }
    notifyError("Error al cargar personajes", "No se pudo consultar el catálogo de Marvel.");
  }
}

cargarMarvel();