const API_BASE = "https://www.thecocktaildb.com/api/json/v1/1";
const CATEGORIES_URL = `${API_BASE}/list.php?c=list`;
const FILTER_URL = `${API_BASE}/filter.php`;
const LOOKUP_URL = `${API_BASE}/lookup.php`;

const $ = (id) => document.getElementById(id);

function notifyWarning(title, text) {
  if (typeof Swal !== "undefined") {
    Swal.fire({
      icon: "warning",
      title,
      text,
      background: "#212529",
      color: "#f8f9fa"
    });
  }
}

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

async function obtenerCategorias() {
  const select = $("categoria");
  if (!select) return;

  try {
    const res = await fetch(CATEGORIES_URL);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al cargar categorías`);
    }

    const data = await res.json();
    const drinks = Array.isArray(data.drinks) ? data.drinks : [];

    let optionsHtml = `<option value="">-- Selecciona categoría --</option>`;
    drinks.forEach((item) => {
      const cat = item?.strCategory;
      if (cat) {
        optionsHtml += `<option value="${cat}">${cat}</option>`;
      }
    });

    select.innerHTML = optionsHtml;
  } catch (err) {
    console.error(err);
    select.innerHTML = `<option value="">Error al cargar categorías</option>`;
    notifyError("Error al cargar categorías", err.message);
  }
}

function renderRecipes(drinks) {
  const container = $("listado-recetas");
  if (!container) return;

  if (!Array.isArray(drinks) || !drinks.length) {
    container.innerHTML = `
      <div class="col-12">
        <div class="alert alert-secondary mb-0 text-center">
          No se encontraron bebidas con ese ingrediente y categoría.
        </div>
      </div>
    `;
    return;
  }

  container.innerHTML = drinks
    .map(
      (drink) => `
      <div class="col">
        <div class="card bg-dark border-secondary h-100">
          <img src="${drink.strDrinkThumb}" class="card-img-top" alt="${drink.strDrink}" loading="lazy" />
          <div class="card-body d-flex flex-column justify-content-between">
            <h2 class="h6 card-title text-info mb-3">${drink.strDrink}</h2>
            <button
              type="button"
              class="btn btn-sm btn-info fw-semibold w-100"
              data-drink-id="${drink.idDrink}"
            >
              Ver receta
            </button>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-drink-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      verReceta(btn.dataset.drinkId);
    });
  });
}

function listarIngredientes(info) {
  let html = "";
  for (let i = 1; i <= 15; i++) {
    const ing = info[`strIngredient${i}`];
    const measure = info[`strMeasure${i}`];
    if (ing && ing.trim()) {
      html += `
        <li class="list-group-item bg-dark text-light border-secondary d-flex justify-content-between px-2 py-1">
          <span>${ing.trim()}</span>
          <span class="text-info">${measure ? measure.trim() : ""}</span>
        </li>
      `;
    }
  }
  return html || `<li class="list-group-item bg-dark text-secondary px-2 py-1">Sin ingredientes registrados</li>`;
}

async function verReceta(idDrink) {
  if (!idDrink) return;

  try {
    const res = await fetch(`${LOOKUP_URL}?i=${encodeURIComponent(idDrink)}`);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al consultar receta`);
    }

    const data = await res.json();
    const info = Array.isArray(data.drinks) ? data.drinks[0] : null;
    if (!info) {
      throw new Error("No se encontró el detalle de la bebida");
    }

    if ($("titulo-receta")) $("titulo-receta").textContent = info.strDrink || "Receta";
    if ($("instrucciones-receta")) {
      $("instrucciones-receta").textContent = info.strInstructions || "Sin instrucciones disponibles.";
    }
    if ($("imagen-receta")) {
      $("imagen-receta").src = info.strDrinkThumb || "";
      $("imagen-receta").alt = info.strDrink || "";
    }
    if ($("ingredientes-receta")) {
      $("ingredientes-receta").innerHTML = listarIngredientes(info);
    }

    const modalEl = $("modal-receta");
    if (modalEl && typeof bootstrap !== "undefined") {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }
  } catch (err) {
    console.error(err);
    notifyError("Error al abrir receta", err.message);
  }
}

async function obtenerRecetas() {
  const ingrediente = ($("nombre")?.value || "").trim();
  const categoria = ($("categoria")?.value || "").trim();

  if (!ingrediente || !categoria) {
    notifyWarning("Campos incompletos", "Falta llenar el ingrediente o seleccionar una categoría.");
    return;
  }

  const container = $("listado-recetas");
  if (container) {
    container.innerHTML = `
      <div class="col-12 text-center py-4 text-info">
        <div class="spinner-border spinner-border-sm me-2" role="status"></div>
        Buscando recetas...
      </div>
    `;
  }

  try {
    const url = `${FILTER_URL}?i=${encodeURIComponent(ingrediente)}&c=${encodeURIComponent(categoria)}`;
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al buscar recetas`);
    }

    const data = await res.json();
    renderRecipes(data.drinks);
  } catch (err) {
    console.error(err);
    if (container) container.innerHTML = "";
    notifyError("Error al buscar recetas", err.message);
  }
}

function borrarRecetas() {
  if ($("nombre")) $("nombre").value = "";
  if ($("categoria")) $("categoria").value = "";
  if ($("listado-recetas")) $("listado-recetas").innerHTML = "";
  if ($("titulo-receta")) $("titulo-receta").textContent = "Receta";
  if ($("instrucciones-receta")) $("instrucciones-receta").textContent = "";
  if ($("imagen-receta")) {
    $("imagen-receta").src = "";
    $("imagen-receta").alt = "";
  }
  if ($("ingredientes-receta")) $("ingredientes-receta").innerHTML = "";
}

$("btnBuscar")?.addEventListener("click", obtenerRecetas);
$("btnLimpiar")?.addEventListener("click", borrarRecetas);
$("nombre")?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    obtenerRecetas();
  }
});

window.addEventListener("DOMContentLoaded", obtenerCategorias);