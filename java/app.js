const API_URL = "https://jsonplaceholder.typicode.com";

let users = [];
let activeUser = null;
let activeUserTodos = [];
let activeUserPosts = [];
let activeUserAlbums = [];

const hasSwal = typeof Swal !== "undefined";

function notifyError(title, text) {
  if (hasSwal) {
    Swal.fire({
      icon: "error",
      title,
      text,
      background: "#212529",
      color: "#f8f9fa"
    });
  }
}

async function fetchTodosByUser(userId) {
  const res = await fetch(`${API_URL}/todos?userId=${userId}`);
  if (!res.ok) throw new Error(`Error al cargar todos del usuario ${userId}`);
  return await res.json();
}

async function fetchPostsByUser(userId) {
  const res = await fetch(`${API_URL}/posts?userId=${userId}`);
  if (!res.ok) throw new Error(`Error al cargar posts del usuario ${userId}`);
  return await res.json();
}

async function fetchAlbumsByUser(userId) {
  const res = await fetch(`${API_URL}/albums?userId=${userId}`);
  if (!res.ok) throw new Error(`Error al cargar álbumes del usuario ${userId}`);
  return await res.json();
}

async function fetchCommentsByPost(postId) {
  const res = await fetch(`${API_URL}/posts/${postId}/comments`);
  if (!res.ok) throw new Error(`Error al cargar comentarios del post ${postId}`);
  return await res.json();
}

async function fetchPhotosByAlbum(albumId) {
  const res = await fetch(`${API_URL}/albums/${albumId}/photos`);
  if (!res.ok) throw new Error(`Error al cargar fotos del álbum ${albumId}`);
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

async function verComentariosPost(postId, postTitle) {
  if (hasSwal) {
    Swal.fire({
      title: "Cargando comentarios...",
      allowOutsideClick: false,
      background: "#212529",
      color: "#f8f9fa",
      didOpen: () => Swal.showLoading()
    });
  }

  try {
    const comments = await fetchCommentsByPost(postId);

    const commentsHtml = comments.length
      ? comments
          .map(
            (c) => `
            <div class="border border-secondary rounded p-2 mb-2 bg-dark">
              <div class="fw-semibold text-info small text-capitalize">${c.name}</div>
              <div class="text-secondary small">${c.email}</div>
              <div class="small text-light mt-1">${c.body}</div>
            </div>
          `
          )
          .join("")
      : `<div class="text-secondary small">Este post no tiene comentarios.</div>`;

    if (hasSwal) {
      Swal.fire({
        title: `Comentarios del Post #${postId}`,
        html: `
          <div class="small text-secondary text-capitalize mb-3">${postTitle} (${comments.length})</div>
          <div class="text-start overflow-auto" style="max-height: 55vh;">${commentsHtml}</div>
        `,
        width: 700,
        confirmButtonText: "Cerrar",
        confirmButtonColor: "#0dcaf0",
        background: "#212529",
        color: "#f8f9fa"
      });
    }
  } catch (error) {
    console.error(error);
    notifyError("Error al cargar comentarios", error.message);
  }
}

function renderPostsSection(items) {
  const container = document.getElementById("previewPostsBody");
  if (!container) return;

  if (!items.length) {
    container.innerHTML = `<div class="text-secondary small py-2">Sin publicaciones.</div>`;
    return;
  }

  container.innerHTML = items
    .map(
      (post) => `
      <div class="border border-secondary rounded p-2 mb-2 bg-dark">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div>
            <div class="fw-semibold text-capitalize">${post.id}. ${post.title}</div>
            <div class="small text-secondary mt-1">${post.body}</div>
          </div>
          <button
            type="button"
            class="btn btn-sm btn-outline-info text-nowrap"
            data-post-id="${post.id}"
            data-post-title="${encodeURIComponent(post.title)}"
          >
            Ver comentarios
          </button>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-post-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      verComentariosPost(Number(btn.dataset.postId), decodeURIComponent(btn.dataset.postTitle));
    });
  });
}

async function verImagenesAlbum(albumId, albumTitle) {
  const grid = document.getElementById("albumPhotosGrid");

  if (hasSwal) {
    Swal.fire({
      title: "Cargando todas las imágenes...",
      allowOutsideClick: false,
      background: "#212529",
      color: "#f8f9fa",
      didOpen: () => Swal.showLoading()
    });
  }

  try {
    const photos = await fetchPhotosByAlbum(albumId);

    const cardsHtml = photos
      .map(
        (photo) => `
        <div class="col-6 col-sm-4 col-md-3">
          <div class="border border-secondary rounded p-1 h-100 bg-dark">
            <img
              src="${photo.thumbnailUrl}"
              alt="${photo.title}"
              class="img-fluid rounded w-100 mb-1"
              loading="lazy"
            />
            <div class="small text-truncate text-light" title="${photo.title}">#${photo.id} · ${photo.title}</div>
            <a href="${photo.url}" target="_blank" rel="noopener noreferrer" class="small text-info">
              Ver imagen completa
            </a>
          </div>
        </div>
      `
      )
      .join("");

    if (grid) {
      grid.innerHTML = `
        <div class="border border-info rounded p-2 bg-dark overflow-auto" style="max-height: 420px;">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <strong class="small text-info text-capitalize">Álbum #${albumId}: ${albumTitle}</strong>
            <span class="badge text-bg-info">${photos.length} fotos</span>
          </div>
          <div class="row g-2">${cardsHtml}</div>
        </div>
      `;
    }

    if (hasSwal) {
      Swal.fire({
        title: `Álbum #${albumId}`,
        html: `
          <div class="small text-secondary text-capitalize mb-2">${albumTitle} (${photos.length} fotos)</div>
          <div class="row g-2 text-start" style="max-height: 60vh; overflow-y: auto;">${cardsHtml}</div>
        `,
        width: 820,
        confirmButtonText: "Cerrar",
        confirmButtonColor: "#0dcaf0",
        background: "#212529",
        color: "#f8f9fa"
      });
    }
  } catch (error) {
    console.error(error);
    notifyError("Error al cargar imágenes", error.message);
  }
}

