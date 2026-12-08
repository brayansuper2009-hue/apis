const POKE_API = "https://pokeapi.co/api/v2/pokemon";
const LIMIT = 20;
const TOTAL_POKEMON = 1025;
const TOTAL_PAGES = Math.ceil(TOTAL_POKEMON / LIMIT);

const contenedor = document.getElementById("pokemones");
const buscador = document.getElementById("buscador");
const pageSelect = document.getElementById("pageSelect");
const btnBuscarExacto = document.getElementById("btnBuscarExacto");
const btnLimpiar = document.getElementById("btnLimpiar");
const estado = document.getElementById("estado");

let loadedPokemon = [];
const cacheById = new Map();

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

function capitalize(str = "") {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : "";
}

function getArtworkUrl(poke) {
  return (
    poke?.sprites?.other?.["official-artwork"]?.front_default ||
    poke?.sprites?.front_default ||
    ""
  );
}

function initPages() {
  if (!pageSelect) return;
  pageSelect.innerHTML = Array.from({ length: TOTAL_PAGES }, (_, idx) => {
    const page = idx + 1;
    const start = idx * LIMIT + 1;
    const end = Math.min((idx + 1) * LIMIT, TOTAL_POKEMON);
    return `<option value="${idx}">Pág. ${page} (#${start}–#${end})</option>`;
  }).join("");
}

function renderStatBar(statName, baseStat) {
  const num = Number.isFinite(Number(baseStat))
    ? Math.max(0, Math.min(100, Math.round((Number(baseStat) / 180) * 100)))
    : 0;
  return `
    <div class="mb-2">
      <div class="d-flex justify-content-between small mb-1">
        <span class="text-secondary">${capitalize(statName)}</span>
        <strong class="text-info">${baseStat}</strong>
      </div>
      <div class="progress bg-black" style="height: 6px;">
        <div class="progress-bar bg-info" role="progressbar" style="width: ${num}%;"></div>
      </div>
    </div>
  `;
}

function verDetallePokemon(id) {
  const poke = cacheById.get(Number(id)) || loadedPokemon.find((p) => Number(p.id) === Number(id));
  if (!poke || typeof Swal === "undefined") return;

  const imgUrl = getArtworkUrl(poke);
  const typesHtml = (poke.types || [])
    .map((t) => `<span class="badge text-bg-info me-1">${capitalize(t.type?.name)}</span>`)
    .join("");
  const abilities = (poke.abilities || [])
    .map((a) => capitalize(a.ability?.name))
    .join(", ") || "Ninguna";
  const statsHtml = (poke.stats || [])
    .map((s) => renderStatBar(s.stat?.name, s.base_stat))
    .join("");

  const heightMeters = ((poke.height || 0) / 10).toFixed(1);
  const weightKg = ((poke.weight || 0) / 10).toFixed(1);

  Swal.fire({
    title: `#${poke.id} · ${capitalize(poke.name)}`,
    width: 660,
    background: "#212529",
    color: "#f8f9fa",
    confirmButtonText: "Cerrar",
    confirmButtonColor: "#0dcaf0",
    html: `
      <div class="text-start">
        <div class="row g-3 align-items-center mb-3">
          <div class="col-sm-4 text-center">
            <img
              src="${imgUrl}"
              alt="${poke.name}"
              class="img-fluid rounded border border-secondary bg-black p-2"
            />
          </div>
          <div class="col-sm-8 small">
            <div class="mb-2">${typesHtml}</div>
            <p class="mb-1"><strong class="text-info">Altura:</strong> ${heightMeters} m</p>
            <p class="mb-1"><strong class="text-info">Peso:</strong> ${weightKg} kg</p>
            <p class="mb-0"><strong class="text-info">Habilidades:</strong> ${abilities}</p>
          </div>
        </div>

        <hr class="border-secondary" />
        <h6 class="text-info mb-2">Estadísticas base</h6>
        ${statsHtml}
      </div>
    `
  });
}

