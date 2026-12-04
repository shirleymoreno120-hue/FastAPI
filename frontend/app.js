const apiUrlInput = document.getElementById("apiUrl");
const saveApiBtn = document.getElementById("saveApiBtn");
const alertBox = document.getElementById("alertBox");

const loginSection = document.getElementById("loginSection");
const appSection = document.getElementById("appSection");
const loginForm = document.getElementById("loginForm");
const logoutBtn = document.getElementById("logoutBtn");

const movieForm = document.getElementById("movieForm");
const formTitle = document.getElementById("formTitle");
const movieIdInput = document.getElementById("movieId");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const moviesTableBody = document.getElementById("moviesTableBody");

const filterCategoryInput = document.getElementById("filterCategory");
const filterBtn = document.getElementById("filterBtn");
const clearFilterBtn = document.getElementById("clearFilterBtn");

let API_URL = localStorage.getItem("api_url") || "http://127.0.0.1:8000";
apiUrlInput.value = API_URL;

function getToken() {
  return localStorage.getItem("jwt_token");
}

function showAlert(msg, type = "success") {
  alertBox.textContent = msg;
  alertBox.className = `alert ${type}`;
  setTimeout(() => alertBox.classList.add("hidden"), 4000);
}

function updateUI() {
  const token = getToken();
  if (token) {
    loginSection.classList.add("hidden");
    appSection.classList.remove("hidden");
    loadMovies();
  } else {
    loginSection.classList.remove("hidden");
    appSection.classList.add("hidden");
  }
}

saveApiBtn.addEventListener("click", () => {
  API_URL = apiUrlInput.value.trim().replace(/\/+$/, "");
  localStorage.setItem("api_url", API_URL);
  showAlert(`URL guardada: ${API_URL}`);
  if (getToken()) loadMovies();
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Error al iniciar sesión");

    localStorage.setItem("jwt_token", data.token);
    showAlert("Sesión iniciada correctamente");
    updateUI();
  } catch (err) {
    showAlert(err.message, "error");
  }
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("jwt_token");
  resetForm();
  updateUI();
  showAlert("Sesión cerrada");
});

async function loadMovies(category = "") {
  const url = category
    ? `${API_URL}/movies/?category=${encodeURIComponent(category)}`
    : `${API_URL}/movies`;

  const headers = category ? {} : { Authorization: `Bearer ${getToken()}` };

  try {
    const res = await fetch(url, { headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Error al cargar películas");
    renderMovies(data);
  } catch (err) {
    showAlert(err.message, "error");
  }
}

function renderMovies(movies) {
  if (!movies.length) {
    moviesTableBody.innerHTML = `<tr><td colspan="7" class="empty">No hay películas registradas</td></tr>`;
    return;
  }

  moviesTableBody.innerHTML = movies
    .map(
      (m) => `
      <tr>
        <td>${m.id}</td>
        <td>${escapeHtml(m.title)}</td>
        <td>${escapeHtml(m.category)}</td>
        <td>${m.year}</td>
        <td>${m.rating}</td>
        <td>${escapeHtml(m.overview)}</td>
        <td>
          <button class="btn btn-warning" onclick='editMovie(${JSON.stringify(m)})'>Editar</button>
          <button class="btn btn-danger" onclick="deleteMovie(${m.id})">Eliminar</button>
        </td>
      </tr>`
    )
    .join("");
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

movieForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = movieIdInput.value;
  const payload = {
    title: document.getElementById("title").value.trim(),
    category: document.getElementById("category").value.trim(),
    year: Number(document.getElementById("year").value),
    rating: Number(document.getElementById("rating").value),
    overview: document.getElementById("overview").value.trim()
  };

  const method = id ? "PUT" : "POST";
  const url = id ? `${API_URL}/movies/${id}` : `${API_URL}/movies`;

  try {
    const res = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`
      },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Error al guardar película");

    showAlert(id ? "Película actualizada" : "Película creada");
    resetForm();
    loadMovies();
  } catch (err) {
    showAlert(err.message, "error");
  }
});

window.editMovie = function (movie) {
  movieIdInput.value = movie.id;
  document.getElementById("title").value = movie.title;
  document.getElementById("category").value = movie.category;
  document.getElementById("year").value = movie.year;
  document.getElementById("rating").value = movie.rating;
  document.getElementById("overview").value = movie.overview;
  formTitle.textContent = `✏️ Editando Película #${movie.id}`;
  cancelEditBtn.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
};

cancelEditBtn.addEventListener("click", resetForm);

function resetForm() {
  movieForm.reset();
  movieIdInput.value = "";
  formTitle.textContent = "➕ Nueva Película";
  cancelEditBtn.classList.add("hidden");
}

window.deleteMovie = async function (id) {
  if (!confirm(`¿Eliminar la película #${id}?`)) return;
  try {
    const res = await fetch(`${API_URL}/movies/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${getToken()}` }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.detail || "Error al eliminar");
    showAlert("Película eliminada");
    loadMovies();
  } catch (err) {
    showAlert(err.message, "error");
  }
};

filterBtn.addEventListener("click", () => {
  const cat = filterCategoryInput.value.trim();
  if (cat.length < 3) {
    showAlert("Ingresa al menos 3 caracteres para filtrar", "error");
    return;
  }
  loadMovies(cat);
});

clearFilterBtn.addEventListener("click", () => {
  filterCategoryInput.value = "";
  loadMovies();
});

updateUI();