function renderAlbumsSection(items) {
  const container = document.getElementById("previewAlbumsBody");
  const grid = document.getElementById("albumPhotosGrid");
  if (!container) return;

  if (grid) grid.innerHTML = "";

  if (!items.length) {
    container.innerHTML = `<div class="text-secondary small py-2">Sin álbumes.</div>`;
    return;
  }

  container.innerHTML = items
    .map(
      (album) => `
      <div class="border border-secondary rounded p-2 mb-2 bg-dark d-flex justify-content-between align-items-center gap-2">
        <div class="text-capitalize small">
          <strong>#${album.id}</strong> · ${album.title}
        </div>
        <button
          type="button"
          class="btn btn-sm btn-outline-info text-nowrap"
          data-album-id="${album.id}"
          data-album-title="${encodeURIComponent(album.title)}"
        >
          Ver imágenes
        </button>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-album-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      verImagenesAlbum(Number(btn.dataset.albumId), decodeURIComponent(btn.dataset.albumTitle));
    });
  });
}

function renderUsersList() {
  const listEl = document.getElementById("usersList");
  if (!listEl) return;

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

function renderUserDetails(user, userTodos, userPosts, userAlbums) {
  const { street, suite, city, zipcode, geo } = user.address;

  const setText = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setText("userIdBadge", `ID: ${user.id}`);
  setText("userName", user.name);
  setText("userUsername", `@${user.username}`);
  setText("userEmail", user.email);
  setText("userPhone", user.phone);
  setText("userWebsite", user.website);
  setText("userAddress", `${street}, ${suite}, ${city}, ${zipcode}`);
  setText("userGeo", `Lat: ${geo.lat}, Lng: ${geo.lng}`);
  setText("userCompany", `${user.company.name} — "${user.company.catchPhrase}"`);

  setText("previewTodosTitle", `Todos relacionados (${userTodos.length})`);
  const todosBody = document.getElementById("previewTodosBody");
  if (todosBody) todosBody.innerHTML = renderTodoRows(userTodos);

  setText("previewPostsTitle", `Posts relacionados (${userPosts.length})`);
  setText("previewAlbumsTitle", `Álbumes relacionados (${userAlbums.length})`);

  renderPostsSection(userPosts);
  renderAlbumsSection(userAlbums);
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

function renderResumenModal(user, userTodos, userPosts, userAlbums) {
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
    <tr><th>Posts / Álbumes</th><td>${userPosts.length} posts · ${userAlbums.length} álbumes</td></tr>
    <tr><th>Ciudad / Compañía</th><td>${user.address.city} · ${user.company.name}</td></tr>
  `;
}

function setLoadingData() {
  const loadingRow = `
    <tr>
      <td colspan="3" class="text-center text-info py-3">Cargando datos desde la API...</td>
    </tr>
  `;
  document.getElementById("previewTodosBody").innerHTML = loadingRow;
  document.getElementById("modalTodosBody").innerHTML = loadingRow;

  const postsContainer = document.getElementById("previewPostsBody");
  const albumsContainer = document.getElementById("previewAlbumsBody");
  if (postsContainer) postsContainer.innerHTML = `<div class="text-info small py-2">Cargando posts...</div>`;
  if (albumsContainer) albumsContainer.innerHTML = `<div class="text-info small py-2">Cargando álbumes...</div>`;
}

async function selectUser(userId) {
  const found = users.find((u) => u.id === Number(userId));
  if (!found) return;

  activeUser = found;
  document.getElementById("modalSearchInput").value = "";
  document.getElementById("modalStatusFilter").value = "all";

  renderUsersList();
  setLoadingData();

  try {
    const [todos, posts, albums] = await Promise.all([
      fetchTodosByUser(activeUser.id),
      fetchPostsByUser(activeUser.id),
      fetchAlbumsByUser(activeUser.id)
    ]);

    activeUserTodos = todos;
    activeUserPosts = posts;
    activeUserAlbums = albums;

    renderUserDetails(activeUser, activeUserTodos, activeUserPosts, activeUserAlbums);
    renderTodosModal(activeUser, activeUserTodos);
    renderResumenModal(activeUser, activeUserTodos, activeUserPosts, activeUserAlbums);
  } catch (error) {
    console.error(error);
    notifyError("Error al consultar la API", error.message);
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
    notifyError("Error inicial", "No se pudieron cargar los usuarios.");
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