function mostrar(lista) {
  if (!contenedor || !estado) return;

  if (!lista.length) {
    contenedor.innerHTML = `
      <div class="col-12">
        <div class="alert alert-secondary mb-0 text-center">
          No hay Pokémon para mostrar con ese filtro.
        </div>
      </div>
    `;
    estado.textContent = "0 resultados";
    return;
  }

  contenedor.innerHTML = lista
    .map((p) => {
      const imgUrl = getArtworkUrl(p);
      const typesLabel = (p.types || []).map((t) => capitalize(t.type?.name)).join(" / ");

      return `
        <div class="col">
          <article
            class="card bg-dark border-secondary h-100"
            data-poke-id="${p.id}"
            style="cursor: pointer;"
            title="Clic para ver estadísticas y detalles"
          >
            <img
              src="${imgUrl}"
              alt="${p.name}"
              class="card-img-top p-2 bg-black"
              style="aspect-ratio: 1 / 1; object-fit: contain;"
              loading="lazy"
            />
            <div class="card-body py-2 px-3 d-flex flex-column justify-content-between">
              <h2 class="h6 card-title text-info mb-1">#${p.id} ${capitalize(p.name)}</h2>
              <span class="small text-secondary">${typesLabel}</span>
            </div>
          </article>
        </div>
      `;
    })
    .join("");

  contenedor.querySelectorAll("[data-poke-id]").forEach((card) => {
    card.addEventListener("click", () => {
      verDetallePokemon(card.dataset.pokeId);
    });
  });

  estado.textContent = `${lista.length} Pokémon mostrados (clic en una tarjeta para ver detalles)`;
}

async function fetchPokemonDetail(nameOrId) {
  const key = String(nameOrId).trim().toLowerCase();
  if (cacheById.has(key)) return cacheById.get(key);

  const res = await fetch(`${POKE_API}/${encodeURIComponent(key)}`);
  if (!res.ok) {
    throw new Error(`No se encontró el Pokémon "${nameOrId}" (HTTP ${res.status})`);
  }

  const detail = await res.json();
  cacheById.set(key, detail);
  cacheById.set(Number(detail.id), detail);
  return detail;
}

async function cargarPagina(pageIndex = 0) {
  if (estado) estado.textContent = `Cargando página ${pageIndex + 1}…`;
  if (contenedor) {
    contenedor.innerHTML = `
      <div class="col-12 text-center py-4 text-info">
        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
        Obteniendo datos de PokéAPI...
      </div>
    `;
  }

  try {
    const offset = pageIndex * LIMIT;
    const res = await fetch(`${POKE_API}?limit=${LIMIT}&offset=${offset}`);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al consultar el listado`);
    }

    const data = await res.json();
    const entries = Array.isArray(data.results) ? data.results : [];

    const details = await Promise.all(
      entries.map(async (entry) => {
        const parts = entry.url.split("/").filter(Boolean);
        const id = parts[parts.length - 1];
        return fetchPokemonDetail(id);
      })
    );

    loadedPokemon = details;
    filtrarLocal();
  } catch (err) {
    console.error(err);
    if (estado) estado.textContent = "Error al cargar los Pokémon.";
    notifyError("Error en PokéAPI", err.message);
  }
}

function filtrarLocal() {
  const texto = (buscador?.value || "").trim().toLowerCase();
  if (!texto) {
    mostrar(loadedPokemon);
    return;
  }

  const filtrados = loadedPokemon.filter(
    (p) => p.name.toLowerCase().includes(texto) || String(p.id) === texto
  );
  mostrar(filtrados);
}

async function buscarDirectoEnApi() {
  const query = (buscador?.value || "").trim().toLowerCase();
  if (!query) {
    cargarPagina(Number(pageSelect?.value || 0));
    return;
  }

  if (estado) estado.textContent = `Buscando "${query}" en PokéAPI…`;

  try {
    const detail = await fetchPokemonDetail(query);
    mostrar([detail]);
  } catch (err) {
    console.error(err);
    notifyError("Pokémon no encontrado", err.message);
  }
}

buscador?.addEventListener("input", filtrarLocal);
buscador?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    buscarDirectoEnApi();
  }
});

btnBuscarExacto?.addEventListener("click", buscarDirectoEnApi);

btnLimpiar?.addEventListener("click", () => {
  if (buscador) buscador.value = "";
  cargarPagina(Number(pageSelect?.value || 0));
});

pageSelect?.addEventListener("change", (e) => {
  if (buscador) buscador.value = "";
  cargarPagina(Number(e.target.value));
});

initPages();
cargarPagina(0);