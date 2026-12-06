const API_URL = "https://jsonplaceholder.typicode.com";

let users = [];
let activeUser = null;
let activeUserTodos = [];

async function fetchTodosByUser(userId) {
  const res = await fetch(`${API_URL}/todos?userId=${userId}`);
  if (!res.ok) throw new Error(`Error al cargar todos del usuario ${userId}`);
  return await res.json();
}

function renderTodoRows(items) {
  if (!items.length) {
    return `
      <tr>
        <td colspan="3" class="text-center text-secondary py-3">
          No hay tareas que coincidan con el filtro.
        </td>
      </tr>
    `;
  }

  return items
    .map(
      (todo) => `
      <tr>
        <td>${todo.id}</td>
        <td>${todo.title}</td>
        <td>
          <span class="badge ${todo.completed ? "text-bg-success" : "text-bg-warning"}">
            ${todo.completed}
          </span>
        </td>
      </tr>
    `
    )
    .join("");
}

function renderUsersList() {
  const listEl = document.getElementById("usersList");

  listEl.innerHTML = users
    .map((user) => {
      const isActive = activeUser && user.id === activeUser.id;
      return `
        <button
          type="button"
          data-user-id="${user.id}"
          class="list-group-item list-group-item-action ${isActive ? "active" : ""}"
        >
          ${user.id}. ${user.name}
        </button>
      `;
    })
    .join("");

  listEl.querySelectorAll("[data-user-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectUser(Number(btn.dataset.userId));
    });
  });
}

function renderUserDetails(user, userTodos) {
  const { street, suite, city, zipcode, geo } = user.address;

  document.getElementById("userIdBadge").textContent = `ID: ${user.id}`;
  document.getElementById("userName").textContent = user.name;
  document.getElementById("userUsername").textContent = `@${user.username}`;
  document.getElementById("userEmail").textContent = user.email;
  document.getElementById("userPhone").textContent = user.phone;
  document.getElementById("userWebsite").textContent = user.website;
  document.getElementById("userAddress").textContent = `${street}, ${suite}, ${city}, ${zipcode}`;
  document.getElementById("userGeo").textContent = `Lat: ${geo.lat}, Lng: ${geo.lng}`;
  document.getElementById("userCompany").textContent = `${user.company.name} — "${user.company.catchPhrase}"`;

  document.getElementById("previewTodosTitle").textContent =
    `Todos relacionados (${userTodos.length})`;
  document.getElementById("previewTodosBody").innerHTML = renderTodoRows(userTodos);
}

function renderTodosModal(user, userTodos) {
  const searchValue = document.getElementById("modalSearchInput").value.trim().toLowerCase();
  const statusValue = document.getElementById("modalStatusFilter").value;

  const filtered = userTodos.filter((todo) => {
    const matchesTitle = todo.title.toLowerCase().includes(searchValue);
    const matchesStatus = statusValue === "all" || String(todo.completed) === statusValue;
    return matchesTitle && matchesStatus;
  });

  document.getElementById("todosModalLabel").textContent =
    `Todos — ${user.name} (ID: ${user.id})`;
  document.getElementById("modalTodosBody").innerHTML = renderTodoRows(filtered);
  document.getElementById("modalTodosCount").textContent =
    `Mostrando ${filtered.length} de ${userTodos.length} tareas del usuario ${user.id}`;
}

function renderResumenModal(user, userTodos) {
  const completedCount = userTodos.filter((t) => t.completed).length;
  const pendingCount = userTodos.length - completedCount;

  document.getElementById("resumenModalLabel").textContent =
    `Resumen — ${user.name} (ID: ${user.id})`;

  document.getElementById("resumenModalBody").innerHTML = `
    <tr><th>ID de Usuario</th><td>${user.id}</td></tr>
    <tr><th>Nombre / Usuario</th><td>${user.name} (@${user.username})</td></tr>
    <tr><th>Total de Todos</th><td>${userTodos.length}</td></tr>
    <tr><th>Completados (true)</th><td><span class="badge text-bg-success">${completedCount}</span></td></tr>
    <tr><th>Pendientes (false)</th><td><span class="badge text-bg-warning">${pendingCount}</span></td></tr>
    <tr><th>Ciudad / Compañía</th><td>${user.address.city} · ${user.company.name}</td></tr>
  `;
}

function setLoadingTodos() {
  const loadingRow = `
    <tr>
      <td colspan="3" class="text-center text-info py-3">Cargando todos desde la API...</td>
    </tr>
  `;
  document.getElementById("previewTodosBody").innerHTML = loadingRow;
  document.getElementById("modalTodosBody").innerHTML = loadingRow;
}

async function selectUser(userId) {
  const found = users.find((u) => u.id === Number(userId));
  if (!found) return;

  activeUser = found;
  document.getElementById("modalSearchInput").value = "";
  document.getElementById("modalStatusFilter").value = "all";

  renderUsersList();
  setLoadingTodos();

  try {
    activeUserTodos = await fetchTodosByUser(activeUser.id);
    renderUserDetails(activeUser, activeUserTodos);
    renderTodosModal(activeUser, activeUserTodos);
    renderResumenModal(activeUser, activeUserTodos);
  } catch (error) {
    console.error(error);
    const errRow = `
      <tr>
        <td colspan="3" class="text-center text-danger py-3">Error al consultar la API.</td>
      </tr>
    `;
    document.getElementById("previewTodosBody").innerHTML = errRow;
    document.getElementById("modalTodosBody").innerHTML = errRow;
  }
}

async function init() {
  document.getElementById("usersList").innerHTML = `
    <div class="list-group-item bg-dark text-info">Cargando usuarios...</div>
  `;

  try {
    const res = await fetch(`${API_URL}/users`);
    if (!res.ok) throw new Error("Error al cargar usuarios");
    users = await res.json();

    if (users.length > 0) {
      await selectUser(users[0].id);
    }
  } catch (error) {
    console.error(error);
    document.getElementById("usersList").innerHTML = `
      <div class="list-group-item bg-dark text-danger">No se pudieron cargar los usuarios.</div>
    `;
  }
}

document.getElementById("modalSearchInput").addEventListener("input", () => {
  if (activeUser) renderTodosModal(activeUser, activeUserTodos);
});

document.getElementById("modalStatusFilter").addEventListener("change", () => {
  if (activeUser) renderTodosModal(activeUser, activeUserTodos);
});

init();