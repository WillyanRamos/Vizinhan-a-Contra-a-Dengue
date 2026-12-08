const STORAGE_KEY = "vizinhanca_dengue_ocorrencias";
const USER_KEY = "vizinhanca_dengue_usuario";

let currentUser = null;
let selectedPhoto = null;
let toastTimeout = null;
const loginScreen = document.getElementById("loginScreen");
const app = document.getElementById("app");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const occurrenceForm = document.getElementById("occurrenceForm");

const occurrenceList = document.getElementById("occurrenceList");
const emptyMessage = document.getElementById("emptyMessage");

const photoInput = document.getElementById("photo");
const photoPreview = document.getElementById("photoPreview");
const previewImage = document.getElementById("previewImage");

function getOccurrences() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveOccurrences(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    showToast("Não foi possível salvar. A imagem pode ser muito grande.");
    return false;
  }
}
function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}
function showToast(message) {
  const toast = document.getElementById("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimeout);

  toastTimeout = setTimeout(() => {
    toast.classList.remove("show");
  }, 3500);
}

function enterApp(name, email) {
  currentUser = {
    name: name,
    email: email,
  };

  sessionStorage.setItem("demoUser", JSON.stringify(currentUser));

  loginScreen.classList.add("hidden");
  app.classList.remove("hidden");

  document.getElementById("userName").textContent = name;

  updateDashboard();
  renderOccurrences();

  showPage("home");
}

document.getElementById("demoLogin").addEventListener("click", () => {
  enterApp("Morador visitante", "visitante@demo.local");
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  if (!email || !password) {
    showToast("Preencha o e-mail e a senha.");
    return;
  }

  const savedUser = JSON.parse(localStorage.getItem(USER_KEY) || "null");

  if (savedUser && savedUser.email.toLowerCase() === email.toLowerCase()) {
    enterApp(savedUser.name, savedUser.email);
  } else {
    showToast("Para acessar sem cadastro, utilize a demonstração.");
  }
});

document.getElementById("showRegister").addEventListener("click", () => {
  loginForm.classList.add("hidden");
  registerForm.classList.remove("hidden");
  document.getElementById("showRegister").classList.add("hidden");
});

document.getElementById("showLogin").addEventListener("click", () => {
  registerForm.classList.add("hidden");
  loginForm.classList.remove("hidden");
  document.getElementById("showRegister").classList.remove("hidden");
});

registerForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const name = document.getElementById("registerName").value.trim();
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value;

  if (!name || !email || password.length < 6) {
    showToast("Confira os dados informados.");
    return;
  }

  const user = { name, email };

  try {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    enterApp(name, email);
    showToast("Cadastro demonstrativo realizado!");
  } catch {
    showToast("Não foi possível criar o cadastro.");
  }

  registerForm.reset();
});

document.getElementById("logoutButton").addEventListener("click", () => {
  sessionStorage.removeItem("demoUser");
  currentUser = null;

  app.classList.add("hidden");
  loginScreen.classList.remove("hidden");

  showToast("Você saiu da demonstração.");
});
function showPage(page) {
  const pages = {
    home: "homePage",
    register: "registerPage",
    occurrences: "occurrencesPage",
  };

  Object.values(pages).forEach((id) => {
    document.getElementById(id).classList.add("hidden");
  });

  document.getElementById(pages[page]).classList.remove("hidden");

  document.querySelectorAll(".nav-button").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });

  if (page === "occurrences") {
    renderOccurrences();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-button").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.page);
  });
});

document.querySelectorAll("[data-go]").forEach((button) => {
  button.addEventListener("click", () => {
    showPage(button.dataset.go);
  });
});

photoInput.addEventListener("change", () => {
  const file = photoInput.files[0];

  selectedPhoto = null;
  photoPreview.classList.add("hidden");

  if (!file) return;

  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    showToast("Selecione uma imagem JPG, PNG ou WEBP.");
    photoInput.value = "";
    return;
  }

  if (file.size > 1.5 * 1024 * 1024) {
    showToast("A imagem deve ter no máximo 1,5 MB.");
    photoInput.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    selectedPhoto = reader.result;
    previewImage.src = selectedPhoto;
    photoPreview.classList.remove("hidden");
  };

  reader.onerror = () => {
    showToast("Não foi possível ler a fotografia.");
    photoInput.value = "";
  };

  reader.readAsDataURL(file);
});

document.getElementById("removePhoto").addEventListener("click", () => {
  selectedPhoto = null;
  photoInput.value = "";
  previewImage.removeAttribute("src");
  photoPreview.classList.add("hidden");
});

occurrenceForm.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!currentUser) {
    showToast("Acesse o sistema primeiro.");
    return;
  }

  const description = document.getElementById("description").value.trim();
  const address = document.getElementById("address").value.trim();
  const neighborhood = document.getElementById("neighborhood").value.trim();

  const latitude = document.getElementById("latitude").value;
  const longitude = document.getElementById("longitude").value;

  if (!description || !address || !neighborhood) {
    showToast("Preencha todos os campos obrigatórios.");
    return;
  }

  if (description.length < 5) {
    showToast("Descreva o possível foco com mais detalhes.");
    return;
  }

  if (
    latitude !== "" &&
    (!Number.isFinite(Number(latitude)) ||
      Number(latitude) < -90 ||
      Number(latitude) > 90)
  ) {
    showToast("Informe uma latitude válida.");
    return;
  }

  if (
    longitude !== "" &&
    (!Number.isFinite(Number(longitude)) ||
      Number(longitude) < -180 ||
      Number(longitude) > 180)
  ) {
    showToast("Informe uma longitude válida.");
    return;
  }

  const occurrences = getOccurrences();

  const occurrence = {
    id: Date.now().toString(),
    description,
    address,
    neighborhood,
    latitude: latitude || null,
    longitude: longitude || null,
    photo: selectedPhoto,
    status: "pending",
    author: currentUser.name,
    createdAt: new Date().toISOString(),
  };

  const updated = [...occurrences, occurrence];

  if (!saveOccurrences(updated)) return;

  occurrenceForm.reset();

  selectedPhoto = null;
  photoPreview.classList.add("hidden");
  previewImage.removeAttribute("src");

  updateDashboard();

  showToast("Ocorrência registrada com sucesso!");

  showPage("occurrences");
});

