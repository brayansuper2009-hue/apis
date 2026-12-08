const COINGECKO_URL = "https://api.coingecko.com/api/v3/simple/price";

const COINS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "solana", symbol: "SOL", name: "Solana" },
  { id: "ripple", symbol: "XRP", name: "XRP" },
  { id: "cardano", symbol: "ADA", name: "Cardano" },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin" },
  { id: "tron", symbol: "TRX", name: "TRON" },
  { id: "the-open-network", symbol: "TON", name: "Toncoin" },
  { id: "polkadot", symbol: "DOT", name: "Polkadot" }
];

const CURRENCY_MAP = {
  USD: { vs: "usd", locale: "en-US", currency: "USD" },
  MXN: { vs: "mxn", locale: "es-MX", currency: "MXN" },
  EUR: { vs: "eur", locale: "de-DE", currency: "EUR" },
  GBP: { vs: "gbp", locale: "en-GB", currency: "GBP" }
};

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

function opcionesCriptomoneda() {
  const select = $("criptomoneda");
  if (!select) return;

  let optionsHtml = `<option value="">-- Selecciona criptomoneda --</option>`;
  COINS.forEach((coin) => {
    optionsHtml += `<option value="${coin.id}">${coin.name} (${coin.symbol})</option>`;
  });
  select.innerHTML = optionsHtml;
}

function formatMoney(amount, moneda) {
  if (typeof amount !== "number" || Number.isNaN(amount)) return "N/D";
  const cfg = CURRENCY_MAP[moneda] || CURRENCY_MAP.USD;
  return new Intl.NumberFormat(cfg.locale, {
    style: "currency",
    currency: cfg.currency,
    maximumFractionDigits: amount < 1 ? 6 : 2
  }).format(amount);
}

function formatTimestamp(unixSec) {
  if (!unixSec) return "Ahora mismo";
  return new Date(unixSec * 1000).toLocaleTimeString("es-MX", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function renderLoading() {
  const container = $("divResultado");
  if (!container) return;

  container.innerHTML = `
    <div class="card bg-dark border-secondary text-center py-4">
      <div class="card-body">
        <div class="spinner-border text-info" role="status"></div>
        <p class="small text-secondary mt-2 mb-0">Cotizando en tiempo real...</p>
      </div>
    </div>
  `;
}

function renderQuote(dataCoin, coinObj, moneda) {
  const container = $("divResultado");
  if (!container) return;

  const cfg = CURRENCY_MAP[moneda] || CURRENCY_MAP.USD;
  const vs = cfg.vs;
  const price = dataCoin?.[vs];

  if (typeof price !== "number") {
    container.innerHTML = `
      <div class="alert alert-secondary mb-0">
        No se encontraron datos de cotización para ${coinObj.symbol} / ${moneda}.
      </div>
    `;
    return;
  }

  const change24h = dataCoin?.[`${vs}_24h_change`];
  const changeText =
    typeof change24h === "number" ? `${change24h >= 0 ? "+" : ""}${change24h.toFixed(2)}%` : "N/D";
  const lastUpdated = formatTimestamp(dataCoin?.last_updated_at);

  container.innerHTML = `
    <div class="card bg-dark border-info">
      <div class="card-header bg-dark border-secondary d-flex justify-content-between align-items-center">
        <span class="fw-semibold text-info">${coinObj.name} (${coinObj.symbol}) → ${moneda}</span>
        <span class="badge text-bg-info">${moneda}</span>
      </div>
      <div class="card-body">
        <p class="fs-4 fw-bold mb-3">Precio: <span class="text-info">${formatMoney(price, moneda)}</span></p>
        <ul class="list-group list-group-flush">
          <li class="list-group-item bg-dark text-light border-secondary d-flex justify-content-between">
            <span class="text-secondary">Variación últimas 24 horas</span>
            <strong>${changeText}</strong>
          </li>
          <li class="list-group-item bg-dark text-light border-secondary d-flex justify-content-between">
            <span class="text-secondary">Última actualización</span>
            <strong>${lastUpdated}</strong>
          </li>
        </ul>
      </div>
    </div>
  `;
}

async function cotizar(moneda, coinId) {
  const coinObj = COINS.find((c) => c.id === coinId) || { id: coinId, symbol: coinId.toUpperCase(), name: coinId };
  const cfg = CURRENCY_MAP[moneda] || CURRENCY_MAP.USD;
  renderLoading();

  try {
    const params = new URLSearchParams({
      ids: coinId,
      vs_currencies: cfg.vs,
      include_24hr_change: "true",
      include_last_updated_at: "true"
    });

    const res = await fetch(`${COINGECKO_URL}?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al cotizar ${coinObj.symbol}`);
    }

    const data = await res.json();
    const info = data?.[coinId];

    setTimeout(() => {
      renderQuote(info, coinObj, moneda);
    }, 500);
  } catch (err) {
    console.error(err);
    const container = $("divResultado");
    if (container) container.innerHTML = "";
    notifyError("Error al cotizar", err.message);
  }
}

function cotizarMoneda() {
  const moneda = ($("moneda")?.value || "").trim();
  const cripto = ($("criptomoneda")?.value || "").trim();

  if (!moneda || !cripto) {
    notifyWarning("Campos incompletos", "Falta seleccionar moneda o criptomoneda.");
    return;
  }

  cotizar(moneda, cripto);
}

$("btnCotizar")?.addEventListener("click", cotizarMoneda);
$("moneda")?.addEventListener("change", () => {
  if ($("moneda")?.value && $("criptomoneda")?.value) cotizarMoneda();
});
$("criptomoneda")?.addEventListener("change", () => {
  if ($("moneda")?.value && $("criptomoneda")?.value) cotizarMoneda();
});

opcionesCriptomoneda();