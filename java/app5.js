const QUOTE_API_URL = "https://dummyjson.com/quotes/random";

const FALLBACK_QUOTES = [
  { quote: "I am not in danger, Skyler. I am the danger.", author: "Walter White" },
  { quote: "Yeah, science!", author: "Jesse Pinkman" },
  { quote: "Better call Saul!", author: "Saul Goodman" }
];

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

function renderQuote(item) {
  const container = $("frase");
  if (!container) return;

  container.innerHTML = `
    <blockquote class="blockquote mb-3">
      <h1 class="h4 text-light lh-base mb-0">“${item.quote}”</h1>
    </blockquote>
    <p class="text-info fw-semibold mb-0">— ${item.author}</p>
  `;
}

function renderLoading() {
  const container = $("frase");
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-3 text-info">
      <div class="spinner-border spinner-border-sm me-2" role="status"></div>
      Consultando frase...
    </div>
  `;
}

async function consultarAPI() {
  renderLoading();

  try {
    const res = await fetch(QUOTE_API_URL);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al consultar frases`);
    }

    const data = await res.json();
    if (!data?.quote || !data?.author) {
      throw new Error("Respuesta de API sin frase o autor");
    }

    renderQuote({ quote: data.quote, author: data.author });
  } catch (err) {
    console.warn("Error al consultar API de frases, usando respaldo:", err);
    const randomItem = FALLBACK_QUOTES[Math.floor(Math.random() * FALLBACK_QUOTES.length)];
    renderQuote(randomItem);
    notifyError("Aviso de conexión", "No se pudo consultar la API externa; se mostró una frase local.");
  }
}

$("btnObtenerFrase")?.addEventListener("click", consultarAPI);

window.addEventListener("DOMContentLoaded", consultarAPI);