occurrenceForm.addEventListener("reset", () => {
  selectedPhoto = null;
  photoPreview.classList.add("hidden");
  previewImage.removeAttribute("src");
});

function getStatusInfo(status) {
  const statuses = {
    pending: {
      label: "⚠ Aguardando análise",
      className: "pending",
    },
    progress: {
      label: "🔵 Em análise",
      className: "progress",
    },
    resolved: {
      label: "✓ Situação resolvida",
      className: "resolved",
    },
  };

  return statuses[status] || statuses.pending;
}

function renderOccurrences() {
  const occurrences = getOccurrences();

  const search = document
    .getElementById("searchInput")
    .value.trim()
    .toLowerCase();

  const filter = document.getElementById("statusFilter").value;

  const filtered = occurrences.filter((item) => {
    const text =
      `${item.description} ${item.address} ${item.neighborhood}`.toLowerCase();

    const matchesSearch = text.includes(search);
    const matchesStatus = filter === "all" || item.status === filter;

    return matchesSearch && matchesStatus;
  });

  occurrenceList.innerHTML = "";

  emptyMessage.classList.toggle("hidden", filtered.length > 0);

  filtered.forEach((item) => {
    const status = getStatusInfo(item.status);

    const card = document.createElement("article");
    card.className = "occurrence-card";

    const photo = item.photo
      ? `<img class="occurrence-photo"
                    src="${item.photo}"
                    alt="Fotografia enviada para a ocorrência">`
      : "";

    card.innerHTML = `
            <h3>Ocorrência #${escapeHTML(item.id.slice(-6))}</h3>

            <p><strong>Descrição:</strong>
                ${escapeHTML(item.description)}</p>

            <p><strong>Endereço:</strong>
                ${escapeHTML(item.address)}</p>

            <p><strong>Bairro:</strong>
                ${escapeHTML(item.neighborhood)}</p>

            <p><strong>Responsável pelo registro:</strong>
                ${escapeHTML(item.author)}</p>

            <p><strong>Data:</strong>
                ${new Date(item.createdAt).toLocaleDateString("pt-BR")}</p>

            ${photo}

            <span class="status ${status.className}">
                ${status.label}
            </span>

            <label for="status-${escapeHTML(item.id)}">
                Situação da ocorrência
            </label>

            <select class="status-select"
                    id="status-${escapeHTML(item.id)}"
                    data-status-id="${escapeHTML(item.id)}"
                    aria-label="Atualizar situação da ocorrência">

                <option value="pending"
                    ${item.status === "pending" ? "selected" : ""}>
                    Aguardando análise
                </option>

                <option value="progress"
                    ${item.status === "progress" ? "selected" : ""}>
                    Em análise
                </option>

                <option value="resolved"
                    ${item.status === "resolved" ? "selected" : ""}>
                    Resolvida
                </option>
            </select>

            <button class="delete-button"
                    data-delete-id="${escapeHTML(item.id)}">
                Excluir registro demonstrativo
            </button>
        `;

    occurrenceList.appendChild(card);
  });
}

document
  .getElementById("searchInput")
  .addEventListener("input", renderOccurrences);

document
  .getElementById("statusFilter")
  .addEventListener("change", renderOccurrences);

occurrenceList.addEventListener("change", (event) => {
  const id = event.target.dataset.statusId;

  if (!id) return;

  const occurrences = getOccurrences();

  const item = occurrences.find((item) => item.id === id);

  if (!item) return;

  item.status = event.target.value;

  if (saveOccurrences(occurrences)) {
    renderOccurrences();
    updateDashboard();
    showToast("Situação atualizada!");
  }
});

occurrenceList.addEventListener("click", (event) => {
  const id = event.target.dataset.deleteId;

  if (!id) return;

  const confirmed = confirm("Deseja excluir este registro demonstrativo?");

  if (!confirmed) return;

  const updated = getOccurrences().filter((item) => item.id !== id);

  if (saveOccurrences(updated)) {
    renderOccurrences();
    updateDashboard();
    showToast("Registro excluído.");
  }
});

function updateDashboard() {
  const occurrences = getOccurrences();

  const total = occurrences.length;

  const pending = occurrences.filter(
    (item) => item.status === "pending",
  ).length;

  const progress = occurrences.filter(
    (item) => item.status === "progress",
  ).length;

  const resolved = occurrences.filter(
    (item) => item.status === "resolved",
  ).length;

  document.getElementById("totalCount").textContent = total;
  document.getElementById("pendingCount").textContent = pending;
  document.getElementById("progressCount").textContent = progress;
  document.getElementById("resolvedCount").textContent = resolved;
}

function restoreSession() {
  try {
    const savedSession = JSON.parse(
      sessionStorage.getItem("demoUser") || "null",
    );

    if (savedSession && savedSession.name) {
      enterApp(savedSession.name, savedSession.email);
    }
  } catch {
    sessionStorage.removeItem("demoUser");
  }
}
restoreSession();
