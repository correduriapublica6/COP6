(() => {
  const STORAGE_KEY = "control-avaluos.desktop.v3";
  const SESSION_KEY = "control-avaluos.desktop.session.v1";
  const CREDENTIALS_KEY = "control-avaluos.desktop.credentials.v1";
  const ROLE_STORAGE_KEY = "control-avaluos.desktop.roles.v1";
  const USER_STORAGE_KEY = "control-avaluos.desktop.users.v1";
  const RECEIPT_SEQUENCE_KEY = "control-avaluos.desktop.receipt-sequence.v1";
  const TECHNICAL_APPRAISALS_KEY = "control-avaluos.desktop.technical-appraisals.v1";
  const TECHNICAL_OBJECTIVES_KEY = "control-avaluos.desktop.technical-objectives.v1";
  const TASKS_KEY = "control-avaluos.desktop.tasks.v1";
  const PROFILE_AVATARS_KEY = "control-avaluos.desktop.profile-avatars.v1";
  const BACKUP_VERSION = 1;
  const USERS = ["Juan Manuel Barrera Martínez", "Gabriel Barrera Martínez", "Cesar Delgado Armendáriz", "Diana Barrera Rivera", "Francisco Gabriel Hernández Estrada", "Emmanuel Barrera Atilano", "Caridad Rojas Vázquez", "Ivan de Luna Aldape"];
  const DEFAULT_ROLE_BY_USER = { "Juan Manuel Barrera Martínez": "admin", "Francisco Gabriel Hernández Estrada": "admin", "Caridad Rojas Vázquez": "editor", "Ivan de Luna Aldape": "valuador" };
  const VALID_ROLES = ["admin", "editor", "viewer", "valuador", "auditor"];
  const LEGACY_KEYS = ["control-avaluos.desktop.v2", "control-avaluos.desktop.v1"];
  // En una instalación local, la API debe ser el mismo servidor que entrega el frontend.
  // Solo los despliegues externos conservan la API pública.
  const localHost = /^(localhost|127\.0\.0\.1|192\.168\..*|10\..*|172\.(1[6-9]|2\d|3[0-1])\..*)$/i.test(window.location.hostname) || window.location.hostname === "";
  const API_BASE_URL = localHost ? `${window.location.origin}/api` : "https://api.cp6coahuila.com/api";
  const today = () => new Date().toISOString().slice(0, 10);
  const initialDraft = { numeroAvaluo: "", usuario: "", asesorValuador: "", tipoBien: "", tipoAvaluo: "", solicitante: "", valorAvaluo: "", seEntregoA: "", pagoEntregadoA: "", observacion: "", fechaAvaluo: today(), pagado: false, montoPagado: 0, metodoPago: "", fechaPago: "" };

  let records = loadRecords();
  let technicalAppraisals = loadTechnicalAppraisals();
  let tasks = loadTasks();
  let serverOnline = false;
  let remoteUsers = null;
  let notarias = [];
  let authorizedAppraisalNumbers = [];
  let operationalView = "todos";
  let receptionPage = 1;
  let searchPage = 1;
  let selectedSearchItemId = "";
  const AVALUOS_PAGE_SIZE = 5;
  const SEARCH_PAGE_SIZE = 7;
  let activeAppView = "avaluos";
  let activeSessionUser = "";
  let workspaceSelectedUser = "__all";
  let profileRequestsPage = 1;
  let profileQuickFilter = "";
  let homeRequestFilter = "todos";
  let homeRequestsPage = 1;
  let homeDateFilter = "week";
  const HOME_REQUESTS_PAGE_SIZE = 5;
  const PROFILE_REQUESTS_PAGE_SIZE = 5;
  let notifications = [];
  let pendingCredentialAuthorization = null;
  let editingId = null;
  let receptionReadOnly = false;
  let serverMonitorId = null;
  let versionMonitorId = null;
  let stateLoadPromise = null;
  let stateLoadUser = "";
  let validationRegistryPage = 1;
  const VALIDATION_PAGE_SIZE = 10;
  let validationRegistryRows = [];
  let validationRegistryRequest = 0;

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const recordEditor = $("#recordEditor");
  const form = $("#recordForm");
  const paidInput = $("#paidInput");
  const paymentDetails = $("#paymentDetails");
  const numberInput = $("#numeroInput");
  const receptionSearchButton = $("#receptionSearchButton");
  const receptionClearButton = $("#receptionClearButton");
  const avaluoDateInput = $("#avaluoDateInput");
  const amountInput = $("#amountInput");
  const methodInput = $("#methodInput");
  const paymentDeliveredToInput = $("#paymentDeliveredToInput");
  const paymentDateInput = $("#paymentDateInput");
  const searchInput = $("#searchInput");
  const loginScreen = $("#loginScreen");
  const adminAccessDialog = $("#adminAccessDialog");
  const loginForm = $("#loginForm");
  const loginUser = $("#loginUser");
  const loginPassword = $("#loginPassword");
  const loginMessage = $("#loginMessage");
  const appShell = $("#appShell");
  const activeUser = $("#activeUser");
  const activeUserRole = $("#activeUserRole");
  const credentialDialog = $("#credentialDialog");
  const credentialForm = $("#credentialForm");
  const credentialUser = $("#credentialUser");
  const credentialCurrentPassword = $("#credentialCurrentPassword");
  const credentialPassword = $("#credentialPassword");
  const credentialPasswordConfirm = $("#credentialPasswordConfirm");
  const credentialMessage = $("#credentialMessage");
  const manageUsersButton = $("#manageUsersButton");
  const PROFILE_AVATAR_COLORS = ["#1e3a8a", "#0f766e", "#7c3aed", "#9f1239", "#92400e", "#334155", "#166534", "#374151"];
  const PROFILE_AVATAR_ACCENTS = ["#93c5fd", "#99f6e4", "#ddd6fe", "#fda4af", "#fde68a", "#cbd5e1", "#bbf7d0", "#fbcfe8"];
  function profileAvatarSvg(index) {
    const bg = PROFILE_AVATAR_COLORS[index % PROFILE_AVATAR_COLORS.length];
    const accent = PROFILE_AVATAR_ACCENTS[index % PROFILE_AVATAR_ACCENTS.length];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="64" fill="${bg}"/><circle cx="64" cy="43" r="25" fill="${accent}" opacity=".96"/><path d="M23 112c5-27 20-41 41-41s36 14 41 41" fill="${accent}" opacity=".96"/><circle cx="102" cy="24" r="14" fill="#fff" opacity=".18"/></svg>`;
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }
  const PROFILE_AVATARS = PROFILE_AVATAR_COLORS.map((_, index) => profileAvatarSvg(index));
  function loadProfileAvatars() { try { return JSON.parse(localStorage.getItem(PROFILE_AVATARS_KEY) || "{}") || {}; } catch { return {}; } }
  function saveProfileAvatarLocal(user, avatar) { const saved = loadProfileAvatars(); saved[user] = avatar; localStorage.setItem(PROFILE_AVATARS_KEY, JSON.stringify(saved)); }
  function getProfileAvatar(user) { return remoteUsers?.find((item) => item.name === user)?.profileAvatar || loadProfileAvatars()[user] || ""; }
  async function saveProfileAvatar(user, avatar) {
    const remoteUser = remoteUsers?.find((item) => item.name === user);
    if (serverOnline && remoteUser) {
      const saved = await apiRequest(`/users/${encodeURIComponent(remoteUser.id)}/profile-avatar`, { method: "PUT", body: JSON.stringify({ profileAvatar: avatar }) });
      remoteUsers = remoteUsers.map((item) => item.id === saved.id ? { ...item, ...saved } : item);
      saveProfileAvatarLocal(user, avatar);
      return saved;
    }
    saveProfileAvatarLocal(user, avatar);
    return null;
  }
  function applyProfileAvatar(user, avatar = getProfileAvatar(user)) {
    // El acceso del navbar siempre usa el mismo icono de línea que las demás herramientas.
    const image = $("#profileAvatarImage");
    const fallback = $("#profileButton .user-icon");
    if (image) image.hidden = true;
    if (fallback) { fallback.hidden = false; fallback.removeAttribute("hidden"); }
  }
  function renderProfileAvatarGallery(selected = getProfileAvatar(activeSessionUser)) {
    const gallery = $("#profileAvatarGallery");
    if (!gallery) return;
    gallery.innerHTML = PROFILE_AVATARS.map((avatar, index) => `<button type="button" class="profile-avatar-option${avatar === selected ? " is-selected" : ""}" data-profile-avatar="${index}" aria-label="Seleccionar avatar ${index + 1}"><img src="${avatar}" alt="Avatar profesional ${index + 1}"></button>`).join("");
    gallery.querySelectorAll("[data-profile-avatar]").forEach((button) => button?.addEventListener("click", () => {
      const avatar = PROFILE_AVATARS[Number(button.dataset.profileAvatar)];
      gallery.querySelectorAll(".profile-avatar-option").forEach((item) => item.classList.toggle("is-selected", item === button));
      gallery.dataset.selectedAvatar = avatar;
      const hero = $("#profileAvatarHeroImage");
      if (hero) hero.src = avatar;
      applyProfileAvatar(activeSessionUser, avatar);
      saveProfileAvatar(activeSessionUser, avatar).catch((error) => window.alert(error.message || "No fue posible guardar la imagen de perfil."));
    }));
    gallery.dataset.selectedAvatar = selected;
  }

  function normalizeNumber(value) { return String(value || "").replace(/\D/g, "").slice(0, 4); }
  function normalizeRecord(record) {
    const now = today();
    return { ...initialDraft, ...record, numeroAvaluo: normalizeNumber(record.numeroAvaluo), seEntregoA: record.seEntregoA ?? record.referencia ?? "", pagoEntregadoA: record.pagoEntregadoA ?? "", fechaAvaluo: record.fechaAvaluo ?? record.creadoEn?.slice(0, 10) ?? now, fechaPago: record.fechaPago ?? (record.pagado ? record.actualizadoEn?.slice(0, 10) ?? now : ""), metodoPago: record.metodoPago ?? "", creadoEn: record.creadoEn ?? new Date().toISOString(), actualizadoEn: record.actualizadoEn ?? record.creadoEn ?? new Date().toISOString() };
  }
  function loadRecords() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || LEGACY_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed.map(normalizeRecord) : [];
    } catch { return []; }
  }
  const saveRecords = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  function loadTechnicalAppraisals() {
    try {
      const saved = JSON.parse(localStorage.getItem(TECHNICAL_APPRAISALS_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch { return []; }
  }
  function stripInlineImages(value) {
    if (Array.isArray(value)) return value.map(stripInlineImages);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([key, nested]) => {
      if (["dataUrl", "localizacionFoto", "fotografia", "foto", "data"].includes(key) && typeof nested === "string" && nested.startsWith("data:")) return [key, ""];
      return [key, stripInlineImages(nested)];
    }));
  }
  const saveTechnicalAppraisals = () => localStorage.setItem(TECHNICAL_APPRAISALS_KEY, JSON.stringify(technicalAppraisals.map(stripInlineImages)));
  function loadTasks() { try { const saved = JSON.parse(localStorage.getItem(TASKS_KEY) || "[]"); return Array.isArray(saved) ? saved : []; } catch { return []; } }
  const saveTasks = () => localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
  function setServerStatus(status) {
    const normalized = status === "online" ? "online" : status === "checking" ? "checking" : "offline";
    serverOnline = normalized === "online";
    document.body.dataset.serverStatus = normalized;
    const label = $("#serverStatusLabel");
    const usersConnectionLabel = $("#usersConnectionLabel");
    const indicator = $("#serverConnectionStatus");
    if (label) label.textContent = normalized === "online" ? "En línea" : normalized === "checking" ? "Comprobando servidor" : "Sin conexión";
    if (usersConnectionLabel) usersConnectionLabel.textContent = normalized === "online" ? "En línea" : normalized === "checking" ? "Comprobando servidor" : "Sin conexión";
    if (indicator) indicator.title = normalized === "online" ? "Conectado al servidor de Recepción; los datos se sincronizan con la base central." : normalized === "checking" ? "Comprobando conexión con el servidor de Recepción." : "No se puede acceder al servidor de Recepción; los datos no se están sincronizando.";
    const profileConnection = $("#profileConnectionBadge");
    const profileConnectionLabel = $("#profileConnectionStatus");
    if (profileConnection) profileConnection.dataset.connectionState = normalized;
    if (profileConnectionLabel) profileConnectionLabel.textContent = normalized === "online" ? "En línea" : normalized === "checking" ? "Comprobando conexión" : "Sin conexión";
  }
  function loadTechnicalObjectives() {
    try {
      const saved = JSON.parse(localStorage.getItem(TECHNICAL_OBJECTIVES_KEY) || "[]");
      const local = Array.isArray(saved) ? saved.map((value) => String(value).trim()).filter(Boolean) : [];
      const shared = technicalAppraisals.map((appraisal) => String(appraisal?.objetivoAvaluo || "").trim()).filter(Boolean);
      return [...new Set([...local, ...shared])];
    } catch { return []; }
  }
  function saveTechnicalObjectives(values) { localStorage.setItem(TECHNICAL_OBJECTIVES_KEY, JSON.stringify([...new Set(values.map((value) => String(value).trim()).filter(Boolean))])); }
  const wait = (milliseconds) => new Promise((resolve) => window.setTimeout(resolve, milliseconds));
  async function apiRequest(endpoint, options = {}) {
    const maxAttempts = Number.isFinite(options.retries) ? Math.max(1, Math.min(4, options.retries + 1)) : 3;
    const { retries: _retries, ...requestOptions } = options;
    let response;
    let lastError;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      try {
        const isFormData = typeof FormData !== "undefined" && requestOptions.body instanceof FormData;
        const requestHeaders = { ...(isFormData ? {} : { "Content-Type": "application/json" }), ...(activeSessionUser ? { "X-User-Name": encodeURIComponent(activeSessionUser) } : {}), ...(requestOptions.headers || {}) };
        response = await fetch(`${API_BASE_URL}${endpoint}`, { ...requestOptions, cache: "no-store", headers: requestHeaders });
        if (response.ok || ![429, 502, 503, 504].includes(response.status) || attempt === maxAttempts) break;
        lastError = new Error(`Servidor temporalmente no disponible (${response.status}).`);
      } catch (error) {
        lastError = error;
        if (attempt === maxAttempts) break;
      }
      await wait(450 * attempt);
    }
    if (!response) {
      setServerStatus("offline");
      throw new Error("Sin conexión con el servidor de Recepción después de varios intentos. Verifica que esté encendido y que la dirección de red sea correcta.");
    }
    setServerStatus("online");
    if (!response.ok) {
      let detail = lastError?.message || "No se pudo completar la operación en el servidor.";
      try { detail = (await response.json()).error || detail; } catch {}
      if (/tipo de avalúo técnico no es válido/i.test(detail)) {
        detail = "El servidor de Recepción está desactualizado y no reconoce Mobiliario y Bienes Diversos. Reemplaza local-server/server.mjs con la versión actualizada y reinícialo sin borrar la carpeta data.";
      }
      throw new Error(detail);
    }
    return response.status === 204 ? null : response.json();
  }
  function startServerMonitor() {
    if (serverMonitorId) return;
    serverMonitorId = window.setInterval(async () => {
      if (editingId || document.hidden || !activeSessionUser || stateLoadPromise) return;
      const monitoredUser = activeSessionUser;
      try {
        const latestState = await apiRequest("/state");
        if (monitoredUser !== activeSessionUser) return;
        const latestRecords = Array.isArray(latestState.records) ? latestState.records : [];
        const latestAppraisals = Array.isArray(latestState.appraisals) ? latestState.appraisals : [];
        const latestTasks = Array.isArray(latestState.tasks) ? latestState.tasks : [];
        const latestServiceRequests = scopeServiceRequestsForActiveUser(Array.isArray(latestState.serviceRequests) ? latestState.serviceRequests : (Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : []));
        const latestAuthorizedFolios = Array.isArray(latestState.authorizedAppraisalNumbers) ? latestState.authorizedAppraisalNumbers.map(normalizeNumber).sort() : [];
        const latestSignature = JSON.stringify({ records: latestRecords.map((record) => `${record.id}:${record.actualizadoEn || record.updatedAt || ""}`), appraisals: latestAppraisals.map((appraisal) => `${appraisal.id}:${appraisal.actualizadoEn || appraisal.updatedAt || ""}`), tasks: latestTasks.map((task) => `${task.id}:${task.completed}:${task.actualizadoEn || task.updatedAt || ""}`), serviceRequests: latestServiceRequests.map((item) => `${item.id}:${item.numeroAvaluo || ""}:${item.estado || ""}:${item.actualizadoEn || item.updatedAt || ""}`), authorizedFolios: latestAuthorizedFolios });
        const currentSignature = JSON.stringify({ records: records.map((record) => `${record.id}:${record.actualizadoEn || record.updatedAt || ""}`), appraisals: technicalAppraisals.map((appraisal) => `${appraisal.id}:${appraisal.actualizadoEn || appraisal.updatedAt || ""}`), tasks: tasks.map((task) => `${task.id}:${task.completed}:${task.actualizadoEn || task.updatedAt || ""}`), serviceRequests: (window.__controlSolicitudes || []).map((item) => `${item.id}:${item.numeroAvaluo || ""}:${item.estado || ""}:${item.actualizadoEn || item.updatedAt || ""}`), authorizedFolios: authorizedAppraisalNumbers.map(normalizeNumber).sort() });
        if (latestSignature !== currentSignature) {
          records = latestRecords.map(normalizeRecord);
          technicalAppraisals = latestAppraisals;
          tasks = latestTasks;
          window.__controlSolicitudes = latestServiceRequests;
          authorizedAppraisalNumbers = latestAuthorizedFolios;
          window.__controlAuthorizedFolios = authorizedAppraisalNumbers;
          saveRecords();
          saveTechnicalAppraisals();
          saveTasks();
          window.dispatchEvent(new CustomEvent("control-avaluos:technical-appraisals-updated"));
          renderWelcomeTasks();
          renderAdminHome();
          render();
          window.dispatchEvent(new CustomEvent("control-avaluos:state-ready", { detail: { user: activeSessionUser } }));
        }
        // Repintar también cuando el servidor devuelve la misma firma inicial.
        renderAdminHome();
      } catch {
        setServerStatus("offline");
      }
    }, 2000);
  }
  async function loadRemoteState() {
    const requestedUser = activeSessionUser;
    if (stateLoadPromise) {
      if (stateLoadUser === requestedUser) return stateLoadPromise;
      await stateLoadPromise;
      if (requestedUser !== activeSessionUser) return;
      return loadRemoteState();
    }
    stateLoadUser = requestedUser;
    setServerStatus("checking");
    stateLoadPromise = (async () => {
      try {
        const remoteState = await apiRequest("/state");
        // Una respuesta iniciada antes del Login no debe sobrescribir la sesión nueva.
        if (requestedUser !== activeSessionUser) return;
        if (!Array.isArray(remoteState.records)) throw new Error("La respuesta del servidor no contiene registros válidos.");
        records = remoteState.records.map(normalizeRecord);
        technicalAppraisals = Array.isArray(remoteState.appraisals) ? remoteState.appraisals : loadTechnicalAppraisals();
        tasks = Array.isArray(remoteState.tasks) ? remoteState.tasks : loadTasks();
        window.__controlSolicitudes = scopeServiceRequestsForActiveUser(Array.isArray(remoteState.serviceRequests) ? remoteState.serviceRequests : (window.__controlSolicitudes || []));
        remoteUsers = Array.isArray(remoteState.users) ? remoteState.users : remoteUsers;
        notarias = Array.isArray(remoteState.notarias) ? remoteState.notarias : [];
        authorizedAppraisalNumbers = Array.isArray(remoteState.authorizedAppraisalNumbers) ? remoteState.authorizedAppraisalNumbers : [];
        window.__controlNotarias = notarias;
        window.__controlAuthorizedFolios = authorizedAppraisalNumbers;
        saveRecords(); saveTechnicalAppraisals(); saveTasks();
        setServerStatus("online");
        syncUserOptions(); syncCredentialSetupVisibility();
        if (activeSessionUser) { applyRoleUi(); renderAuthorizedFolios(); refreshNotifications(); }
        render(); renderWelcomeTasks(); renderAdminHome(); renderProfileDashboard();
        window.dispatchEvent(new CustomEvent("control-avaluos:state-ready", { detail: { user: activeSessionUser } }));
        renderValidationRegistry();
      } catch {
        if (requestedUser !== activeSessionUser) return;
        setServerStatus("offline");
        render(); renderAdminHome();
      } finally {
        startServerMonitor();
      }
    })();
    try { await stateLoadPromise; } finally { stateLoadPromise = null; }
  }
  async function saveRemoteRecord(record, editing) {
    if (!serverOnline) throw new Error("No fue posible comunicarse con el servidor de Recepción. Inicia el servidor y verifica /api/health antes de guardar.");
    const saved = await apiRequest(editing ? `/records/${encodeURIComponent(record.id)}` : "/records", { method: editing ? "PUT" : "POST", body: JSON.stringify(record) });
    return normalizeRecord(saved);
  }
  async function deleteRemoteRecord(id) {
    if (serverOnline) await apiRequest(`/records/${encodeURIComponent(id)}`, { method: "DELETE" });
  }
  async function saveTechnicalAppraisal(appraisal) {
    const existing = technicalAppraisals.find((item) => item.id === appraisal.id);
    const payload = existing ? { ...appraisal, numeroAvaluo: existing.numeroAvaluo || appraisal.numeroAvaluo, creadoPor: existing.creadoPor || appraisal.creadoPor, creadoPorNombre: existing.creadoPorNombre || appraisal.creadoPorNombre, creadoEn: existing.creadoEn || appraisal.creadoEn } : appraisal;
    const exists = Boolean(existing);
    const saved = await apiRequest(exists ? `/appraisals/${encodeURIComponent(appraisal.id)}` : "/appraisals", { method: exists ? "PUT" : "POST", body: JSON.stringify(payload) });
    technicalAppraisals = [saved, ...technicalAppraisals.filter((item) => item.id !== saved.id)];
    saveTechnicalAppraisals();
    window.dispatchEvent(new CustomEvent("control-avaluos:technical-appraisals-updated"));
    return saved;
  }
  async function saveTask(task, editing = false) {
    if (!serverOnline) {
      tasks = editing ? tasks.map((item) => item.id === task.id ? task : item) : [task, ...tasks];
      saveTasks();
      return task;
    }
    const saved = await apiRequest(editing ? `/tasks/${encodeURIComponent(task.id)}` : "/tasks", { method: editing ? "PUT" : "POST", body: JSON.stringify(task) });
    tasks = editing ? tasks.map((item) => item.id === saved.id ? saved : item) : [saved, ...tasks];
    saveTasks();
    return saved;
  }
  async function deleteTask(id) {
    if (serverOnline) await apiRequest(`/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });
    tasks = tasks.filter((item) => item.id !== id);
    saveTasks();
  }
  async function deleteTechnicalAppraisal(id) {
    if (!serverOnline) {
      technicalAppraisals = technicalAppraisals.filter((item) => item.id !== id);
      saveTechnicalAppraisals();
      window.dispatchEvent(new CustomEvent("control-avaluos:technical-appraisals-updated"));
      return;
    }
    await apiRequest(`/appraisals/${encodeURIComponent(id)}`, { method: "DELETE" });
    technicalAppraisals = technicalAppraisals.filter((item) => item.id !== id);
    saveTechnicalAppraisals();
    window.dispatchEvent(new CustomEvent("control-avaluos:technical-appraisals-updated"));
  }
  async function getNextTechnicalFolio(year) {
    const normalizedYear = String(year || new Date().getFullYear()).replace(/\D/g, "").slice(0, 4) || String(new Date().getFullYear());
    if (serverOnline) {
      try {
        const response = await apiRequest(`/appraisals/next-folio?year=${encodeURIComponent(normalizedYear)}`);
        return response.folio;
      } catch {}
    }
    const matcher = new RegExp(`^(\\d{4})/${normalizedYear}$`);
    const highest = technicalAppraisals.reduce((current, appraisal) => {
      const match = String(appraisal.numeroAvaluo || "").match(matcher);
      return match ? Math.max(current, Number(match[1])) : current;
    }, 14);
    return `${String(Math.max(15, highest + 1)).padStart(4, "0")}/${normalizedYear}`;
  }
  function normalizeUserName(value) { return String(value || "").trim().replace(/\s+/g, " "); }
  function loadAddedUsers() {
    try {
      const saved = JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? [...new Set(saved.map(normalizeUserName).filter((user) => user.length >= 3 && user.length <= 90 && !USERS.includes(user)))] : [];
    } catch { return []; }
  }
  function saveAddedUsers(users) { localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users)); }
  const prioritizeJuan = (names) => [...new Set(names)].sort((a, b) => (/juan manuel barrera mart[ií]nez/i.test(a) ? 0 : 1) - (/juan manuel barrera mart[ií]nez/i.test(b) ? 0 : 1) || a.localeCompare(b, "es"));
  const allUsers = () => remoteUsers?.length ? prioritizeJuan(remoteUsers.map((user) => user.name)) : prioritizeJuan([...USERS, ...loadAddedUsers()]);
  function loadRoles() {
    try {
      const saved = JSON.parse(localStorage.getItem(ROLE_STORAGE_KEY) || "{}");
      const roles = { ...DEFAULT_ROLE_BY_USER };
      Object.entries(saved && typeof saved === "object" ? saved : {}).forEach(([user, role]) => {
        if (allUsers().includes(user) && DEFAULT_ROLE_BY_USER[user] !== "admin" && VALID_ROLES.includes(role)) roles[user] = role;
      });
      return roles;
    } catch { return { ...DEFAULT_ROLE_BY_USER }; }
  }
  function saveRoles(roles) { localStorage.setItem(ROLE_STORAGE_KEY, JSON.stringify(roles)); }
  const roleFor = (user) => {
    const normalizedUser = normalizeUserName(user).toLocaleLowerCase("es-MX");
    const canonicalUser = Object.keys(DEFAULT_ROLE_BY_USER).find((name) => normalizeUserName(name).toLocaleLowerCase("es-MX") === normalizedUser) || user;
    if (DEFAULT_ROLE_BY_USER[canonicalUser] === "admin") return "admin";
    const remoteMatch = remoteUsers?.length ? remoteUsers.find((item) => normalizeUserName(item.name).toLocaleLowerCase("es-MX") === normalizedUser) : null;
    const role = remoteMatch?.role || loadRoles()[canonicalUser];
    return VALID_ROLES.includes(role) ? role : "viewer";
  };
  function assignedToActiveValuator(item) {
    if (roleFor(activeSessionUser) !== "valuador") return true;
    const active = normalizeUserName(activeSessionUser).toLocaleLowerCase("es-MX");
    return [item?.asesor, item?.valuadorAsignado, item?.valuador, item?.asesorValuador, item?.usuario, item?.creadoPor, item?.creadoPorNombre]
      .map((value) => normalizeUserName(value).toLocaleLowerCase("es-MX"))
      .filter(Boolean)
      .includes(active);
  }
  function scopeServiceRequestsForActiveUser(items) {
    const list = Array.isArray(items) ? items : [];
    return roleFor(activeSessionUser) === "valuador" ? list.filter((item) => workspaceUserMatches(item, activeSessionUser)) : list;
  }
  const roleLabel = (role) => ({ admin: "Administrador", editor: "Editor(a)", viewer: "Solo lectura", valuador: "Valuador", auditor: "Auditor" }[role] || "Solo lectura");
  const isAdmin = () => roleFor(activeSessionUser) === "admin";
  const canEdit = () => ["admin", "editor", "valuador", "auditor"].includes(roleFor(activeSessionUser));
  const canEditReception = () => ["admin", "editor", "valuador", "auditor"].includes(roleFor(activeSessionUser));
  const canViewReception = () => Boolean(activeSessionUser);
  const canCreateTask = () => ["admin", "editor", "valuador", "auditor"].includes(roleFor(activeSessionUser));
  const canViewSummary = () => ["admin", "editor", "auditor"].includes(roleFor(activeSessionUser));
  const canAuthorizeFolios = () => ["admin", "auditor"].includes(roleFor(activeSessionUser));
  const canViewFePublica = () => ["admin", "editor", "auditor"].includes(roleFor(activeSessionUser));
  const canViewRequests = () => ["admin", "editor", "valuador", "auditor"].includes(roleFor(activeSessionUser));
  const escapeHtml = (value) => String(value || "").replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" }[character]));
  const formatCurrency = (amount) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(amount) || 0);
  const parseMoney = (value) => Number(String(value ?? "").replace(/[^0-9.-]/g, "")) || 0;
  function formatMoneyInput(input) { if (!input) return; const raw = String(input.value || ""); const digits = raw.replace(/[^0-9.]/g, ""); if (!digits) { input.value = ""; return; } const parts = digits.split("."); const whole = parts.shift().replace(/^0+(?=\d)/, "") || "0"; const decimals = parts.join("").slice(0, 2); input.value = `$${Number(whole).toLocaleString("en-US")}${decimals ? `.${decimals}` : ""}`; }
  function bindMoneyInputs() { document.querySelectorAll("[data-money-input], #appraisalValueInput, #amountInput").forEach((input) => { if (input.dataset.moneyBound === "true") return; input.dataset.moneyBound = "true"; input.addEventListener("input", () => formatMoneyInput(input)); input.addEventListener("blur", () => { if (input.value) formatMoneyInput(input); }); }); if (document.body.dataset.moneyDelegated !== "true") { document.body.dataset.moneyDelegated = "true"; document.addEventListener("input", (event) => { const input = event.target; if (input instanceof HTMLInputElement && input.matches("[data-money-input]")) formatMoneyInput(input); }); } }
  const formatDate = (value) => value ? new Intl.DateTimeFormat("es-MX", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${value.slice(0, 10)}T12:00:00`)) : "Sin fecha";
  const formatTaskDate = (value) => value ? formatDate(value) : "Pendiente";
  function syncUserOptions() {
    const users = allUsers();
    const targets = [loginUser, credentialUser, $("#inlineCredentialUser"), form.elements.namedItem("usuario"), $("#taskAssignedTo")].filter(Boolean);
    targets.forEach((select) => {
      const selected = select.value;
      const firstOption = select.querySelector('option[value=""]');
      const prompt = firstOption ? firstOption.textContent : "Selecciona un usuario";
      select.innerHTML = `<option value="">${escapeHtml(prompt)}</option>${users.map((user) => `<option value="${escapeHtml(user)}">${escapeHtml(user)}</option>`).join("")}`;
      if (users.includes(selected)) select.value = selected;
      select.__customWrapper?.__syncCustomOptions?.();
    });
    syncAdminLoginPreview();
  }
  function syncAdminLoginPreview() {
    const preview = $("#adminSelectedUser");
    if (!preview) return;
    const selected = String(loginUser?.value || "").trim();
    const name = preview.querySelector("strong");
    const detail = preview.querySelector("small");
    if (!selected) {
      if (name) name.textContent = "Selecciona un usuario";
      if (detail) detail.textContent = "Personal autorizado";
      preview.classList.remove("has-selection");
      return;
    }
    const remote = Array.isArray(remoteUsers) ? remoteUsers.find((item) => String(item.name || "") === selected) : null;
    if (name) name.textContent = selected;
    if (detail) detail.textContent = `${roleLabel(roleFor(selected))} · ${remote?.email || "Correo no registrado"}`;
    preview.classList.add("has-selection");
  }

  function workspaceUserMatches(item, selected = workspaceSelectedUser) {
    if (selected === "__all") return true;
    const normalize = (value) => normalizeUserName(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-MX");
    const normalized = normalize(selected);
    const remote = Array.isArray(remoteUsers) ? remoteUsers.find((user) => normalize(user.name) === normalized) : null;
    const selectedAliases = new Set([normalized, normalize(remote?.email)].filter(Boolean));
    const matchesUser = (value) => selectedAliases.has(normalize(value));
    const assignedValue = [item?.valuadorAsignado, item?.asesor, item?.valuador, item?.asesorValuador, item?.datosEspecificos?.valuadorAsignado, item?.datosEspecificos?.asesor, item?.datosEspecificos?.valuador]
      .map((value) => normalizeUserName(value))
      .find((value) => value && !["sin asignar", "sin asignacion", "no asignado", "no asignada", "pendiente", "na", "-", "—"].includes(normalize(value)));
    if (assignedValue) return matchesUser(assignedValue);
    const legacyCandidates = [item?.asesor, item?.usuario, item?.valuadorAsignado, item?.valuador, item?.creadoPor, item?.creadoPorNombre, item?.asignadoA, item?.responsable, item?.solicitante?.nombre, item?.solicitante?.correo];
    return legacyCandidates.some(matchesUser);
  }
  function syncWorkspaceUserFilter() {
    const wrap = $("#homeUserFilterWrap");
    const select = $("#homeUserFilter");
    const admin = roleFor(activeSessionUser) === "admin";
    if (!wrap || !select) return;
    wrap.hidden = !admin;
    const name = String(activeSessionUser || "Mi cuenta");
    $("#navbarUserName") && ($("#navbarUserName").textContent = name);
    $("#navbarUserRole") && ($("#navbarUserRole").textContent = roleLabel(roleFor(activeSessionUser)));
    if (!admin) { workspaceSelectedUser = name; return; }
    const users = Array.isArray(remoteUsers) && remoteUsers.length ? remoteUsers : allUsers().map((name) => ({ name }));
    const selected = workspaceSelectedUser;
    select.innerHTML = `<option value="__all">Todos los usuarios</option>${users.map((user) => `<option value="${escapeHtml(user.name)}">${escapeHtml(user.name)}</option>`).join("")}`;
    select.value = selected === "__all" || users.some((user) => user.name === selected) ? selected : "__all";
    workspaceSelectedUser = select.value;
  }
  function loadCredentials() { try { return JSON.parse(localStorage.getItem(CREDENTIALS_KEY) || "{}") || {}; } catch { return {}; } }
  function saveCredentials(credentials) { localStorage.setItem(CREDENTIALS_KEY, JSON.stringify(credentials)); }
  function closeCredentialSetup() { credentialDialog.close(); }
  function isFirstAdminAccess(user = loginUser.value) {
    const credentials = loadCredentials();
    const remoteUser = remoteUsers?.find((item) => item.name === user);
    return Boolean(user && roleFor(user) === "admin" && (!credentials[user] || remoteUser?.hasPassword === false));
  }
  function syncCredentialSetupVisibility() {
    const button = $("#openCredentialSetupButton");
    if (!button) return;
    const selected = loginUser.value;
    const visible = Boolean(selected && roleFor(selected) === "admin");
    button.classList.toggle("is-hidden", !visible);
    button.disabled = !visible;
    button.title = visible ? "Configura o cambia la contraseña del Administrador seleccionado" : "Selecciona un perfil Administrador";
  }
  async function openCredentialSetup() {
    const credentials = loadCredentials();
    const bootstrap = Object.keys(credentials).length === 0;
    const selfChange = Boolean(activeSessionUser && !isAdmin());
    const selected = selfChange ? activeSessionUser : loginUser.value;
    const firstAdminAccess = isFirstAdminAccess(selected);
    if (!selfChange && !isAdmin() && roleFor(selected) !== "admin") {
      loginMessage.textContent = "Selecciona un perfil Administrador.";
      return;
    }
    if (!selfChange && !isAdmin() && !firstAdminAccess) {
      const currentPassword = String(loginPassword.value || "");
      if (!currentPassword) {
        loginMessage.textContent = "Escribe la contraseña actual del Administrador antes de cambiarla.";
        loginPassword.focus();
        return;
      }
      try {
        if (serverOnline) await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ name: selected, password: currentPassword }) });
        else if (credentials[selected] !== currentPassword) throw new Error("La contraseña actual no es válida en modo sin conexión.");
        pendingCredentialAuthorization = { user: selected, currentPassword, expiresAt: Date.now() + 5 * 60 * 1000 };
      } catch (error) { loginMessage.textContent = error.message || "No fue posible verificar la contraseña actual."; return; }
    }
    $$("#credentialUser option").forEach((option) => { option.disabled = Boolean(option.value) && (bootstrap || firstAdminAccess) && roleFor(option.value) !== "admin"; });
    credentialUser.value = selected || (isAdmin() ? activeSessionUser : "");
    credentialUser.disabled = selfChange;
    credentialUser.closest("label")?.classList.toggle("is-hidden", selfChange);
    $("#credentialCurrentPasswordLabel")?.classList.toggle("is-hidden", !selfChange);
    if (credentialCurrentPassword) credentialCurrentPassword.value = "";
    credentialMessage.textContent = "";
    credentialPassword.value = "";
    credentialPasswordConfirm.value = "";
    credentialDialog.showModal();
  }
  async function saveCredential(event) {
    event.preventDefault();
    const user = credentialUser.value;
    const password = credentialPassword.value;
    const credentials = loadCredentials();
    const bootstrap = Object.keys(credentials).length === 0;
    const firstAdminAccess = isFirstAdminAccess(user);
    const selectedRemoteUser = remoteUsers?.find((item) => item.name === user);
    const firstAdminProfile = roleFor(user) === "admin" || DEFAULT_ROLE_BY_USER[user] === "admin" || selectedRemoteUser?.role === "admin";
    const selfChange = Boolean(activeSessionUser && !isAdmin() && user === activeSessionUser);
    const externalAuthorization = pendingCredentialAuthorization && pendingCredentialAuthorization.user === user && pendingCredentialAuthorization.expiresAt > Date.now();
    if (!isAdmin() && !selfChange && !externalAuthorization && !firstAdminAccess) {
      credentialMessage.textContent = "Solo puedes cambiar tu propia contraseña.";
      return;
    }
    if ((bootstrap || firstAdminAccess || externalAuthorization) && !selfChange && !firstAdminProfile) {
      credentialMessage.textContent = "Solo se pueden modificar credenciales de perfiles Administrador desde este acceso.";
      return;
    }
    if (selfChange) {
      const currentPassword = String(credentialCurrentPassword?.value || "");
      try {
        if (serverOnline) await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ name: user, password: currentPassword }) });
        else if (credentials[user] !== currentPassword) throw new Error("La contraseña actual no es válida en modo sin conexión.");
        pendingCredentialAuthorization = { user, currentPassword, expiresAt: Date.now() + 5 * 60 * 1000 };
      } catch (error) { credentialMessage.textContent = error.message || "La contraseña actual no es válida."; return; }
    }
    if (!user || password.length < 6) { credentialMessage.textContent = "Selecciona un usuario y usa una contraseña de al menos 6 caracteres."; return; }
    if (password !== credentialPasswordConfirm.value) { credentialMessage.textContent = "Las contraseñas no coinciden."; return; }
    try {
      const remoteUser = remoteUsers?.find((item) => item.name === user);
      if (externalAuthorization) {
        if (!serverOnline) throw new Error("Conecta el servidor de Recepción para cambiar la contraseña compartida.");
        await apiRequest("/auth/change-password", { method: "POST", body: JSON.stringify({ name: user, currentPassword: pendingCredentialAuthorization.currentPassword, newPassword: password }) });
      } else if (serverOnline && remoteUser) {
        await apiRequest(`/users/${encodeURIComponent(remoteUser.id)}`, { method: "PUT", body: JSON.stringify({ password }) });
      }
      if (remoteUser) remoteUsers = remoteUsers.map((item) => item.id === remoteUser.id ? { ...item, hasPassword: true } : item);
      credentials[user] = password;
      saveCredentials(credentials);
    } catch (error) { credentialMessage.textContent = error.message; return; }
    loginUser.value = user;
    loginPassword.value = "";
    loginMessage.textContent = "Contraseña individual guardada. Ya puedes iniciar sesión.";
    closeCredentialSetup();
    syncCredentialSetupVisibility();
    renderUserPermissions();
  }
  async function saveInlineCredential(event) {
    event.preventDefault();
    if (!isAdmin()) return;
    const user = $("#inlineCredentialUser").value;
    const password = $("#inlineCredentialPassword").value;
    const confirmPassword = $("#inlineCredentialPasswordConfirm").value;
    const message = $("#inlineCredentialMessage");
    if (!user || password.length < 6) { message.textContent = "Selecciona un usuario y usa una contraseña de al menos 6 caracteres."; return; }
    if (password !== confirmPassword) { message.textContent = "Las contraseñas no coinciden."; return; }
    try {
      if (serverOnline) {
        const remoteUser = remoteUsers?.find((item) => item.name === user);
        if (remoteUser) { await apiRequest(`/users/${encodeURIComponent(remoteUser.id)}`, { method: "PUT", body: JSON.stringify({ password }) }); remoteUsers = remoteUsers.map((item) => item.id === remoteUser.id ? { ...item, hasPassword: true } : item); }
      }
      const credentials = loadCredentials();
      credentials[user] = password;
      saveCredentials(credentials);
    } catch (error) { message.textContent = error.message; message.classList.add("is-error"); return; }
    $("#inlineCredentialPassword").value = "";
    $("#inlineCredentialPasswordConfirm").value = "";
    message.classList.remove("is-error");
    message.textContent = `Contraseña guardada para ${user}.`;
    renderUserPermissions();
  }

  function applyRoleUi() {
    const admin = isAdmin();
    $("#newRecordButton").disabled = !canEdit();
    $("#newTechnicalAppraisalButton").disabled = !canEdit();
    manageUsersButton.classList.toggle("is-hidden", !admin);
    $$(".admin-only").forEach((button) => button.classList.toggle("is-hidden", !admin));
    $$(".summary-access").forEach((button) => button.classList.toggle("is-hidden", !canViewSummary()));
    $$(".folio-authorizer-only").forEach((panel) => panel.classList.toggle("is-hidden", !canAuthorizeFolios()));
    $$(".fe-publica-access").forEach((button) => button.classList.toggle("is-hidden", !canViewFePublica()));
    appShell.dataset.role = roleFor(activeSessionUser);
    if ((activeAppView === "usuarios" || activeAppView === "configuracion") && !admin) switchAppView("avaluos");
    if (activeAppView === "resumen" && !canViewSummary()) switchAppView("avaluos");
    if (activeAppView === "fe-publica" && !canViewFePublica()) switchAppView("avaluos");
    $$(".solicitudes-access").forEach((button) => button.classList.toggle("is-hidden", !canViewRequests()));
    $$(".reception-access").forEach((button) => button.classList.toggle("is-hidden", !canViewReception()));
    if (activeAppView === "buscar" && !canViewReception()) switchAppView("avaluos");
    syncWorkspaceUserFilter();
    if (activeAppView === "solicitudes" && !canViewRequests()) switchAppView("avaluos");
    renderHomeActions();
  }
  function renderWelcomeTasks() {
    const assignedList = $("#taskList");
    const createdList = $("#createdTaskList");
    const count = $("#taskCount");
    const formElement = $("#taskForm");
    if (!assignedList || !createdList || !count) return;
    const sortTasks = (items) => items.sort((left, right) => Number(left.completed) - Number(right.completed) || new Date(right.creadoEn || 0).getTime() - new Date(left.creadoEn || 0).getTime());
    const assignedTasks = sortTasks(tasks.filter((task) => task.assignedTo === activeSessionUser));
    const createdTasks = sortTasks(tasks.filter((task) => task.createdBy === activeSessionUser && task.assignedTo !== activeSessionUser));
    count.textContent = String(assignedTasks.filter((task) => !task.completed).length);
    if (formElement) formElement.hidden = !canCreateTask();
    const renderItems = (items, createdByMe = false) => items.length ? items.map((task) => `<article class="task-item${task.completed ? " is-complete" : ""}"><label><input type="checkbox" data-complete-task="${escapeHtml(task.id)}" ${task.completed ? "checked" : ""} ${createdByMe ? "disabled" : ""} /><span><strong>${escapeHtml(task.title)}</strong>${task.details ? `<small>${escapeHtml(task.details)}</small>` : ""}<em>${createdByMe ? `Asignada a ${escapeHtml(task.assignedTo || "usuario")}` : `Asignada por ${escapeHtml(task.createdBy || "usuario")}`} · ${task.completed ? "Concluida" : "Pendiente"}</em><small class="task-dates">Creada: ${escapeHtml(formatTaskDate(task.creadoEn))} · Concluida: ${escapeHtml(formatTaskDate(task.completedAt))}</small></span></label>${(isAdmin() || task.createdBy === activeSessionUser || task.assignedTo === activeSessionUser) ? `<button class="task-remove" data-remove-task="${escapeHtml(task.id)}" type="button" aria-label="Quitar tarea">Quitar</button>` : ""}</article>`).join("") : `<p class="task-empty">${createdByMe ? "No hay tareas en esta categoría." : "No tienes tareas asignadas."}</p>`;
    const splitCreated = (items) => `<div class="task-status-group"><span class="task-status-label">Pendientes</span>${renderItems(items.filter((task) => !task.completed), true)}<span class="task-status-label task-status-label-complete">Completadas</span>${renderItems(items.filter((task) => task.completed), true)}</div>`;
    assignedList.innerHTML = renderItems(assignedTasks);
    createdList.innerHTML = splitCreated(createdTasks);
    [assignedList, createdList].forEach((list) => {
      list.querySelectorAll("[data-complete-task]:not(:disabled)").forEach((checkbox) => checkbox?.addEventListener("change", () => toggleTask(checkbox.dataset.completeTask, checkbox.checked)));
      list.querySelectorAll("[data-remove-task]").forEach((button) => button?.addEventListener("click", () => removeTask(button.dataset.removeTask)));
    });
  }
  function renderAdminHome() {
    syncWorkspaceUserFilter();
    const requestsBase = scopeServiceRequestsForActiveUser(Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : []);
    const selectedUserRequests = roleFor(activeSessionUser) === "admin" ? requestsBase.filter((item) => workspaceUserMatches(item)) : requestsBase;
    const homeDateRange = homeRequestDateRange();
    const requests = selectedUserRequests.filter((item) => homeRequestMatchesDate(item, homeDateRange));
    const visibleRecordsBase = roleFor(activeSessionUser) === "valuador" ? records.filter(assignedToActiveValuator) : records;
    const visibleTechnicalBase = roleFor(activeSessionUser) === "valuador" ? technicalAppraisals.filter(assignedToActiveValuator) : technicalAppraisals;
    const visibleRecords = roleFor(activeSessionUser) === "admin" ? visibleRecordsBase.filter((item) => workspaceUserMatches(item)) : visibleRecordsBase;
    const visibleTechnicalAppraisals = roleFor(activeSessionUser) === "admin" ? visibleTechnicalBase.filter((item) => workspaceUserMatches(item)) : visibleTechnicalBase;
    const completed = requests.filter((item) => String(item.estado || "").toLowerCase() === "concluida").length;
    const pending = requests.filter((item) => !["concluida", "cancelada"].includes(String(item.estado || "").toLowerCase())).length;
    const totalAppraisals = visibleRecords.length + visibleTechnicalAppraisals.length;
    const setText = (id, value) => { const element = document.getElementById(id); if (element) element.textContent = String(value); };
    setText("homeTotalRequests", requests.length); setText("homePendingRequests", pending); setText("homeCompletedRequests", completed); setText("homeTotalAppraisals", totalAppraisals);
    renderHomeProgress(requests);
    const badge = document.getElementById("homeServerBadge"); if (badge) { const online = document.body.dataset.serverStatus === "online"; badge.classList.toggle("is-offline", !online); badge.innerHTML = `<span></span>${online ? "Servidor conectado" : "Servidor sin conexión"}`; }
    const chart = document.getElementById("homeRequestsChart");
    if (chart) {
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const days = Array.from({ length: 7 }, (_, index) => { const date = new Date(today); date.setDate(today.getDate() - (6 - index)); return date; });
      const values = days.map((date) => requests.filter((item) => { const stamp = new Date(item.creadoEn || item.fecha || 0); stamp.setHours(0, 0, 0, 0); return stamp.getTime() === date.getTime(); }).length);
      const max = Math.max(...values, 1);
      const points = values.map((value, index) => `${10 + index * 96},${164 - value / max * 144}`);
      const line = `M ${points.join(" L ")}`;
      const area = `${line} L 586,180 L 10,180 Z`;
      chart.innerHTML = `<svg class="v2-area-svg" viewBox="0 0 596 180" preserveAspectRatio="none" role="img" aria-label="Solicitudes en los últimos siete días: ${values.join(', ')}"><defs><linearGradient id="v2HomeArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#246bfe" stop-opacity=".22"/><stop offset="100%" stop-color="#246bfe" stop-opacity=".015"/></linearGradient></defs><path d="${area}" fill="url(#v2HomeArea)"/><path class="v2-line-main" d="${line}"/>${points.map((point, index) => { const [cx,cy] = point.split(','); return `<circle cx="${cx}" cy="${cy}" r="4" fill="white" stroke="#246bfe" stroke-width="2"><title>${days[index].toLocaleDateString('es-MX')}: ${values[index]} solicitudes</title></circle>`; }).join('')}</svg><div class="v2-chart-labels">${days.map(day => `<span>${day.toLocaleDateString('es-MX', { weekday: 'short' }).replace('.', '')}</span>`).join('')}</div>`;
    }
    const activity = document.getElementById("homeActivityList");
    if (activity) {
      const items = [
        ...requests.map((item) => ({ at: item.creadoEn || item.fecha, icon: "fa-envelope-open-text", tone: "blue", title: `Solicitud ${item.folio || item.id || "nueva"}`, detail: item.solicitante?.nombre || item.tipoBien || "Solicitud de servicio" })),
        ...visibleRecords.map((item) => ({ at: item.creadoEn || item.fechaAvaluo, icon: "fa-clipboard-check", tone: "green", title: `Avalúo ${item.numeroAvaluo || "sin número"}`, detail: item.solicitante || item.tipoBien || "Registro en Recepción" })),
        ...visibleTechnicalAppraisals.map((item) => ({ at: item.creadoEn || item.fechaAvaluo, icon: "fa-file-signature", tone: "violet", title: `Expediente ${item.numeroAvaluo || item.numero || "nuevo"}`, detail: item.solicitante || item.tipoBien || "Gestión de Avalúos" }))
      ].filter((item) => item.at).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 5);
      activity.innerHTML = items.length ? items.map((item) => `<article class="cp6-activity-item"><span class="cp6-activity-icon ${item.tone}"><i class="fa-solid ${item.icon}"></i></span><div><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.detail)}</small></div><time>${relativeTime(item.at)}</time></article>`).join("") : `<p class="cp6-empty-state">Aún no hay actividad registrada.</p>`;
    }
    renderHomeActions();
  }
  function homeRequestLocalDate(item) {
    const raw = String(item?.fechaSolicitud || item?.createdAt || item?.fecha || item?.date || item?.creadoEn || item?.updatedAt || "").trim();
    const dateOnly = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) return new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12, 0, 0, 0);
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  function homeRequestDateRange() {
    if (homeDateFilter === "all") return null;
    if (homeDateFilter === "custom") {
      const startValue = $("#homeStartDate")?.value || "";
      const endValue = $("#homeEndDate")?.value || "";
      return {
        start: startValue ? new Date(`${startValue}T00:00:00`) : null,
        end: endValue ? new Date(`${endValue}T23:59:59.999`) : null,
      };
    }
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (homeDateFilter === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    if (homeDateFilter === "month") start.setDate(1);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start, end };
  }
  function homeRequestMatchesDate(item, range) {
    if (!range) return true;
    const date = homeRequestLocalDate(item);
    if (!date) return false;
    return (!range.start || date >= range.start) && (!range.end || date <= range.end);
  }
  function renderHomeProgress(requests) {
    const baseList = Array.isArray(requests) ? requests : [];
    const completed = baseList.filter((item) => profileRequestStatus(item) === "concluida").length;
    const pending = baseList.filter((item) => !["concluida", "cancelada"].includes(profileRequestStatus(item))).length;
    const counts = baseList.reduce((result, item) => {
      const category = profileRequestCategory(item);
      result[category] = (result[category] || 0) + 1;
      return result;
    }, {});
    const paid = counts.pagado || 0;
    // Se conserva el cálculo de rendimiento existente: promedio de productividad y cobro.
    const productionRate = baseList.length ? Math.round((completed / baseList.length) * 100) : 0;
    const collectionRate = completed ? Math.round((paid / completed) * 100) : 0;
    const generalRate = Math.round((productionRate + collectionRate) / 2);
    const values = {
      homeProgressCompleted: completed,
      homeProgressPending: pending,
      homeProgressPaid: paid,
      homeProgressDeliveryPending: counts["pendiente-entrega"] || 0,
      homeProgressUnpaidDelivered: counts["entregado-sin-pago"] || 0,
      homeProgressExpired: counts.vencido || 0,
      homeProgressTotal: baseList.length,
      homeProductionBreakdown: `${completed} concluidos de ${baseList.length} solicitudes`,
      homeProductionRate: `${productionRate}%`,
      homeCollectionBreakdown: `${paid} pagados de ${completed} concluidos`,
      homeCollectionRate: `${collectionRate}%`,
      homeGlobalPerformance: `${generalRate}%`,
      homePerformancePeriod: ({ week: "Esta semana", today: "Hoy", month: "Este mes", all: "Todas las fechas", custom: "Rango personalizado" })[homeDateFilter] || "Esta semana",
    };
    Object.entries(values).forEach(([id, value]) => {
      const element = document.getElementById(id);
      if (element) element.textContent = String(value);
    });
    const productionBar = document.getElementById("homeProductionBar");
    const collectionBar = document.getElementById("homeCollectionBar");
    if (productionBar) productionBar.style.width = `${productionRate}%`;
    if (collectionBar) collectionBar.style.width = `${collectionRate}%`;
    const gauge = document.getElementById("homePerformanceRing");
    if (gauge) {
      const value = Math.min(100, Math.max(0, generalRate));
      const range = generalRate < 50 ? "low" : generalRate < 80 ? "mid" : "high";
      gauge.dataset.range = range;
      gauge.style.setProperty("--gauge-progress", `${value}%`);
      gauge.setAttribute("aria-valuenow", String(value));
      gauge.setAttribute("aria-label", `Rendimiento general ${value}%`);
    }
    const scope = document.getElementById("homeProgressScope");
    if (scope) {
      const admin = roleFor(activeSessionUser) === "admin";
      const selectedUser = admin && workspaceSelectedUser === "__all" ? "Todos los usuarios" : (admin ? workspaceSelectedUser : activeSessionUser || "Mi cuenta");
      scope.textContent = `${selectedUser} · ${values.homePerformancePeriod}`;
    }
    renderHomeRequests(baseList);
    window.dispatchEvent(new CustomEvent("control-avaluos:home-progress-rendered"));
  }
  function renderHomeRequests(requests) {
    const target = document.getElementById("welcomeRequestsTable");
    if (!target) return;
    const list = Array.isArray(requests) ? requests : [];
    const sorted = [...list].sort((left, right) => {
      const leftDate = profileRequestDate(left)?.getTime() || 0;
      const rightDate = profileRequestDate(right)?.getTime() || 0;
      return rightDate - leftDate;
    });
    const categoryCounts = sorted.reduce((counts, item) => {
      const category = profileRequestCategory(item);
      counts[category] = (counts[category] || 0) + 1;
      return counts;
    }, {});
    const filterCounts = {
      todos: sorted.length,
      pendiente: sorted.filter((item) => !["concluida", "cancelada"].includes(profileRequestStatus(item))).length,
      concluida: sorted.filter((item) => profileRequestStatus(item) === "concluida").length,
      pagado: categoryCounts.pagado || 0,
      "pendiente-entrega": categoryCounts["pendiente-entrega"] || 0,
      "entregado-sin-pago": categoryCounts["entregado-sin-pago"] || 0,
      vencido: categoryCounts.vencido || 0,
    };
    document.querySelectorAll("[data-home-filter-count]").forEach((element) => {
      const key = element.dataset.homeFilterCount;
      if (Object.prototype.hasOwnProperty.call(filterCounts, key)) element.textContent = String(filterCounts[key]);
    });
    document.querySelectorAll("[data-home-filter]").forEach((button) => {
      const active = button.dataset.homeFilter === homeRequestFilter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const filtered = homeRequestFilter === "todos" ? sorted : sorted.filter((item) => {
      if (homeRequestFilter === "pendiente") return !["concluida", "cancelada"].includes(profileRequestStatus(item));
      if (homeRequestFilter === "concluida") return profileRequestStatus(item) === homeRequestFilter;
      return profileRequestCategory(item) === homeRequestFilter;
    });
    const labels = { todos: "Todas las solicitudes", pendiente: "Pendientes de concluir", concluida: "Solicitudes concluidas", pagado: "Solicitudes pagadas", "pendiente-entrega": "Pendientes de entrega", "entregado-sin-pago": "Entregados sin pago", vencido: "Solicitudes vencidas" };
    const title = document.getElementById("homeRequestFilterTitle");
    if (title) title.textContent = labels[homeRequestFilter] || labels.todos;
    const totalPages = Math.max(1, Math.ceil(filtered.length / HOME_REQUESTS_PAGE_SIZE));
    homeRequestsPage = Math.min(Math.max(1, homeRequestsPage), totalPages);
    const startIndex = (homeRequestsPage - 1) * HOME_REQUESTS_PAGE_SIZE;
    const pageItems = filtered.slice(startIndex, startIndex + HOME_REQUESTS_PAGE_SIZE);
    const endIndex = Math.min(startIndex + pageItems.length, filtered.length);
    const note = document.getElementById("homeRequestResultNote");
    if (note) note.textContent = filtered.length ? `Mostrando ${startIndex + 1}–${endIndex} de ${filtered.length} · ${sorted.length} en total` : "0 resultados";
    if (!pageItems.length) {
      const available = scopeServiceRequestsForActiveUser(Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : []);
      const periodLabel = ({ week: "Esta semana", today: "Hoy", month: "Este mes", all: "Todas las fechas", custom: "Rango personalizado" })[homeDateFilter] || "Esta semana";
      const message = !serverOnline ? "Servidor sin conexión: no es posible confirmar los datos actuales. Verifica que el servidor esté encendido." : available.length && !sorted.length ? `No hay coincidencias con los filtros actuales (${periodLabel}). Prueba Todas las fechas y, si está disponible, Todos los usuarios. No es necesario volver a registrar tus solicitudes.` : "No hay solicitudes para esta categoría.";
      target.innerHTML = `<p class="cp6-home-empty">${escapeHtml(message)}</p>`;
    } else {
      target.innerHTML = pageItems.map((item) => {
        const folio = profileRequestFolio(item);
        const appraisal = profileRequestAppraisal(item);
        const applicant = profileRequestApplicant(item);
        const owner = profileRequestOwner(item);
        const address = profileRequestAddress(item);
        const detailId = String(item.id || "");
        const workflow = profileRequestStatus(item);
        const workflowLabel = workflow === "concluida" ? "Concluida" : workflow === "cancelada" ? "Cancelada" : workflow === "vencido" ? "Vencida" : "En trámite";
        const category = profileRequestCategory(item);
        const linkedNumber = String(item?.numeroAvaluo || item?.numeroAvalúo || item?.avaluo || "").replace(/\D/g, "");
        const hasReceiptRecord = Boolean(linkedNumber && records.some((record) => String(record?.numeroAvaluo || "").replace(/\D/g, "") === linkedNumber));
        const paymentLabel = category === "pagado" ? "Pagado" : category === "entregado-sin-pago" ? "Entregado · sin pago" : category === "pendiente-entrega" ? "Pendiente de entrega" : hasReceiptRecord ? "Pendiente de pago" : "Sin registro de pago";
        const paymentClass = category === "pagado" ? "is-paid" : category === "entregado-sin-pago" ? "is-unpaid" : category === "pendiente-entrega" ? "is-delivery" : "is-neutral";
        return `<article class="cp6-home-request-row"><div class="cp6-home-request-folio"><strong>${escapeHtml(folio)}</strong>${appraisal !== "—" ? `<small class="cp6-home-request-appraisal"><span class="cp6-home-request-appraisal-label">Avalúo</span><strong>${escapeHtml(appraisal)}</strong></small>` : `<small class="cp6-home-request-appraisal is-missing">Sin número de avalúo</small>`}</div><div class="cp6-home-request-identity"><strong class="cp6-home-request-applicant">${escapeHtml(applicant)}</strong><span class="cp6-home-request-owner"><span class="cp6-home-request-owner-label">Propietario:</span> ${escapeHtml(owner)}</span></div><div class="cp6-home-request-address" aria-label="Dirección del inmueble: ${escapeHtml(address)}" title="${escapeHtml(address)}">${escapeHtml(address)}</div><span class="cp6-home-request-status is-${escapeHtml(workflow)}">${escapeHtml(workflowLabel)}</span><span class="cp6-home-request-payment ${paymentClass}"><i aria-hidden="true"></i>${escapeHtml(paymentLabel)}</span><div class="cp6-home-request-actions"><button aria-label="Ver solicitud de ${escapeHtml(applicant)}" class="cp6-home-view-request" data-home-request-detail="${escapeHtml(detailId)}" type="button"><i aria-hidden="true" class="fa-regular fa-eye"></i><span>Ver solicitud</span></button></div></article>`;
      }).join("");
    }
    const pagination = document.getElementById("homeRequestsPagination");
    if (pagination) {
      if (totalPages <= 1) pagination.innerHTML = "";
      else pagination.innerHTML = `<span>Página ${homeRequestsPage} de ${totalPages}</span><button aria-label="Página anterior" data-home-page="${homeRequestsPage - 1}" ${homeRequestsPage <= 1 ? "disabled" : ""} type="button"><i aria-hidden="true" class="fa-solid fa-chevron-left"></i></button><button aria-label="Página siguiente" data-home-page="${homeRequestsPage + 1}" ${homeRequestsPage >= totalPages ? "disabled" : ""} type="button"><i aria-hidden="true" class="fa-solid fa-chevron-right"></i></button>`;
    }
    target.querySelectorAll("[data-home-request-detail]").forEach((button) => button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.dataset.homeRequestDetail) window.SolicitudesControl?.openHomeDetail?.(button.dataset.homeRequestDetail);
    }));
  }

  function renderHomeActions() {
    const permissions = { recepcion: Boolean(activeSessionUser), gestion: canEdit(), solicitudes: canViewRequests(), crear: canEdit(), validacion: canAuthorizeFolios(), buscar: canViewRequests() };
    $$("[data-home-action]").forEach((card) => {
      const visible = Boolean(permissions[card.dataset.homeAction]);
      card.classList.toggle("is-hidden", !visible);
      card.disabled = !visible;
    });
  }
  function openHomeAction(action) {
    if (action === "solicitudes" || action === "buscar") { if (canViewRequests()) switchAppView("solicitudes"); return; }
    if (action === "recepcion") { switchAppView("avaluos"); window.dispatchEvent(new CustomEvent("control-avaluos:section", { detail: "recepcion" })); return; }
    if (["gestion", "crear", "validacion"].includes(action)) {
      switchAppView("avaluos");
      window.dispatchEvent(new CustomEvent("control-avaluos:section", { detail: action === "validacion" ? "validacion" : "crear" }));
      if (action === "crear") window.setTimeout(() => window.dispatchEvent(new CustomEvent("control-avaluos:open-technical-creation")), 0);
    }
  }
  async function toggleTask(id, completed) {
    const task = tasks.find((item) => item.id === id);
    if (!task || task.assignedTo !== activeSessionUser) return;
    try { await saveTask({ ...task, completed, completedAt: completed ? new Date().toISOString() : null }, true); renderWelcomeTasks(); } catch (error) { window.alert(error.message); }
  }
  async function removeTask(id) {
    const task = tasks.find((item) => item.id === id);
    if (!task || (task.assignedTo !== activeSessionUser && task.createdBy !== activeSessionUser && !isAdmin())) return;
    if (!window.confirm("¿Quitar esta tarea?")) return;
    try { await deleteTask(id); renderWelcomeTasks(); } catch (error) { window.alert(error.message); }
  }
  async function createTask(event) {
    event.preventDefault();
    if (!canCreateTask()) return;
    const formElement = event.currentTarget;
    const title = String($("#taskTitle").value || "").trim();
    const details = String($("#taskDetails").value || "").trim();
    const assignedTo = String($("#taskAssignedTo").value || "").trim();
    const messageElement = $("#taskMessage");
    const buttonElement = $("#taskSubmitButton");
    if (!title || !assignedTo) { messageElement.textContent = "Escribe la tarea y selecciona un usuario."; return; }
    try {
      buttonElement.disabled = true;
      await saveTask({ id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, title, details, assignedTo, completed: false, createdBy: activeSessionUser, creadoEn: new Date().toISOString() });
      formElement.reset();
      messageElement.textContent = "Tarea asignada correctamente.";
      renderWelcomeTasks();
    } catch (error) { messageElement.textContent = error.message; }
    finally { buttonElement.disabled = false; }
  }
  const activityIcon = (kind) => kind === "creation" ? "＋" : kind === "status" ? "↔" : kind === "request" ? "▤" : "✎";
  const relativeTime = (value) => { const time = new Date(value || 0).getTime(); if (!time) return "ahora"; const minutes = Math.max(0, Math.floor((Date.now() - time) / 60000)); return minutes < 1 ? "ahora" : minutes < 60 ? `hace ${minutes} min` : minutes < 1440 ? `hace ${Math.floor(minutes / 60)} h` : `hace ${Math.floor(minutes / 1440)} d`; };
  function buildActivity() {
    const items = [];
    records.forEach((item) => { const created = item.creadoEn || item.fechaAvaluo; items.push({ id:`record-${item.id}-create`, kind:"creation", category:"avaluos", text:`Avalúo ${item.numeroAvaluo || "s/n"} creado`, user:item.creadoPorNombre || item.usuario || "Usuario", at:created }); if (item.actualizadoEn && item.actualizadoEn !== created) items.push({ id:`record-${item.id}-edit`, kind:"edit", category:"avaluos", text:`Avalúo ${item.numeroAvaluo || "s/n"} editado`, user:item.actualizadoPorNombre || item.usuario || "Usuario", at:item.actualizadoEn }); });
    technicalAppraisals.forEach((item) => { const created = item.creadoEn || item.fechaAvaluo; items.push({ id:`appraisal-${item.id}-create`, kind:"creation", category:"avaluos", text:`Avalúo ${item.numeroAvaluo || item.numero || "s/n"} creado`, user:item.creadoPorNombre || item.creadoPor || "Usuario", at:created }); if (item.actualizadoEn && item.actualizadoEn !== created) items.push({ id:`appraisal-${item.id}-edit`, kind:"edit", category:"avaluos", text:`Avalúo ${item.numeroAvaluo || item.numero || "s/n"} editado`, user:item.actualizadoPorNombre || item.actualizadoPor || "Usuario", at:item.actualizadoEn }); });
    (window.__controlSolicitudes || []).forEach((item) => { const created=item.creadoEn || item.fecha; items.push({ id:`request-${item.id}-create`, kind:"request", category:"solicitudes", text:`Solicitud ${item.folio || item.id} creada`, user:item.solicitante?.nombre || "Cliente", at:created }); if (item.estado && item.actualizadoEn && item.actualizadoEn !== created) items.push({ id:`request-${item.id}-status`, kind:"status", category:"estados", text:`Solicitud ${item.folio || item.id} editada (Estado: ${item.estado})`, user:item.actualizadoPor || item.asesor || "Usuario", at:item.actualizadoEn }); });
    return items.filter((item) => item.at).sort((a,b)=>new Date(b.at)-new Date(a.at)).slice(0,30);
  }
  function renderRecentActivity(filter="todos") { const list=$("#recentActivityList"); if (!list) return; const items=buildActivity().filter(item=>filter==="todos" || item.category===filter || (filter==="avaluos" && item.user===activeSessionUser)); list.innerHTML=items.length ? items.slice(0,12).map(item=>`<article class="activity-item"><span class="activity-icon activity-${item.kind}">${activityIcon(item.kind)}</span><div><strong>${escapeHtml(item.text)}</strong><small>${escapeHtml(item.user)} · ${escapeHtml(relativeTime(item.at))}</small></div><span class="activity-badge activity-badge-${item.kind}">${item.kind === "creation" ? "Creación" : item.kind === "status" ? "Estado" : item.kind === "request" ? "Solicitud" : "Edición"}</span></article>`).join("") : `<p class="activity-empty">No hay actividad para este filtro.</p>`; }
  function searchGlobal(query="") { const palette=$("#globalSearchPalette"), results=$("#globalSearchResults"); if (!palette || !results) return; const q=String(query).trim().toLocaleLowerCase("es-MX"); palette.hidden=false; if (!q) { results.innerHTML='<p>Busca folios, clientes, ubicaciones o acciones como “crear avalúo”.</p>'; return; } const found=[]; const actions=[{terms:["crear","nuevo","avaluo","avalúo","expediente"],type:"Acción",title:"Crear nuevo avalúo",detail:"Abrir Gestión de Avalúos y comenzar un expediente",action:()=>{switchAppView("avaluos"); window.dispatchEvent(new CustomEvent("control-avaluos:section",{detail:"crear"})); window.dispatchEvent(new CustomEvent("control-avaluos:open-technical-appraisal"));}},{terms:["registrar","registro","recepcion","recepción","avaluo"],type:"Acción",title:"Registrar avalúo",detail:"Abrir Recepción para registrar un avalúo",action:()=>{switchAppView("avaluos"); window.dispatchEvent(new CustomEvent("control-avaluos:section",{detail:"recepcion"}));}},{terms:["nueva","solicitud","solicitudes","servicio"],type:"Acción",title:"Nueva solicitud",detail:"Abrir el formulario de solicitudes de servicio",action:()=>{switchAppView("solicitudes"); window.setTimeout(()=>document.querySelector("#newInternalRequestButton")?.click(),0);}},{terms:["gestion","gestión","avaluos","avalúos"],type:"Sección",title:"Gestión de Avalúos",detail:"Consultar y editar expedientes técnicos",action:()=>{switchAppView("avaluos"); window.dispatchEvent(new CustomEvent("control-avaluos:section",{detail:"crear"}));}},{terms:["buscar","solicitud","solicitudes"],type:"Sección",title:"Buscar una solicitud",detail:"Consultar solicitudes registradas",action:()=>switchAppView("solicitudes")}]; actions.forEach(item=>{if(item.terms.some(term=>q.includes(term))) found.push(item);}); records.forEach(item=>{const text=[item.numeroAvaluo,item.solicitante,item.tipoBien,item.observacion].join(" "); if(text.toLocaleLowerCase("es-MX").includes(q)) found.push({type:"Avalúo", title:`Avalúo ${item.numeroAvaluo}`, detail:item.solicitante || item.tipoBien, action:()=>{switchAppView("avaluos"); openDialog(item.id);}});}); technicalAppraisals.forEach(item=>{const text=JSON.stringify(item); if(text.toLocaleLowerCase("es-MX").includes(q)) found.push({type:"Avalúo técnico",title:`Avalúo ${item.numeroAvaluo || item.numero || "s/n"}`,detail:item.solicitante || item.bienesAValuar || "Expediente técnico",action:()=>{switchAppView("avaluos"); window.dispatchEvent(new CustomEvent("control-avaluos:open-technical-edit",{detail:item}));}});}); (window.__controlSolicitudes||[]).forEach(item=>{const text=JSON.stringify(item); if(text.toLocaleLowerCase("es-MX").includes(q)) found.push({type:"Solicitud",title:item.folio || "Solicitud",detail:item.solicitante?.nombre || item.tipoAvaluo || "Solicitud de servicio",action:()=>{switchAppView("solicitudes"); window.setTimeout(()=>window.SolicitudesControl?.openDetail(item.id),0);}});}); results.innerHTML=found.length ? found.slice(0,10).map((item,index)=>`<button class="search-result" type="button" data-search-result="${index}"><span>${escapeHtml(item.type)}</span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.detail)}</small></button>`).join("") : '<p>No se encontraron coincidencias.</p>'; results.querySelectorAll("[data-search-result]").forEach(button => { button?.addEventListener("mousedown", (event) => event.preventDefault()); button?.addEventListener("click", () => { window.__setGlobalSearchActive?.(false); found[Number(button.dataset.searchResult)]?.action(); }); }); }
  function renderAlerts(filter="all") {
    const list=$("#alertsList"), count=$("#alertsCount"); if(!list) return;
    const alerts = notifications.filter(item => filter !== "mine" || item.usuario_id);
    const unread = notifications.filter(item => !item.leida).length;
    if (count) { count.textContent = String(unread); count.hidden = unread < 1; }
    list.innerHTML = alerts.length ? alerts.slice(0, 50).map(item => `<button class="alert-item${item.leida ? " is-read" : ""}" type="button" data-notification-id="${escapeHtml(item.id)}"><span class="activity-icon activity-${item.tipo === "nueva_solicitud" ? "request" : item.tipo === "actualizacion" ? "status" : "creation"}">${item.tipo === "actualizacion" ? "↻" : item.tipo === "nueva_solicitud" ? "▤" : "✓"}</span><div><strong>${escapeHtml(item.titulo)}</strong><small>${escapeHtml(item.mensaje)} · ${escapeHtml(relativeTime(item.created_at))}</small></div></button>`).join("") : '<p>No hay notificaciones.</p>';
    list.querySelectorAll("[data-notification-id]").forEach(button => button?.addEventListener("click", async () => {
      const item = notifications.find(value => value.id === button.dataset.notificationId); if (!item) return;
      try { await apiRequest(`/notifications/${encodeURIComponent(item.id)}/read`, { method: "PUT" }); item.leida = true; renderAlerts(filter); if (item.url_destino === "app://refresh") { localStorage.setItem("app_version", item.mensaje.match(/app_version:([^\)]+)/)?.[1] || ""); window.location.reload(true); } else if (item.url_destino) switchAppView(item.url_destino); } catch (error) { window.alert(error.message); }
    }));
  }
  async function refreshNotifications() {
    if (!activeSessionUser || !serverOnline) return;
    try {
      const clientVersion = localStorage.getItem("app_version") || "";
      const versionResponse = await apiRequest("/version");
      if (versionResponse?.version && !clientVersion) localStorage.setItem("app_version", versionResponse.version);
      if (versionResponse?.version && clientVersion && clientVersion !== versionResponse.version) await apiRequest("/notifications/system-version", { method: "POST", body: JSON.stringify({ clientVersion }) });
      notifications = await apiRequest("/notifications");
      renderAlerts();
    } catch { /* La interfaz conserva la última lectura local si el servidor está reiniciando. */ }
  }
  let versionPopupVersion = "";
  function showVersionUpdatePopup(serverVersion) {
    const dialog = $("#versionUpdateDialog");
    if (!dialog || !serverVersion) return;
    if (versionPopupVersion === serverVersion && dialog.open) return;
    versionPopupVersion = serverVersion;
    dialog.dataset.version = serverVersion;
    if (!dialog.open) dialog.showModal?.();
  }
  async function checkAppVersion() {
    try {
      const response = await apiRequest("/version");
      const serverVersion = String(response?.version || "").trim();
      if (!serverVersion) return;
      const clientVersion = localStorage.getItem("app_version") || "";
      if (!clientVersion) { localStorage.setItem("app_version", serverVersion); return; }
      if (clientVersion !== serverVersion && activeSessionUser) {
        await apiRequest("/notifications/system-version", { method: "POST", body: JSON.stringify({ clientVersion }) });
        notifications = await apiRequest("/notifications");
        renderAlerts();
        showVersionUpdatePopup(serverVersion);
      }
    } catch { /* El servidor puede estar reiniciándose; se reintentará en la siguiente revisión. */ }
  }
  function startVersionMonitor() {
    if (versionMonitorId) return;
    $("#versionUpdateReloadButton")?.addEventListener("click", () => {
      const dialog = $("#versionUpdateDialog");
      const version = dialog?.dataset.version || "";
      if (version) localStorage.setItem("app_version", version);
      dialog?.close();
      const url = new URL(window.location.href);
      url.searchParams.set("v", version || String(Date.now()));
      window.location.replace(url.toString());
    });
    $("#versionUpdateLaterButton")?.addEventListener("click", () => $("#versionUpdateDialog")?.close());
    checkAppVersion();
    versionMonitorId = window.setInterval(() => { if (!document.hidden) checkAppVersion(); }, 5 * 60 * 1000);
  }
  function renderGamesStats() {
    const list = $("#gamesStatsList");
    const summary = $("#gamesStatsSummary");
    if (!list) return;
    const user = String(activeSessionUser || "Usuario CP6");
    let stats = {};
    try { stats = JSON.parse(localStorage.getItem(`cp6_game_stats_${user}`) || "{}") || {}; } catch { stats = {}; }
    const history = Array.isArray(stats.history) ? stats.history : [];
    const bestByGame = ["Solitario", "Sudoku", "Buscaminas", "Avaluando", "Run Logo"].map((game) => ({ game, best: history.filter((item) => item.game === game).reduce((max, item) => Math.max(max, Number(item.score || item.points || 0)), 0) }));
    bestByGame.forEach((item) => { const score = document.querySelector(`[data-game-score="${item.game}"]`); if (score) score.textContent = `${item.best} pts`; });
    if (summary) summary.textContent = `${Number(stats.points || 0)} puntos acumulados · ${Number(stats.games || history.length || 0)} partidas completadas`;
    list.innerHTML = `${bestByGame.map((item) => `<div class="games-best-item"><span>${escapeHtml(item.game)}</span><strong>${item.best} pts</strong></div>`).join("")}<div class="games-history-items">${history.slice(0, 5).map((item) => `<div class="games-history-item"><span>${escapeHtml(item.game)}</span><small>${Number(item.points || 0)} pts · ${new Date(item.completedAt).toLocaleDateString("es-MX")}</small></div>`).join("") || '<p class="games-stats-empty">Completa un juego para ver tus resultados.</p>'}</div>`;
  }
  function bindGames() {
    const view = $("#juegosView");
    const grid = view?.querySelector(".games-card-grid");
    const stage = $("#gameStage");
    const frame = $("#gameFrame");
    const title = $("#gameStageTitle");
    const close = $("#closeGameButton");
    const heading = view?.querySelector(".games-page-heading");
    const statsPanel = view?.querySelector(".games-stats-panel");
    if (!view || !grid || !stage || !frame || !title || !close || view.dataset.gamesBound) return;
    renderGamesStats();
    view.dataset.gamesBound = "true";
    const games = [
      { card: ".game-card-solitaire", title: "Solitario", source: "games/cp6solitario.html" },
      { card: ".game-card-sudoku", title: "Sudoku", source: "games/cp6sudoku.html" },
      { card: ".game-card-mines", title: "Buscaminas", source: "games/cp6buscaminas.html" },
      { card: ".game-card-avaluando", title: "Avaluando", source: "games/avaluando.html" },
      { card: ".game-card-runlogo", title: "Run Logo", source: "games/runlogo.html" },
    ];
    const closeGame = () => { stage.hidden = true; grid.hidden = false; if (heading) heading.hidden = false; if (statsPanel) statsPanel.hidden = false; frame.src = "about:blank"; renderGamesStats(); };
    games.forEach((game) => {
      const card = view.querySelector(game.card);
      const button = card?.querySelector(".btn-play");
      if (!card || !button) return;
      button.disabled = false;
      button.textContent = "Jugar";
      button?.addEventListener("click", () => {
        grid.hidden = true;
        if (heading) heading.hidden = true;
        if (statsPanel) statsPanel.hidden = true;
        stage.hidden = false;
        title.textContent = game.title;
        frame.title = `${game.title} CP6`;
        frame.src = new URL(game.source, document.querySelector('script[src*="app.js"]')?.src || location.href).href;
        frame.focus();
      });
    });
    close?.addEventListener("click", closeGame);
    window.addEventListener("control-avaluos:view", (event) => { if (event.detail !== "juegos") closeGame(); });
  }
  function bindHomeIntelligence() { document.body.classList.remove("global-search-active"); const searchInput=$("#globalSearchInput"), palette=$("#globalSearchPalette"), searchWrap=searchInput?.closest(".global-search-wrap"); let searchBackdrop=document.querySelector("#globalSearchBackdrop"); if (palette && searchWrap && palette.parentElement !== searchWrap) searchWrap.appendChild(palette); if (!searchBackdrop) { searchBackdrop=document.createElement("div"); searchBackdrop.id="globalSearchBackdrop"; searchBackdrop.hidden=true; (document.querySelector("#appShell") || document.body).appendChild(searchBackdrop); } const searchToggle=$("#globalSearchToggleButton"); const setSearchActive=(active)=>{ const alertsPanel=document.querySelector("#alertsPanel"); if (active && alertsPanel && !alertsPanel.hidden) { alertsPanel.hidden=true; document.querySelector("#alertsButton")?.setAttribute("aria-expanded","false"); } palette.hidden=!active || !String(searchInput?.value || "").trim(); searchBackdrop.hidden=true; searchWrap?.toggleAttribute("hidden", !active); searchWrap?.classList.toggle("is-open", active); searchToggle?.setAttribute("aria-expanded", String(active)); document.body.classList.toggle("global-search-active", active); if (active) window.setTimeout(()=>searchInput?.focus(), 0); }; window.__setGlobalSearchActive=setSearchActive; searchToggle?.addEventListener("click",()=>setSearchActive(searchWrap?.hidden !== false)); searchInput?.addEventListener("input", event=>{ const value=event.target.value.trim(); if (value) { searchGlobal(value); setSearchActive(true); } else setSearchActive(false); }); searchInput?.addEventListener("focus", ()=>{ if (searchInput.value.trim()) setSearchActive(true); }); searchInput?.addEventListener("keydown", event=>{ if (event.key === "Escape") { searchInput.value=""; setSearchActive(false); searchInput.blur(); } }); $("#alertsButton")?.addEventListener("click",()=>{const panel=$("#alertsPanel"), button=$("#alertsButton"); const opening=panel.hidden; if (opening && typeof window.__setGlobalSearchActive === "function") window.__setGlobalSearchActive(false); panel.hidden=!opening; button.setAttribute("aria-expanded",String(!panel.hidden)); if(!panel.hidden) { renderAlerts(); refreshNotifications(); }}); $("#markAlertsReadButton")?.addEventListener("click",async()=>{ try { await apiRequest("/notifications/read-all", { method: "PUT" }); notifications = notifications.map(item => ({ ...item, leida: true })); renderAlerts(); } catch (error) { window.alert(error.message); }}); $$("[data-activity-filter]").forEach(button=>button.addEventListener("click",()=>{$$("[data-activity-filter]").forEach(item=>item.classList.toggle("is-active",item===button)); renderRecentActivity(button.dataset.activityFilter);})); $$("[data-alert-filter]").forEach(button=>button.addEventListener("click",()=>{$$("[data-alert-filter]").forEach(item=>item.classList.toggle("is-active",item===button)); renderAlerts(button.dataset.alertFilter);})); document.addEventListener("keydown",event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault(); setSearchActive(true);}}); document.addEventListener("click", event=>{ const target=event.target; const searchPanel=document.querySelector("#globalSearchPalette, .search-dropdown, .search-popover"); const searchButton=document.querySelector("#globalSearchToggleButton, .search-icon-btn, [data-action=\"search\"]"); const searchContainer=document.querySelector(".global-search-wrap"); const alertsPanel=document.querySelector("#alertsPanel, .notifications-dropdown, .alerts-center"); const alertsButton=document.querySelector("#alertsButton, .notification-icon-btn, [data-action=\"notifications\"]"); if (searchPanel && !searchPanel.hidden && !searchPanel.contains(target) && !searchContainer?.contains(target) && !searchButton?.contains(target)) setSearchActive(false); if (alertsPanel && !alertsPanel.hidden && !alertsPanel.contains(target) && !alertsButton?.contains(target)) { alertsPanel.hidden=true; alertsButton?.setAttribute("aria-expanded","false"); } }); window.addEventListener("control-avaluos:technical-appraisals-updated",()=>{renderRecentActivity();renderAlerts();renderAdminHome();}); window.addEventListener("control-avaluos:home-refresh", renderAdminHome); window.addEventListener("control-avaluos:request-updated",(event)=>{
      const updated = event.detail;
      if (updated?.id) {
        const current = Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : [];
        window.__controlSolicitudes = current.some((item) => item.id === updated.id) ? current.map((item) => item.id === updated.id ? updated : item) : [...current, updated];
      }
      renderRecentActivity();
      renderAlerts();
      renderProfileDashboard();
      renderAdminHome();
      render();
    }); }
  function showAuthenticatedApp(user) {
    if (adminAccessDialog?.open) adminAccessDialog.close();
    activeSessionUser = user;
    activeUser.textContent = user;
    activeUserRole.textContent = roleLabel(roleFor(user));
    applyProfileAvatar(user);
    $("#welcomeUserName").textContent = user || "usuario";
    const currentRole = roleFor(user);
    homeRequestFilter = "todos";
    homeRequestsPage = 1;
    workspaceSelectedUser = "__all";
    homeDateFilter = "week";
    if ($("#homeUserFilter")) $("#homeUserFilter").value = "__all";
    if ($("#homeDateFilter")) $("#homeDateFilter").value = "week";
    if ($("#homeCustomDates")) $("#homeCustomDates").hidden = true;
    if ($("#homeStartDate")) $("#homeStartDate").value = "";
    if ($("#homeEndDate")) $("#homeEndDate").value = "";
    $("#welcomeRoleCopy").textContent = currentRole === "admin" ? "Tienes acceso administrativo para gestionar los avalúos, el resumen y la configuración local." : currentRole === "auditor" ? "Tienes acceso total a Avalúos, Fe Pública, resumen, Chat, Notas/Tareas y registro en Recepción." : currentRole === "valuador" ? "Puedes crear y editar avalúos técnicos, registrar avalúos en Recepción y usar el Chat y las Notas/Tareas." : currentRole === "editor" ? "Puedes registrar y editar avalúos, además de consultar el Control de saldos." : "Puedes consultar los avalúos, recibos y listados disponibles en este equipo.";
    loginScreen.classList.add("is-hidden");
    loginScreen.hidden = true;
    appShell.classList.remove("is-hidden");
    appShell.hidden = false;
    appShell.classList.remove("is-entering");
    applyRoleUi();
    // El selector de métricas debe estar disponible desde el primer inicio de sesión.
    window.setTimeout(() => { syncProfileMetricsFilter?.(user); renderProfileDashboard?.(); }, 0);
    window.setTimeout(() => appShell.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    switchAppView("inicio");
    renderWelcomeTasks();
    renderAdminHome();
    window.dispatchEvent(new CustomEvent("control-avaluos:authenticated", { detail: { user } }));
    loadRemoteState();
    render();
    refreshNotifications();
    checkAppVersion();
  }
  function resetAuthUiBeforeLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem("cp6.notes.reminders.session.v1");
    sessionStorage.removeItem("control-avaluos.applicant");
    // Evita que el formulario inline de Crear cuenta quede visible al cambiar
    // de usuario. La recarga también elimina cualquier valor no persistido del DOM.
    ["#applicantRegisterForm", "#applicantLoginForm"].forEach((selector) => {
      document.querySelector(selector)?.reset();
    });
    document.querySelectorAll("#applicantRegisterForm input, #applicantLoginForm input").forEach((field) => { field.value = ""; });
    document.querySelector("#applicantRegisterForm")?.setAttribute("hidden", "true");
    document.querySelector("#applicantLoginForm")?.removeAttribute("hidden");
    window.location.reload();
  }
  function showLogin() {
    if (adminAccessDialog?.open) adminAccessDialog.close();
    activeSessionUser = "";
    appShell.classList.add("is-hidden");
    appShell.hidden = true;
    appShell.classList.remove("is-entering");
    loginScreen.classList.remove("is-hidden", "is-exiting");
    loginScreen.hidden = false;
    loginPassword.value = "";
    loginMessage.textContent = "";
    $("#openCredentialSetupButton").classList.toggle("is-hidden", Object.keys(loadCredentials()).length > 0);
    loginUser.focus();
  }
  async function authenticate(event) {
    event.preventDefault();
    const user = loginUser.value;
    const password = loginPassword.value;
    sessionStorage.removeItem("cp6.notes.reminders.session.v1");
    const credentials = loadCredentials();
    let authenticated = false;
    const remoteUser = remoteUsers?.find((item) => item.name === user);
    if (serverOnline && remoteUser?.hasPassword) {
      try {
        const result = await apiRequest("/auth/login", { method: "POST", body: JSON.stringify({ name: user, password, createCp6NotesSession: true }) });
        const featureSession = result?.cp6NotesSession;
        if (featureSession?.token && featureSession.name === user && Number.isFinite(new Date(featureSession.expiresAt).getTime())) {
          sessionStorage.setItem("cp6.notes.reminders.session.v1", JSON.stringify({ token: featureSession.token, userId: featureSession.userId, name: featureSession.name, expiresAtMs: new Date(featureSession.expiresAt).getTime() }));
        } else sessionStorage.removeItem("cp6.notes.reminders.session.v1");
        authenticated = true;
      } catch { sessionStorage.removeItem("cp6.notes.reminders.session.v1"); }
    } else if (credentials[user] && password === credentials[user]) authenticated = true;
    if (!authenticated) {
      loginMessage.textContent = "Selecciona un usuario y captura su contraseña individual válida.";
      loginPassword.focus();
      return;
    }
    sessionStorage.setItem(SESSION_KEY, user);
    showAuthenticatedApp(user);
  }

  const VIEW_DETAILS = {
    inicio: { title: "Inicio", kicker: "", description: "Resumen de avance y rendimiento de la operación." },
    solicitudes: { title: "Solicitudes", kicker: "CONTROL DE SOLICITUDES", description: "Administra solicitudes, asesores y estados del proceso." },
    avaluos: { title: "Avalúos", kicker: "", description: "Consulta expedientes técnicos, administra solicitudes de servicio y gestiona el flujo de validación." },
    "fe-publica": { title: "Fe Pública", kicker: "", description: "" },
    resumen: { title: "Resumen general", kicker: "", description: "" },
    usuarios: { title: "Usuarios", kicker: "ACCESO LOCAL", description: "Gestiona usuarios administrativos y usuarios externos registrados." },
    configuracion: { title: "Configuración", kicker: "", description: "Exporta, importa y respalda la información del equipo." },
    mensajeria: { title: "Chat General", kicker: "CANAL ADMINISTRATIVO", description: "Mensajes visibles para los usuarios administrativos de CP6." },
    juegos: { title: "Juegos", kicker: "ESPACIO DE DESCANSO", description: "Elige una actividad para despejar la mente entre tus actividades de trabajo." },
    perfil: { title: "Mi perfil", kicker: "", description: "Datos de cuenta y rendimiento." },
    buscar: { title: "Buscar", kicker: "CONSULTA DE AVALÚOS", description: "Localiza registros de Recepción y consulta su información." },
    notas: { title: "Notas y recordatorios", kicker: "ORGANIZACIÓN DEL EQUIPO", description: "Tus notas privadas y recordatorios del equipo." },
  };
  function setUsersSection(section = "menu") {
    const menu = $("#usuariosMenuSection");
    const adminPanel = $("#usuariosAdminPanel");
    const externalPanel = $("#usuariosExternalPanel");
    if (!menu || !adminPanel || !externalPanel) return;
    // Vista integrada aprobada: cuentas administrativas y usuarios externos
    // permanecen en la misma página, sin ocultar módulos al entrar a Usuarios.
    menu.hidden = true;
    adminPanel.hidden = false;
    externalPanel.hidden = false;
    renderUserPermissions();
    if (section === "externos") {
      externalPanel.querySelector("details")?.setAttribute("open", "");
      window.dispatchEvent(new CustomEvent("control-avaluos:users-view"));
    }
  }

  function resetHomeScrollPosition() {
    const workspace = document.querySelector("#appShell .app-workspace");
    const profile = document.querySelector("#perfilView");
    const reset = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      if (workspace) workspace.scrollTop = 0;
      if (profile) profile.scrollTop = 0;
    };
    reset();
    // El cambio de hidden/is-active puede conservar la posición del layout
    // durante un frame; repetirlo después del recálculo evita el salto ocasional.
    window.requestAnimationFrame(() => {
      reset();
      window.requestAnimationFrame(reset);
    });
  }

  function switchAppView(view) {
    if (!VIEW_DETAILS[view] || (view === "resumen" ? !canViewSummary() : view === "fe-publica" ? !canViewFePublica() : view === "solicitudes" ? !canViewRequests() : view === "buscar" ? !canViewReception() : view !== "avaluos" && view !== "inicio" && view !== "mensajeria" && view !== "juegos" && view !== "perfil" && view !== "notas" && !isAdmin())) return;
    const requestDetailPage = $("#requestDetailDialog");
    if (requestDetailPage?.open) requestDetailPage.close();
    // Toda navegación del Navbar inicia las subsecciones en modo lista.
    // El formulario de Recepción y cualquier ficha técnica nunca se arrastran a otra vista.
    window.dispatchEvent(new CustomEvent("control-avaluos:close-reception-editor"));
    window.dispatchEvent(new CustomEvent("control-avaluos:close-technical-creation"));
    activeAppView = view;
    appShell.classList.remove("is-reception-view");
    $("#pageTitle").closest(".workspace-header")?.classList.toggle("avaluos-header", view === "avaluos");
    $$(".app-view").forEach((section) => { const active = section.id === `${view}View`; section.hidden = !active; section.classList.toggle("is-active", active); });
    $$("[data-app-view]").forEach((button) => button.classList.toggle("is-active", button.dataset.appView === view));
    const details = VIEW_DETAILS[view];
    $("#pageTitle").textContent = details.title;
    $("#pageKicker").textContent = details.kicker;
    $("#pageDescription").textContent = details.description;
    if (view === "avaluos") {
      window.dispatchEvent(new CustomEvent("control-avaluos:section", { detail: "inicio" }));
    } else {
      ["#backAvaluosButton", "#newRecordButton", "#newTechnicalAppraisalButton"].forEach((selector) => $(selector).classList.add("is-hidden"));
    }
    if (view === "solicitudes") window.dispatchEvent(new CustomEvent("control-avaluos:section", { detail: "solicitudes" }));
    window.dispatchEvent(new CustomEvent("control-avaluos:view", { detail: view }));
    if (view === "perfil" || view === "inicio") resetHomeScrollPosition();
    if (view === "usuarios") { setUsersSection("menu"); window.dispatchEvent(new CustomEvent("control-avaluos:users-view")); }
    if (view === "resumen") initialiseReportDates();
    if (view === "buscar") {
      renderSearchWorkspace();
      if (canViewRequests() && window.SolicitudesControl?.renderRequests) {
        Promise.resolve(window.SolicitudesControl.renderRequests()).then(() => {
          if (activeAppView === "buscar") renderSearchWorkspace();
        }).catch(() => {});
      }
    }
    if (view === "configuracion") { renderNotarySettings(); renderPendingReceptionSummary(); refreshOperationalSettings(); }
  }

  function getExpiryDate(fechaAvaluo) { if (!fechaAvaluo) return ""; const date = new Date(`${fechaAvaluo}T12:00:00`); date.setMonth(date.getMonth() + 6); return date.toISOString().slice(0, 10); }
  const isExpiredWithoutDeliveryOrPayment = (record) => { const expiry = getExpiryDate(record.fechaAvaluo); return Boolean(!record.pagado && !record.seEntregoA && expiry && expiry < today()); };
  const dateInRange = (value, start, end) => Boolean(value && (!start || value >= start) && (!end || value <= end));
  function currentWeekRange() { const date = new Date(`${today()}T12:00:00`); const day = date.getDay(); date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day)); const start = date.toISOString().slice(0, 10); date.setDate(date.getDate() + 6); return { start, end: date.toISOString().slice(0, 10) }; }
  function prioritize(items) { return [...items].sort((left, right) => { const leftDate = new Date(left.creadoEn || left.createdAt || left.fechaAvaluo || 0).getTime() || 0; const rightDate = new Date(right.creadoEn || right.createdAt || right.fechaAvaluo || 0).getTime() || 0; return rightDate - leftDate; }); }
  function filterRecordsByQuery(query, source = records) {
    const normalizedQuery = String(query || "").trim().toLocaleLowerCase("es-MX");
    const numericQuery = normalizeNumber(normalizedQuery);
    return prioritize(source.filter((record) => {
      const linkedRequest = (window.__controlSolicitudes || []).find((request) => normalizeNumber(request.numeroAvaluo) === normalizeNumber(record.numeroAvaluo));
      const searchableValues = [record.numeroAvaluo, record.solicitante, record.usuario, record.asesorValuador, record.asesor, record.folioSolicitud, record.solicitudFolio, linkedRequest?.folio, linkedRequest?.numeroSolicitud, linkedRequest?.id];
      const matchesSearch = !normalizedQuery || searchableValues.some((value) => String(value ?? "").toLocaleLowerCase("es-MX").includes(normalizedQuery)) || (numericQuery && searchableValues.some((value) => normalizeNumber(value).includes(numericQuery)));
      return matchesSearch;
    }));
  }
  function getVisibleRecords() { return filterRecordsByQuery(searchInput.value); }
  function getRecordsForOperationalView(view, source) {
    if (view === "pendientes-entrega") return source.filter((record) => !record.pagado && !record.seEntregoA && !isExpiredWithoutDeliveryOrPayment(record));
    if (view === "entregados-sin-pago") return source.filter((record) => !record.pagado && Boolean(record.seEntregoA));
    if (view === "pagados") return source.filter((record) => record.pagado);
    if (view === "vencidos") return source.filter(isExpiredWithoutDeliveryOrPayment);
    return source;
  }

  function renderListRow(record) {
    const paid = Boolean(record.pagado);
    const delivered = Boolean(record.seEntregoA);
    const expired = isExpiredWithoutDeliveryOrPayment(record);
    const statusClass = paid ? "status-paid" : expired ? "status-expired" : delivered ? "status-delivered" : "status-pending";
    const statusLabel = paid && !delivered ? "Pagado, no entregado" : paid ? "Pagado" : expired ? "Vencido" : delivered ? "Entregado sin pago" : "Pendiente de entrega";
    const editIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 16l-1 4Z"></path><path d="m14 7 3 3"></path></svg>`;
    const receiptIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"></path><path d="M9 8h6M9 12h6M9 16h3"></path></svg>`;
    const deleteIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7l1-3h4l1 3"></path></svg>`;
    const printIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path><path d="M6 14h12v7H6zM17 12h.01"></path></svg>`;
    const userCellIcon = `<span class="cp6-cell-icon cp6-cell-icon-user" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="3.2"></circle><path d="M5.5 20c.7-3.5 2.8-5.2 6.5-5.2s5.8 1.7 6.5 5.2"></path></svg></span>`;
    const moneyCellIcon = `<span class="cp6-cell-icon cp6-cell-icon-money" aria-hidden="true">$</span>`;
    const receiptButton = paid ? `<button class="record-action request-icon-button request-upload-pdf-button receipt icon-only" data-receipt="${record.id}" type="button" title="Recibo" aria-label="Abrir recibo">${receiptIcon}</button>` : "";
    const editButton = canEditReception() ? `<button class="record-action request-icon-button request-info-button icon-only" data-edit="${record.id}" type="button" title="Editar" aria-label="Editar avalúo">${editIcon}</button>` : `<button class="record-action request-icon-button request-info-button icon-only" data-view="${record.id}" type="button" title="Ver" aria-label="Ver avalúo">${editIcon}</button>`;
    const deleteButton = isAdmin() ? `<button class="record-action request-icon-button request-delete-button delete icon-only" data-delete="${record.id}" type="button" title="Eliminar" aria-label="Eliminar avalúo">${deleteIcon}</button>` : "";
    const printButton = paid ? `<button class="record-action request-icon-button request-print-button icon-only" data-print="${record.id}" type="button" title="Imprimir" aria-label="Imprimir recibo">${printIcon}</button>` : "";
    const linkedRequest = (window.__controlSolicitudes || []).find((request) => normalizeNumber(request.numeroAvaluo) === normalizeNumber(record.numeroAvaluo));
    const finalPdfUrl = record.finalPdfUrl || record.pdfUrl || record.archivoFinal?.url || linkedRequest?.finalPdfUrl || linkedRequest?.pdfUrl || linkedRequest?.archivoFinal?.url || "";
    const finalUploadPending = Boolean(linkedRequest && !finalPdfUrl);
    const finalUploadMark = finalUploadPending ? '<i class="reception-final-pending-icon fa-solid fa-circle" title="Pendiente de subir avalúo final" aria-label="Pendiente de subir avalúo final"></i>' : "";
    const requestFolio = linkedRequest?.folio || record.folioSolicitud || record.solicitudFolio || "—";
    const specific = linkedRequest?.datosEspecificos || {};
    const email = String(linkedRequest?.solicitante?.correo || linkedRequest?.solicitante?.email || linkedRequest?.requesterEmail || specific.correo || "").trim();
    const address = String(specific.direccionVisita || specific.direccion_visita || linkedRequest?.contactoVisita?.direccion || linkedRequest?.direccionVisita || "").trim() || "Sin ubicación registrada";
    return `<tr><td class="avaluo-list-request-folio request-folio-cell"><strong class="cp6-table-primary">${escapeHtml(requestFolio)}</strong><span class="cp6-table-secondary cp6-table-appraisal">${escapeHtml(record.numeroAvaluo || "—")}${finalUploadMark}</span></td><td class="avaluo-list-requester requester-cell"><span class="cp6-cell-with-icon cp6-table-primary">${userCellIcon}${escapeHtml(record.solicitante)}</span><span class="cp6-table-secondary cp6-table-email">${escapeHtml(email || "—")}</span></td><td class="cp6-table-location"><span class="cp6-table-secondary">${escapeHtml(address)}</span></td><td class="avaluo-list-user user-cell"><span class="cp6-cell-with-icon">${userCellIcon}${escapeHtml(record.usuario)}</span></td><td class="money-cell"><span class="cp6-cell-with-icon">${moneyCellIcon}${formatCurrency(record.valorAvaluo)}</span></td><td><span class="avaluo-status ${statusClass}">${statusLabel}</span></td><td class="table-action-cell reception-actions">${editButton}${receiptButton}${deleteButton}${printButton}</td></tr>`;
  }
  function paginationMarkup(scope, page, totalItems) {
    const pages = Math.max(1, Math.ceil(totalItems / AVALUOS_PAGE_SIZE));
    if (pages <= 1) return "";
    const current = Math.min(Math.max(1, page), pages);
    const buttons = Array.from({ length: pages }, (_, index) => { const number = index + 1; return `<button type="button" class="table-page-button${number === current ? " is-active" : ""}" data-${scope}-page="${number}" aria-label="Página ${number}" aria-current="${number === current ? "page" : "false"}">${number}</button>`; }).join("");
    return `<nav class="table-pagination" aria-label="Paginación de avalúos"><span>Mostrando ${Math.min((current - 1) * AVALUOS_PAGE_SIZE + 1, totalItems)}-${Math.min(current * AVALUOS_PAGE_SIZE, totalItems)} de ${totalItems}</span><div><button type="button" class="table-page-button" data-${scope}-page="${current - 1}" ${current === 1 ? "disabled" : ""} aria-label="Página anterior">‹</button>${buttons}<button type="button" class="table-page-button" data-${scope}-page="${current + 1}" ${current === pages ? "disabled" : ""} aria-label="Página siguiente">›</button></div></nav>`;
  }
  function renderList(items, emptyCopy) {
    const pages = Math.max(1, Math.ceil(items.length / AVALUOS_PAGE_SIZE));
    receptionPage = Math.min(Math.max(1, receptionPage), pages);
    const pageItems = items.slice((receptionPage - 1) * AVALUOS_PAGE_SIZE, receptionPage * AVALUOS_PAGE_SIZE);
    $("#statusRecordList").innerHTML = `<div class="operational-table-wrap"><table class="operational-table operational-table-compact cp6-request-stacked"><thead><tr><th>Solicitud</th><th>Solicitante</th><th>Dirección</th><th>Valuador</th><th>Honorarios</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${pageItems.length ? pageItems.map(renderListRow).join("") : `<tr><td colspan="7" class="empty">${escapeHtml(emptyCopy)}</td></tr>`}</tbody></table></div>${paginationMarkup("reception", receptionPage, items.length)}`;
  }
  function linkedSearchRequestFor(record) {
    if (!record) return null;
    const requests = Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : [];
    const requestId = String(record.solicitudId || record.requestId || record.serviceRequestId || "").trim();
    if (requestId) {
      const linkedById = requests.find((request) => String(request.id) === requestId);
      if (linkedById) return linkedById;
    }
    const appraisalNumber = normalizeNumber(record?.numeroAvaluo);
    const linkedByAppraisal = requests.find((request) => appraisalNumber && normalizeNumber(request.numeroAvaluo) === appraisalNumber);
    if (linkedByAppraisal) return linkedByAppraisal;
    const requestFolio = normalizeSearchText(record.folioSolicitud || record.solicitudFolio || record.numeroSolicitud || "");
    if (requestFolio) {
      const linkedByFolio = requests.find((request) => normalizeSearchText(request.folio || request.numeroSolicitud || "") === requestFolio);
      if (linkedByFolio) return linkedByFolio;
    }
    return null;
  }
  function searchTimestamp(value) {
    if (value == null || value === "") return 0;
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : 0;
    if (typeof value === "object") {
      if (Number.isFinite(Number(value.seconds))) return Number(value.seconds) * 1000;
      if (Number.isFinite(Number(value._seconds))) return Number(value._seconds) * 1000;
      if (value.toDate instanceof Function) return searchTimestamp(value.toDate());
      return 0;
    }
    const raw = String(value).trim();
    if (!raw) return 0;
    const localDate = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (localDate) return new Date(Number(localDate[3]), Number(localDate[2]) - 1, Number(localDate[1])).getTime();
    const parsed = Date.parse(raw);
    if (Number.isFinite(parsed)) return parsed;
    return 0;
  }
  function searchRequestDateValue(request, record) {
    return request?.fechaSolicitud || request?.fecha_solicitud || request?.fechaCreacion || request?.fecha_creacion || request?.createdAt || request?.creadoEn || request?.fecha || record?.creadoEn || record?.createdAt || record?.fechaAvaluo || "";
  }
  function searchFormattedDate(value) {
    const raw = typeof value === "string" ? value.trim() : "";
    const localDate = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (localDate) return formatDate(`${localDate[3]}-${localDate[2].padStart(2, "0")}-${localDate[1].padStart(2, "0")}`);
    const isoDate = raw.match(/^(\d{4}-\d{2}-\d{2})/);
    if (isoDate) return formatDate(isoDate[1]);
    const timestamp = searchTimestamp(value);
    if (!timestamp) return "";
    const date = new Date(timestamp);
    const localIsoDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return formatDate(localIsoDate);
  }
  function deliveryDateLabel(record) {
    const value = record?.fechaEntrega || record?.fechaEntregado || "";
    return searchFormattedDate(value) || "Fecha no registrada";
  }
  function searchItemTimestamp(item) {
    return searchTimestamp(searchRequestDateValue(item.request, item.record));
  }
  function prioritizeSearchItems(items) {
    return [...items].sort((left, right) => searchItemTimestamp(right) - searchItemTimestamp(left) || searchTimestamp(right.record?.creadoEn || right.record?.createdAt || right.record?.fechaAvaluo) - searchTimestamp(left.record?.creadoEn || left.record?.createdAt || left.record?.fechaAvaluo));
  }
  function searchRecordAddress(record, requestOverride = null) {
    const linkedRequest = requestOverride || linkedSearchRequestFor(record);
    const specific = linkedRequest?.datosEspecificos || {};
    return String(specific.direccionVisita || specific.direccion_visita || linkedRequest?.contactoVisita?.direccion || linkedRequest?.direccionVisita || linkedRequest?.direccion || record?.direccion || record?.ubicacion || "").trim();
  }
  function normalizeSearchText(value) {
    return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es-MX").replace(/\s+/g, " ").trim();
  }
  function collectSearchableValues(source) {
    const values = [];
    const visited = new WeakSet();
    const visit = (value) => {
      if (value == null) return;
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") { values.push(String(value)); return; }
      if (typeof value !== "object" || visited.has(value)) return;
      visited.add(value);
      if (Array.isArray(value)) { value.forEach(visit); return; }
      Object.values(value).forEach(visit);
    };
    visit(source);
    return values;
  }
  function getSearchItems(query) {
    const normalizedQuery = normalizeSearchText(query);
    const requests = canViewRequests() && Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : [];
    const items = [];
    const linkedRequests = new Set();
    records.forEach((record, index) => {
      const request = linkedSearchRequestFor(record);
      if (request) linkedRequests.add(request);
      const id = record.id ?? record.numeroAvaluo ?? `sin-id-${index}`;
      items.push({ id: `registro:${String(id)}`, record, request });
    });
    requests.forEach((request, index) => {
      const appraisalNumber = normalizeNumber(request?.numeroAvaluo);
      const hasReceptionRecord = appraisalNumber && records.some((record) => normalizeNumber(record.numeroAvaluo) === appraisalNumber);
      if (linkedRequests.has(request) || hasReceptionRecord) return;
      const id = request?.id ?? request?.folio ?? request?.numeroAvaluo ?? `sin-id-${index}`;
      items.push({ id: `solicitud:${String(id)}`, record: null, request });
    });
    const prioritized = prioritizeSearchItems(items);
    if (!normalizedQuery) {
      const requests = prioritized.filter((item) => item.request);
      return requests.length ? requests : prioritized;
    }
    const numericQuery = /\d/.test(normalizedQuery) && /^[\d\s#./-]+$/.test(normalizedQuery) ? normalizeNumber(normalizedQuery) : "";
    return prioritized.filter((item) => {
      const { record, request } = item;
      const specific = request?.datosEspecificos || {};
      const proprietor = request?.propietario || specific.propietario || specific.razonSocial || record?.propietario || record?.razonSocial || "";
      const paymentTerms = record ? [record.pagado ? "pagado pago registrado con pago" : "pendiente de pago sin pago", record.pagado ? record.montoPagado : "", record.pagado ? record.metodoPago : "", record.pagado ? record.fechaPago : "", record.pagado ? record.pagoEntregadoA : ""] : ["sin registro en recepcion pago no registrado"];
      const status = record ? searchRecordStatus(record).label : searchRequestStatus(request).label;
      const receptionStatus = record ? status : "pendiente de recepcion aun no registrado en recepcion";
      const searchableValues = collectSearchableValues({ record, solicitud: request, propietario: proprietor, direccion: searchRecordAddress(record, request), estado: status, estadoRecepcion: receptionStatus, terminosPago: paymentTerms });
      return searchableValues.some((value) => normalizeSearchText(value).includes(normalizedQuery)) || (numericQuery && searchableValues.some((value) => normalizeNumber(value).includes(numericQuery)));
    });
  }
  function searchRecordStatus(record) {
    const paid = Boolean(record.pagado);
    const delivered = Boolean(record.seEntregoA);
    const expired = isExpiredWithoutDeliveryOrPayment(record);
    return paid ? { key: "pagados", label: "Pagado", className: "status-paid" } : expired ? { key: "vencidos", label: "Vencido", className: "status-expired" } : delivered ? { key: "entregados-sin-pago", label: "Entregado sin pago", className: "status-delivered" } : { key: "pendientes-entrega", label: "Pendiente de entrega", className: "status-pending" };
  }
  function searchRequestStatus(request) {
    const label = String(request?.estado || "En trámite").trim();
    const normalized = normalizeSearchText(label);
    const concluded = /concluida|concluido|finalizada|finalizado/.test(normalized);
    const canceled = /cancelada|cancelado/.test(normalized);
    return { label, className: concluded ? "status-delivered" : canceled ? "status-expired" : "status-pending" };
  }
  function searchItemStatus(item) {
    return item.record ? searchRecordStatus(item.record) : searchRequestStatus(item.request);
  }
  function searchEntityName(value) {
    if (value && typeof value === "object") return String(value.nombre || value.name || value.razonSocial || value.razon_social || value.correo || "").trim();
    return String(value ?? "").trim();
  }
  function searchDisplayValue(...values) {
    for (const value of values) {
      const display = searchEntityName(value);
      if (display) return display;
    }
    return "—";
  }
  function renderSearchField(label, value, className = "") {
    return `<div class="search-detail-field${className ? ` ${className}` : ""}"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value || "—")}</strong></div>`;
  }
  function renderSearchSection(title, fields, className = "") {
    return `<section class="search-detail-section${className ? ` ${className}` : ""}"><h4>${escapeHtml(title)}</h4><div class="search-detail-fields">${fields.join("")}</div></section>`;
  }
  function searchPageMarkup(page, totalItems) {
    const pages = Math.max(1, Math.ceil(totalItems / SEARCH_PAGE_SIZE));
    if (pages <= 1) return `<span class="search-view-pagination-count">${totalItems} ${totalItems === 1 ? "resultado" : "resultados"}</span>`;
    const current = Math.min(Math.max(1, page), pages);
    const first = Math.min((current - 1) * SEARCH_PAGE_SIZE + 1, totalItems);
    const last = Math.min(current * SEARCH_PAGE_SIZE, totalItems);
    return `<span class="search-view-pagination-count">Mostrando ${first}–${last} de ${totalItems}</span><div class="search-view-pagination-actions"><button type="button" data-search-page="${current - 1}" aria-label="Página anterior" ${current <= 1 ? "disabled" : ""}>‹</button><button type="button" data-search-page="${current + 1}" aria-label="Página siguiente" ${current >= pages ? "disabled" : ""}>›</button></div>`;
  }
  function renderSearchWorkspace() {
    const list = $("#searchRecordList");
    const detail = $("#searchRecordDetail");
    if (!list || !detail) return;
    const filtered = getSearchItems($("#searchRecordsInput")?.value || "");
    const searchRecordCount = $("#searchRecordCount");
    if (searchRecordCount) searchRecordCount.textContent = `${filtered.length} ${filtered.length === 1 ? "resultado" : "resultados"}`;
    const pages = Math.max(1, Math.ceil(filtered.length / SEARCH_PAGE_SIZE));
    searchPage = Math.min(Math.max(1, searchPage), pages);
    const pageItems = filtered.slice((searchPage - 1) * SEARCH_PAGE_SIZE, searchPage * SEARCH_PAGE_SIZE);
    if (!pageItems.some((item) => String(item.id) === String(selectedSearchItemId))) selectedSearchItemId = pageItems[0]?.id || "";
    list.innerHTML = pageItems.length ? pageItems.map((item) => {
      const { record, request } = item;
      const specific = request?.datosEspecificos || {};
      const state = searchItemStatus(item);
      const folio = request?.folio || request?.numeroSolicitud || record?.folioSolicitud || record?.solicitudFolio || record?.numeroSolicitud || "—";
      const appraisalNumber = record?.numeroAvaluo || request?.numeroAvaluo || "—";
      const applicant = searchDisplayValue(record?.solicitante, request?.solicitante);
      const proprietor = searchDisplayValue(request?.propietario, specific.propietario, specific.razonSocial, record?.propietario, record?.razonSocial);
      const address = searchRecordAddress(record, request);
      const dateLabel = searchFormattedDate(searchRequestDateValue(request, record));
      const deliverySummary = record?.seEntregoA ? `Entregado a: ${record.seEntregoA} · Fecha de entrega: ${deliveryDateLabel(record)}` : "";
      const summary = [dateLabel, proprietor !== "—" ? `Propietario: ${proprietor}` : "", address, deliverySummary].filter(Boolean).join(" · ");
      const active = String(item.id) === String(selectedSearchItemId);
      return `<button class="search-record-option${active ? " is-selected" : ""}" type="button" data-search-select="${escapeHtml(item.id)}" aria-pressed="${active}"><span class="search-record-option-main"><span class="search-record-id-pair"><strong>Solicitud ${escapeHtml(folio)}</strong><span aria-hidden="true">·</span><strong>Avalúo ${escapeHtml(appraisalNumber)}</strong></span><strong class="search-record-applicant">${escapeHtml(applicant)}</strong></span><span class="search-record-option-meta"><span class="search-record-summary">${escapeHtml(summary || "Solicitud recibida")}</span><span class="avaluo-status ${state.className}">${escapeHtml(state.label)}</span></span></button>`;
    }).join("") : `<p class="search-view-empty">No se encontraron solicitudes ni avalúos para esta búsqueda.</p>`;
    const pagination = $("#searchRecordPagination");
    if (pagination) pagination.innerHTML = searchPageMarkup(searchPage, filtered.length);
    const selected = filtered.find((item) => String(item.id) === String(selectedSearchItemId));
    if (!selected) {
      detail.innerHTML = `<div class="search-detail-empty"><span class="search-detail-empty-icon"><i class="fa-regular fa-folder-open" aria-hidden="true"></i></span><h3>${filtered.length ? "Selecciona una solicitud" : "Sin resultados"}</h3><p>${filtered.length ? "Elige un registro de la lista para consultar sus datos." : "Prueba con otro número, solicitud, solicitante o valuador."}</p></div>`;
      return;
    }
    const selectedRecord = selected.record;
    const linkedRequest = selected.request;
    const specific = linkedRequest?.datosEspecificos || {};
    const state = searchItemStatus(selected);
    const folio = linkedRequest?.folio || linkedRequest?.numeroSolicitud || selectedRecord?.folioSolicitud || selectedRecord?.solicitudFolio || selectedRecord?.numeroSolicitud || "—";
    const appraisalNumber = selectedRecord?.numeroAvaluo || linkedRequest?.numeroAvaluo || "—";
    const address = searchRecordAddress(selectedRecord, linkedRequest) || "Sin ubicación registrada";
    const proprietor = searchDisplayValue(linkedRequest?.propietario, specific.propietario, specific.razonSocial, selectedRecord?.propietario, selectedRecord?.razonSocial);
    const applicant = searchDisplayValue(selectedRecord?.solicitante, linkedRequest?.solicitante);
    const appraisedOn = selectedRecord?.fechaAvaluo ? formatDate(selectedRecord.fechaAvaluo) : "—";
    const createdOn = selectedRecord?.creadoEn ? formatDate(selectedRecord.creadoEn) : "—";
    const requestCreatedOn = searchRequestDateValue(linkedRequest, selectedRecord);
    const requestDate = searchFormattedDate(requestCreatedOn) || "—";
    const paid = Boolean(selectedRecord?.pagado);
    const paymentState = selectedRecord ? paid ? "Pagado" : "No pagado" : "Sin registro de pago";
    const deliveryState = selectedRecord ? selectedRecord.seEntregoA ? "Entregado" : "Pendiente de entrega" : "Aún no registrado en Recepción";
    const deliveryStateClass = selectedRecord?.seEntregoA ? "status-delivered" : selectedRecord && state.key === "vencidos" ? "status-expired" : "status-pending";
    const requestStatus = linkedRequest ? searchRequestStatus(linkedRequest).label : "Sin solicitud vinculada";
    const requestStatusClass = linkedRequest ? searchRequestStatus(linkedRequest).className : "status-pending";
    const appraiser = searchDisplayValue(selectedRecord?.usuario, selectedRecord?.asesorValuador, selectedRecord?.asesor, linkedRequest?.asesor, linkedRequest?.valuadorAsignado, linkedRequest?.valuador, specific.asesor);
    const typeOfProperty = searchDisplayValue(selectedRecord?.tipoBien, selectedRecord?.tipo_bien, linkedRequest?.tipoBien, specific.tipoBien, specific.tipo_bien);
    const appraisalType = searchDisplayValue(selectedRecord?.tipoAvaluo, selectedRecord?.tipo_avaluo, linkedRequest?.tipoAvaluo, specific.tipoAvaluo, specific.tipo_avaluo, specific.tipo_de_avaluo);
    const operationValue = linkedRequest?.valorOperacion ?? linkedRequest?.valor_operacion ?? specific.valorOperacion ?? specific.valor_operacion;
    const observations = searchDisplayValue(selectedRecord?.observacion, linkedRequest?.observaciones, specific.observaciones);
    const applicantPhoneValue = searchDisplayValue(linkedRequest?.solicitante?.telefono, linkedRequest?.solicitante?.phone, linkedRequest?.telefono, specific.telefono);
    const applicantEmailValue = searchDisplayValue(linkedRequest?.solicitante?.correo, linkedRequest?.solicitante?.email, linkedRequest?.requesterEmail, linkedRequest?.correo, specific.correo);
    const applicantContact = [applicantEmailValue, applicantPhoneValue].filter((value) => value && value !== "—").join(" · ") || "Sin datos de contacto registrados";
    const visitContact = searchDisplayValue(linkedRequest?.contactoVisita?.nombre, linkedRequest?.contactoVisita?.name, specific.contactoVisitaNombre, specific.contacto_visita);
    const visitPhone = searchDisplayValue(linkedRequest?.contactoVisita?.telefono, linkedRequest?.contactoVisita?.phone, specific.contactoVisitaTelefono, specific.telefono_visita);
    const deliveryFields = [
      renderSearchField("Entregado a", selectedRecord?.seEntregoA || "—", ""),
      renderSearchField("Fecha de entrega", selectedRecord?.seEntregoA ? deliveryDateLabel(selectedRecord) : "—", ""),
      renderSearchField("Estatus de pago", paymentState, paid ? "search-detail-payment-paid" : "search-detail-payment-unpaid"),
      renderSearchField("Cantidad pagada", paid ? formatCurrency(parseMoney(selectedRecord.montoPagado)) : "—"),
      renderSearchField("Método de pago", paid ? selectedRecord.metodoPago : "—"),
      renderSearchField("Fecha de pago", paid && selectedRecord.fechaPago ? formatDate(selectedRecord.fechaPago) : "—"),
      renderSearchField("Pago entregado a", paid ? selectedRecord.pagoEntregadoA : "—"),
    ];
    const requestId = linkedRequest?.id == null ? "" : String(linkedRequest.id);
    const canOpenLinkedRequest = Boolean(requestId && canViewRequests());
    const requestAction = canOpenLinkedRequest
      ? `<button class="search-detail-view" type="button" data-search-view-request="${escapeHtml(requestId)}"><i class="fa-regular fa-eye" aria-hidden="true"></i> Ver solicitud</button>`
      : selectedRecord ? `<button class="search-detail-view" type="button" data-search-view-record="${escapeHtml(selectedRecord.id)}"><i class="fa-regular fa-eye" aria-hidden="true"></i> Ver detalle</button>` : "";
    const editAction = selectedRecord && canEditReception() ? `<button class="search-detail-edit" type="button" data-search-edit-record="${escapeHtml(selectedRecord.id)}"><i class="fa-regular fa-pen-to-square" aria-hidden="true"></i> Editar avalúo</button>` : "";
    detail.innerHTML = `
      <div class="search-detail-topline"><div class="search-detail-applicant-block"><h3>${escapeHtml(applicant)}</h3><p class="search-detail-contact-line">${escapeHtml(applicantContact)}</p></div><div class="search-detail-identifiers"><span class="search-detail-identifier"><span>Solicitud</span><strong>${escapeHtml(folio)}</strong></span><span class="search-detail-identifier"><span>Avalúo</span><strong>${escapeHtml(appraisalNumber)}</strong></span></div></div>
      ${renderSearchSection("Propietario e inmueble", [renderSearchField("Propietario", proprietor), renderSearchField("Dirección del inmueble", address, "search-detail-field-wide"), renderSearchField("Valor de operación", operationValue != null && operationValue !== "" ? formatCurrency(parseMoney(operationValue)) : "—")])}
      ${renderSearchSection("Visita técnica", [renderSearchField("Contacto para visita", visitContact), renderSearchField("Teléfono de visita", visitPhone), renderSearchField("Valuador", appraiser)])}
      ${renderSearchSection("Estatus del trámite", [renderSearchField("Estatus de solicitud", requestStatus, `search-detail-state ${requestStatusClass}`), renderSearchField("Estatus de recepción", deliveryState, `search-detail-state ${deliveryStateClass}`)])}
      ${renderSearchSection("Entrega y pago", deliveryFields, "search-detail-payment-section")}
      ${renderSearchSection("Datos adicionales del avalúo", [renderSearchField("Tipo de bien", typeOfProperty), renderSearchField("Tipo de avalúo", appraisalType), renderSearchField("Fecha de solicitud", requestDate), renderSearchField("Fecha de recepción", appraisedOn), renderSearchField("Fecha de registro", createdOn), renderSearchField("Honorarios", selectedRecord && selectedRecord.valorAvaluo != null && selectedRecord.valorAvaluo !== "" ? formatCurrency(parseMoney(selectedRecord.valorAvaluo)) : "—"), renderSearchField("Observaciones", observations, "search-detail-field-wide")])}
      ${requestAction || editAction ? `<div class="search-detail-actions">${requestAction}${editAction}</div>` : ""}`;
  }
  function bindRecordActions() {
    $$('[data-edit]').forEach((button) => button?.addEventListener("click", () => openDialog(button.dataset.edit)));
  $$('[data-view]').forEach((button) => button?.addEventListener("click", () => openDialog(button.dataset.view, true)));
  $$('[data-delete]').forEach((button) => button?.addEventListener("click", () => removeRecord(button.dataset.delete)));
  $$('[data-receipt]').forEach((button) => button?.addEventListener("click", () => openReceipt(records.find((record) => record.id === button.dataset.receipt))));
  $$('[data-print]').forEach((button) => button?.addEventListener("click", () => openReceipt(records.find((record) => record.id === button.dataset.print))));
  }
  function render() {
    const visible = getVisibleRecords();
    const operationalRecords = getRecordsForOperationalView(operationalView, visible);
    const titles = { todos: "Registros Recientes", "pendientes-entrega": "Pendientes de entrega", "entregados-sin-pago": "Entregados sin registro de pago", pagados: "Pagados", vencidos: "Vencidos" };
    const receptionCounts = { todos: visible.length, "pendientes-entrega": getRecordsForOperationalView("pendientes-entrega", visible).length, "entregados-sin-pago": getRecordsForOperationalView("entregados-sin-pago", visible).length, pagados: getRecordsForOperationalView("pagados", visible).length, vencidos: getRecordsForOperationalView("vencidos", visible).length };
    $$('[data-reception-filter]').forEach((button) => {
      const key = button.dataset.receptionFilter || "todos";
      const active = key === operationalView;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
      const count = button.querySelector("[data-reception-status-count]");
      if (count) count.textContent = String(receptionCounts[key] ?? 0);
    });
    const filteredCount = $("#filteredCount");
    if (filteredCount) filteredCount.textContent = `${visible.length} ${visible.length === 1 ? "resultado" : "resultados"}`;
    $("#statusListTitle").textContent = titles[operationalView];
    $("#statusListCount").textContent = String(operationalRecords.length);
    renderList(operationalRecords, "No hay avalúos para este estado, búsqueda o periodo.");
    renderAuthorizedFolios();
    bindRecordActions();
    if (activeAppView === "buscar") renderSearchWorkspace();
    $$('[data-reception-page]').forEach((button) => button?.addEventListener("click", () => { if (button.disabled) return; receptionPage = Number(button.dataset.receptionPage) || 1; render(); }));
  }

  function setPaymentVisibility() {
    paymentDetails.classList.toggle("is-hidden", !paidInput.checked);
    const canEditPayment = paidInput.checked && !receptionReadOnly;
    [amountInput, methodInput, paymentDeliveredToInput, paymentDateInput].forEach((field) => {
      field.disabled = !canEditPayment;
      field.required = paidInput.checked;
      const customTrigger = field.__customWrapper?.querySelector(".custom-select-trigger");
      if (customTrigger) customTrigger.disabled = !canEditPayment;
    });
    if (!paidInput.checked) { amountInput.value = ""; methodInput.value = ""; paymentDeliveredToInput.value = ""; paymentDateInput.value = ""; }
    else if (!paymentDateInput.value) paymentDateInput.value = today();
    [methodInput, paymentDeliveredToInput].forEach((field) => field.__customWrapper?.__syncCustomOptions?.());
    if (!canEditPayment) closeCustomSelects();
  }
  function openDialog(id = null, readOnly = false) {
    if (!canEditReception() && !id) return;
    window.dispatchEvent(new CustomEvent("control-avaluos:section", { detail: "recepcion" }));
    editingId = id;
    const record = id ? records.find((item) => item.id === id) : initialDraft;
    if (!record) return;
    const viewOnly = readOnly || !canEditReception();
    receptionReadOnly = viewOnly;
    form.reset();
    clearReceptionSummary();
    Object.entries(initialDraft).forEach(([key, value]) => {
      const field = form.elements.namedItem(key);
      if (!field || field.type === "checkbox") return;
      const savedValue = key === "valorAvaluo" ? (record[key] ? formatCurrency(record[key]) : "") : (record[key] ?? value);
      if (field.tagName === "SELECT" && savedValue && !Array.from(field.options).some((option) => option.value === String(savedValue))) {
        field.add(new Option(String(savedValue), String(savedValue)));
      }
      field.value = savedValue;
    });
    normalizePaymentMethodOptions();
    paidInput.checked = Boolean(record.pagado);
    amountInput.value = record.pagado ? formatCurrency(record.montoPagado || 0) : "";
    methodInput.value = record.pagado && ["Efectivo", "Transferencia", "Tarjeta"].includes(String(record.metodoPago || "")) ? record.metodoPago : "";
    methodInput.dispatchEvent(new Event("change", { bubbles: true }));
    paymentDeliveredToInput.value = record.pagado ? record.pagoEntregadoA || "" : "";
    paymentDateInput.value = record.pagado ? record.fechaPago || today() : "";
    avaluoDateInput.value = record.fechaAvaluo || today();
    syncReceptionReadonlyTypes(record.tipoBien, record.tipoAvaluo);
    const headerDate = document.getElementById("receptionHeaderDate");
    if (headerDate) headerDate.textContent = formatDate(record.fechaAvaluo);
    if (id && record.numeroAvaluo) renderReceptionRecordSummary(record);
    form.querySelectorAll("input,select,textarea").forEach((field) => { field.disabled = viewOnly; });
    form.querySelectorAll("[data-record-save-action]").forEach((button) => button.classList.toggle("is-hidden", viewOnly));
    if (receptionSearchButton) receptionSearchButton.disabled = viewOnly;
    const dialogTitle = $("#dialogTitle");
    if (dialogTitle) dialogTitle.innerHTML = `<i class="fa-solid fa-file-signature" aria-hidden="true"></i><span>${viewOnly ? "Consulta de avalúo" : id ? "Editar avalúo" : "Recepción del avalúo"}</span>`;
    $("#formMessage").textContent = "";
    setPaymentVisibility();
    recordEditor.hidden = false;
    $("#recepcionAvaluosSection .search-panel")?.setAttribute("hidden", "");
    $("#avaluosView").classList.add("is-registering");
    $(".app-workspace")?.classList.add("is-registration-mode");
    if (!viewOnly) window.setTimeout(() => numberInput.focus(), 120);
  }
  function closeDialog() {
    recordEditor.hidden = true;
    $("#recepcionAvaluosSection .search-panel")?.removeAttribute("hidden");
    $("#avaluosView").classList.remove("is-registering");
    $(".app-workspace")?.classList.remove("is-registration-mode");
    editingId = null;
    receptionReadOnly = false;
    if (receptionSearchButton) receptionSearchButton.disabled = false;
    form.querySelectorAll("input,select,textarea").forEach((field) => { field.disabled = false; });
    form.reset();
    // Los combobox personalizados no se actualizan solos con form.reset().
    form.querySelectorAll("select").forEach((select) => select.dispatchEvent(new Event("change", { bubbles: true })));
    paidInput.checked = false;
    paymentDetails.classList.add("is-hidden");
    $("#formMessage").textContent = "";
  }
  async function removeRecord(id) { if (!isAdmin()) return; const record = records.find((item) => item.id === id); if (!record || !window.confirm(`¿Eliminar el avalúo ${record.numeroAvaluo}? Esta acción no se puede deshacer.`)) return; try { await deleteRemoteRecord(id); records = records.filter((item) => item.id !== id); saveRecords(); render(); } catch (error) { window.alert(error.message); } }
  function formDraft() {
    const data = new FormData(form);
    return { numeroAvaluo: normalizeNumber(data.get("numeroAvaluo")), usuario: String(data.get("usuario") || "").trim(), asesorValuador: String(data.get("asesorValuador") || "").trim(), tipoBien: String(data.get("tipoBien") || "").trim(), tipoAvaluo: String(data.get("tipoAvaluo") || "").trim(), solicitante: String(data.get("solicitante") || "").trim(), valorAvaluo: parseMoney(data.get("valorAvaluo")), seEntregoA: String(data.get("seEntregoA") || "").trim(), pagoEntregadoA: paidInput.checked ? String(data.get("pagoEntregadoA") || "") : "", observacion: String(data.get("observacion") || "").trim(), fechaAvaluo: String(data.get("fechaAvaluo") || ""), pagado: paidInput.checked, montoPagado: paidInput.checked ? parseMoney(data.get("montoPagado")) : 0, metodoPago: paidInput.checked ? String(data.get("metodoPago") || "") : "", fechaPago: paidInput.checked ? String(data.get("fechaPago") || "") : "" };
  }
  function localDateOnly(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; }
  function deliveryDateForSave(draft, previousRecord) {
    if (!String(draft?.seEntregoA || "").trim()) return "";
    const wasDelivered = Boolean(String(previousRecord?.seEntregoA || "").trim());
    if (!wasDelivered) return localDateOnly();
    return previousRecord?.fechaEntrega || previousRecord?.fechaEntregado || "";
  }
  let receptionLookupTimer = null;
  function setReceptionSummary(id, value) { const node = document.getElementById(id); if (node) node.textContent = value || "—"; }
  function syncReceptionReadonlyTypes(typeBien = form?.elements.namedItem("tipoBien")?.value, typeAvaluo = form?.elements.namedItem("tipoAvaluo")?.value) {
    setReceptionSummary("receptionTypeBienValue", typeBien);
    setReceptionSummary("receptionTypeAvaluoValue", typeAvaluo);
  }
  function requestAppraisalNumber(request) {
    return normalizeNumber(request?.numeroAvaluo || request?.numeroAvaluoAsignado || request?.numeroAvalúo || request?.numero || "");
  }
  function renderReceptionSummary(match, number) {
    const specific = match?.datosEspecificos || {};
    const visit = match?.contactoVisita && typeof match.contactoVisita === "object" ? match.contactoVisita : {};
    const operation = match?.valorOperacion ?? specific.valorOperacion ?? specific.valor_operacion ?? "";
    const contact = visit.nombre || visit.name || match?.contactoVisitaNombre || specific.contactoVisitaNombre || specific.contacto_visita || "";
    const phone = visit.telefono || visit.phone || match?.contactoVisitaTelefono || specific.contactoVisitaTelefono || specific.telefono_visita || "";
    const owner = match?.propietario || specific.propietario || specific.razonSocial || "";
    const address = visit.direccion || match?.direccion || match?.direccionVisita || specific.direccionVisita || specific.direccion_visita || "";
    const type = match?.tipoBien || specific.tipoBien || specific.tipo_bien || "";
    const appraisalType = match?.tipoAvaluo || match?.tipoAvalúo || specific.tipoAvaluo || specific.tipoAvalúo || specific.tipo_avaluo || "";
    const money = Number(String(operation).replace(/[$, MXN]/g, ""));
    setReceptionSummary("summaryOperationValue", operation !== "" && Number.isFinite(money) ? formatCurrency(money) : operation); setReceptionSummary("summaryFeesValue", operation !== "" && Number.isFinite(money) ? formatCurrency(money) : operation);
    setReceptionSummary("summaryRequestNumber", match?.folio || match?.numeroSolicitud || match?.numeroSolicitudAsignado || match?.folioSolicitud || match?.solicitud || match?.id || "");
    setReceptionSummary("summaryApplicant", match?.solicitante?.nombre || match?.nombreSolicitante || "");
    setReceptionSummary("summaryValuator", match?.asesor || match?.valuadorAsignado || "");
    setReceptionSummary("receptionAssignedName", match?.asesor || match?.valuadorAsignado || "");
    setReceptionSummary("receptionVisibleDate", avaluoDateInput?.value || today());
    setReceptionSummary("receptionTotalValue", operation !== "" && Number.isFinite(money) ? formatCurrency(money) : operation);
    syncReceptionReadonlyTypes(type, appraisalType);
    setReceptionSummary("summaryPropertyType", type); setReceptionSummary("summaryVisitContact", contact); setReceptionSummary("summaryVisitPhone", phone); setReceptionSummary("summaryOwner", owner); setReceptionSummary("summaryAddress", address);
    const state = $("#receptionSummaryState"); if (state) { state.textContent = `Solicitud ${match?.folio || ""}`; state.classList.add("is-found"); }
    const status = $("#receptionLookupStatus"); if (status) { status.className = "reception-lookup-status is-found"; status.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>Solicitud localizada y cargada.</span>'; }
  }
  function renderReceptionRecordSummary(record) {
    const linkedRequest = (window.__controlSolicitudes || []).find((request) => requestAppraisalNumber(request) === normalizeNumber(record?.numeroAvaluo));
    if (linkedRequest) { renderReceptionSummary(linkedRequest, record.numeroAvaluo); return; }
    setReceptionSummary("summaryRequestNumber", record?.folio || record?.numeroSolicitud || record?.numeroSolicitudAsignado || record?.folioSolicitud || record?.solicitud || record?.id || "");
    setReceptionSummary("summaryApplicant", record?.solicitante || "");
    setReceptionSummary("summaryValuator", record?.usuario || record?.asesorValuador || "");
    setReceptionSummary("summaryOwner", record?.propietario || "");
    setReceptionSummary("summaryAddress", record?.direccion || record?.ubicacion || "");
    syncReceptionReadonlyTypes(record?.tipoBien, record?.tipoAvaluo);
    const state = $("#receptionSummaryState"); if (state) { state.textContent = `Avalúo ${record?.numeroAvaluo || ""}`; state.classList.add("is-found"); }
    const status = $("#receptionLookupStatus"); if (status) { status.className = "reception-lookup-status is-found"; status.innerHTML = '<i class="fa-solid fa-circle-check"></i><span>Registro cargado para edición.</span>'; }
  }
  function clearReceptionSummary(message = "Busca el número asignado en Solicitudes.") { ["summaryOperationValue","summaryFeesValue","summaryPropertyType","summaryVisitContact","summaryVisitPhone","summaryRequestNumber","summaryApplicant","summaryValuator","receptionAssignedName","receptionVisibleDate","receptionTotalValue","summaryOwner","summaryAddress","receptionTypeBienValue","receptionTypeAvaluoValue"].forEach((id) => setReceptionSummary(id, "")); const state = $("#receptionSummaryState"); if (state) { state.textContent = "Sin búsqueda"; state.classList.remove("is-found"); } const status = $("#receptionLookupStatus"); if (status) { status.className = "reception-lookup-status"; status.innerHTML = `<i class="fa-solid fa-circle-info"></i><span>${message}</span>`; } }
  async function lookupReceptionFile() {
    const number = normalizeNumber(numberInput?.value || "");
    if (!/^\d{4}$/.test(number)) { clearReceptionSummary("Escribe un número de avalúo de cuatro dígitos."); return; }
    if (receptionSearchButton) { receptionSearchButton.disabled = true; receptionSearchButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>'; }
    try {
      const requests = await apiRequest("/service-requests");
      const requestList = Array.isArray(requests) ? requests : [];
      const match = requestList.find((item) => requestAppraisalNumber(item) === number);
      if (!match) { clearReceptionSummary("No se encontró una solicitud con ese número de avalúo asignado."); $("#formMessage").textContent = `No se encontró una solicitud con el número de avalúo ${number}.`; return; }
      if (records.some((record) => normalizeNumber(record.numeroAvaluo) === number)) { clearReceptionSummary("Ese número ya tiene un registro en Recepción."); $("#formMessage").textContent = `El avalúo ${number} ya está registrado en Recepción; busca otro número asignado en Solicitudes.`; return; }
      const setField = (name, value) => { const field = form.elements.namedItem(name); if (field && value) { if (field.tagName === "SELECT" && !Array.from(field.options).some((option) => option.value === String(value))) field.add(new Option(String(value), String(value))); field.value = value; } };
      const specific = match.datosEspecificos || {}; const type = match.tipoBien || specific.tipoBien || specific.tipo_bien || ""; const appraisalType = match.tipoAvaluo || match.tipoAvalúo || specific.tipoAvaluo || specific.tipoAvalúo || specific.tipo_avaluo || "";
      setField("tipoBien", type); setField("tipoAvaluo", appraisalType); setField("usuario", match.asesor || match.valuadorAsignado || ""); setField("solicitante", match.solicitante?.nombre || match.nombreSolicitante || "");
      renderReceptionSummary(match, number); $("#formMessage").textContent = `Datos de la solicitud ${match.folio || number} cargados para un nuevo registro.`;
    } catch { clearReceptionSummary("No fue posible consultar el expediente; puedes capturarlo manualmente."); }
    finally { if (receptionSearchButton) { receptionSearchButton.disabled = false; receptionSearchButton.innerHTML = '<i class="fa-solid fa-magnifying-glass"></i>'; } }
  }
  receptionSearchButton?.addEventListener("click", lookupReceptionFile);
  receptionClearButton?.addEventListener("click", () => {
    ["numeroAvaluo", "tipoBien", "tipoAvaluo", "usuario", "solicitante", "valorAvaluo"].forEach((name) => { const field = form.elements.namedItem(name); if (field) field.value = ""; });
    clearReceptionSummary();
  });
  numberInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") { event.preventDefault(); lookupReceptionFile(); }
  });
  numberInput?.addEventListener("input", () => { window.clearTimeout(receptionLookupTimer); clearReceptionSummary(); });
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!canEditReception()) return;
    const draft = formDraft();
    const required = [draft.numeroAvaluo, draft.usuario, draft.tipoBien, draft.tipoAvaluo, draft.solicitante, draft.fechaAvaluo];
    if (!/^\d{4}$/.test(draft.numeroAvaluo)) { $("#formMessage").textContent = "El número de avalúo debe tener exactamente cuatro dígitos."; return; }
    if (!serverOnline) { $("#formMessage").textContent = "No fue posible comunicarse con el servidor de Recepción. Verifica la dirección, el puerto 3000 y /api/health antes de registrar."; return; }
    if (!authorizedAppraisalNumbers.includes(draft.numeroAvaluo)) { $("#formMessage").textContent = `El avalúo ${draft.numeroAvaluo} no ha sido autorizado para su registro por Administración o Auditoría. Autorízalo primero desde Avalúos > Validación.`; return; }
    if (records.some((record) => record.id !== editingId && normalizeNumber(record.numeroAvaluo) === draft.numeroAvaluo)) { $("#formMessage").textContent = `El avalúo ${draft.numeroAvaluo} ya se agregó.`; return; }
    if (required.some((value) => !value)) { $("#formMessage").textContent = "Completa los campos obligatorios: número de avalúo, fecha, tipo de bien, tipo de avalúo, usuario y solicitante."; return; }
    if (draft.pagado && (!draft.montoPagado || !draft.metodoPago || !draft.pagoEntregadoA || !draft.fechaPago)) { $("#formMessage").textContent = "Completa los datos de pago, incluido a quién se entregó el pago."; return; }
    const now = new Date().toISOString();
    const previousRecord = editingId ? records.find((record) => record.id === editingId) || {} : null;
    const fechaEntrega = deliveryDateForSave(draft, previousRecord);
    const candidate = editingId ? { ...previousRecord, ...draft, fechaEntrega, id: editingId, actualizadoEn: now } : { ...draft, fechaEntrega, id: `${Date.now()}-${Math.random().toString(16).slice(2)}`, creadoEn: now, actualizadoEn: now };
    try {
      $("#saveRecordButton").disabled = true;
      const saved = await saveRemoteRecord(candidate, Boolean(editingId));
      records = editingId ? records.map((record) => record.id === editingId ? saved : record) : [saved, ...records];
      saveRecords();
      closeDialog();
      render();
    } catch (error) {
      $("#formMessage").textContent = error.message;
    } finally {
      $("#saveRecordButton").disabled = false;
    }
  });

  function wordsUnderThousand(value) { const units = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"], teens = ["diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve"], tens = ["", "", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"], hundreds = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"]; if (value === 0) return ""; if (value === 100) return "cien"; const head = hundreds[Math.floor(value / 100)], rest = value % 100; if (rest < 10) return [head, units[rest]].filter(Boolean).join(" "); if (rest < 20) return [head, teens[rest - 10]].filter(Boolean).join(" "); if (rest < 30) return [head, rest === 20 ? "veinte" : `veinti${units[rest - 20]}`].filter(Boolean).join(" "); const ten = tens[Math.floor(rest / 10)], unit = units[rest % 10]; return [head, unit ? `${ten} y ${unit}` : ten].filter(Boolean).join(" "); }
  function wholeWords(value) { if (value === 0) return "cero"; if (value < 1000) return wordsUnderThousand(value); if (value < 1000000) { const thousands = Math.floor(value / 1000), rest = value % 1000; return [thousands === 1 ? "mil" : `${wordsUnderThousand(thousands)} mil`, wordsUnderThousand(rest)].filter(Boolean).join(" "); } const millions = Math.floor(value / 1000000), rest = value % 1000000; return [millions === 1 ? "un millón" : `${wholeWords(millions)} millones`, rest ? wholeWords(rest) : ""].filter(Boolean).join(" "); }
  function amountInWords(amount) { const normalized = Math.max(0, Number(amount) || 0), whole = Math.floor(normalized), cents = Math.round((normalized - whole) * 100).toString().padStart(2, "0"), raw = wholeWords(whole), words = raw.endsWith("uno") ? `${raw.slice(0, -3)}un` : raw; return `${words.charAt(0).toUpperCase()}${words.slice(1)} pesos ${cents}/100 M.N.`; }
  function receiptPrefix(record) { return String(record.area || record.tipoRegistro || record.tipoAvaluo || "").toLocaleLowerCase("es-MX").includes("fe pública") || String(record.area || record.tipoRegistro || "").toLocaleLowerCase("es-MX").includes("fe-publica") ? "CP6FE" : "CP6AV"; }
  async function nextReceiptFolio(prefix) {
    if (serverOnline) {
      const response = await apiRequest("/receipts/next", { method: "POST", body: JSON.stringify({ prefix }) });
      return response.folio;
    }
    let stored = {};
    try { const parsed = JSON.parse(localStorage.getItem(RECEIPT_SEQUENCE_KEY) || "{}"); stored = parsed && typeof parsed === "object" ? parsed : { AV: Number(parsed) || 9999 }; } catch { stored = {}; }
    const key = prefix === "CP6FE" ? "FE" : "AV";
    const current = Number(stored[key]) || 9999;
    const next = Math.max(current + 1, 10000);
    stored[key] = next;
    localStorage.setItem(RECEIPT_SEQUENCE_KEY, JSON.stringify(stored));
    return `${prefix}${String(next).padStart(5, "0")}`;
  }
  async function getReceiptFolio(record) {
    if (record.folioRecibo) return record.folioRecibo;
    if (!record.id) return serverOnline ? "CP6AV10000" : nextReceiptFolio(receiptPrefix(record));
    const folioRecibo = await nextReceiptFolio(receiptPrefix(record));
    const updated = { ...record, folioRecibo };
    records = records.map((item) => item.id === record.id ? updated : item);
    if (serverOnline) { try { await saveRemoteRecord(updated, true); } catch {} }
    saveRecords();
    return folioRecibo;
  }
  function receiptHtml(record) {
    const folio = escapeHtml(record.folioRecibo || "CP6AV10000");
    const fechaPago = escapeHtml(formatDate(record.fechaPago));
    const solicitante = escapeHtml(record.solicitante || "________________");
    const importe = escapeHtml(formatCurrency(record.montoPagado));
    const importeLetra = escapeHtml(amountInWords(record.montoPagado));
    const numeroAvaluo = escapeHtml(record.numeroAvaluo || "________________");
    const rawTipoBien = record.tipoBien || "No especificado";
    const rawTipoAvaluo = record.tipoAvaluo || "No especificado";
    const tipoBien = escapeHtml(rawTipoBien);
    const tipoAvaluo = escapeHtml(rawTipoAvaluo);
    const metodoPago = escapeHtml(record.metodoPago || "No especificado");
    const concepto = escapeHtml(`Elaboración y expedición de ${String(rawTipoAvaluo).toLocaleLowerCase("es-MX")} · Número de avalúo: ${record.numeroAvaluo || "________________"}.`);
    return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<title>Recibo de Pago - Correduría Pública No. 6</title>
<style>
@page{size:letter;margin:15mm 20mm}*{box-sizing:border-box}body{margin:0;background:#fff;color:#17243a;font-family:Arial,Helvetica,sans-serif;line-height:1.5;font-size:13px;-webkit-print-color-adjust:exact;print-color-adjust:exact}.receipt{width:100%;max-width:700px;min-height:94vh;margin:0 auto;display:flex;flex-direction:column;position:relative;overflow:hidden}.receipt-inner{flex:1;padding:34px 0 0;position:relative}.corner{display:none}.header{display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e4eaf2;padding-top:12px;padding-bottom:21px;padding-right:18px;position:relative;z-index:1;overflow:visible}.brand-name{font-size:17px;font-weight:800;letter-spacing:.2px;color:#162943}.brand-sub{margin-top:4px;font-size:10px;color:#718096;letter-spacing:1.1px;text-transform:uppercase}.brand-address{margin-top:5px;font-size:10px;color:#718096;line-height:1.45}.logo{width:82px;height:72px;flex:0 0 82px;display:grid;grid-template-columns:repeat(3,21px);grid-template-rows:repeat(3,21px);gap:4px;overflow:visible;position:relative;top:0;align-content:center;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:4px;align-content:center;justify-items:center;filter:drop-shadow(0 2px 3px rgba(26,43,67,.12))}.logo i{display:block;width:21px;height:21px;border-radius:2px;background:#111b2d}.logo i:nth-child(1),.logo i:nth-child(2),.logo i:nth-child(3){grid-row:1}.logo i:nth-child(1){grid-column:1}.logo i:nth-child(2){grid-column:2}.logo i:nth-child(3){grid-column:3}.logo i:nth-child(4){grid-row:2;grid-column:2}.logo i:nth-child(5){grid-row:2;grid-column:3}.logo i:nth-child(6){grid-row:3;grid-column:3}.title-row{text-align:center;padding:26px 0 21px;position:relative;z-index:1}.title{margin:0;color:#14253f;font-size:24px;letter-spacing:-.4px;font-weight:800}.meta{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:11px;margin-bottom:24px;position:relative;z-index:1}.meta-card{padding:13px 15px;border:1px solid #e4eaf2;border-radius:12px;background:#fbfcfe}.label{display:block;color:#8a98ab;font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;margin-bottom:6px}.value{display:block;color:#1d2e49;font-size:13px;font-weight:700}.folio{color:#800020}.section-title{display:flex;align-items:center;gap:9px;margin:0 0 11px;color:#263b59;font-size:11px;font-weight:800;letter-spacing:.5px;text-transform:uppercase;position:relative;z-index:1}.section-title:before{content:"";width:4px;height:15px;border-radius:4px;background:#246bfe}.client{padding:17px 19px;border:0;border-radius:0;background:transparent;margin-bottom:25px;position:relative;z-index:1}.client .value{font-size:14px}.client-top{display:flex;justify-content:space-between;align-items:flex-start;gap:22px}.client-amount{text-align:right}.client-amount .value{color:#246bfe;font-size:16px;font-weight:800}.location{margin-top:14px;padding-top:13px;border-top:1px solid #e5ebf3}.details{margin-bottom:24px;position:relative;z-index:1}.row{display:flex;align-items:baseline;gap:22px;padding:12px 0;border-bottom:1px solid #edf1f6;font-size:12px}.row:first-child{border-top:1px solid #edf1f6}.row .key{width:150px;flex:0 0 150px;color:#718096;font-weight:700}.row .data{color:#243752;font-weight:600}.money{margin:5px 0 24px;padding:19px 21px;border-radius:15px;background:#f1f4f8;color:#263b59;display:flex;justify-content:space-between;align-items:center;position:relative;z-index:1}.money-copy .label{color:#718096;margin-bottom:5px}.money-copy small{color:#8a98ab;font-size:9px}.amount{text-align:right;font-size:25px;font-weight:800;color:#246bfe;letter-spacing:-.5px}.signature{min-height:155px;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;text-align:center;position:relative;z-index:1}.date{font-size:12px;color:#718096;margin-bottom:48px}.line{width:245px;border-top:1px solid #263b59;margin-bottom:7px}.sign-label{font-size:10px;color:#53627a;font-weight:800;letter-spacing:1px;text-transform:uppercase}.footer{margin-top:27px;padding-top:12px;border-top:1px solid #e4eaf2;text-align:center;color:#8a98ab;font-size:9px;line-height:1.5;position:relative;z-index:1}.footer strong{color:#53627a}@media print{body{background:#fff}.receipt{max-width:100%;box-shadow:none}.header{padding-top:12px;padding-right:18px}.logo{flex-shrink:0;overflow:visible;display:grid;grid-template-columns:repeat(3,21px);grid-template-rows:repeat(3,21px)}}
</style>
</head>
<body>
<div class="receipt">
<div class="receipt-inner">
<div class="corner"></div>
<header class="header"><div><div class="brand-name">Correduría Pública 6</div><div class="brand-sub">Plaza Coahuila</div><div class="brand-address">Morelos 854 Ote., Col. Centro<br>Torreón, Coahuila</div></div><div class="logo" aria-label="Logo institucional"><i></i><i></i><i></i><i></i><i></i><i></i></div></header>
<section class="title-row"><h1 class="title">Recibo de pago</h1></section>
<section class="meta"><div class="meta-card"><span class="label">Folio del recibo</span><span class="value folio">${folio}</span></div><div class="meta-card"><span class="label">Fecha de pago</span><span class="value">${fechaPago}</span></div><div class="meta-card"><span class="label">Método de pago</span><span class="value">${metodoPago}</span></div></section>
<h2 class="section-title">Datos del solicitante</h2><section class="client"><div class="client-top"><div><span class="label">Recibí de</span><span class="value">${solicitante}</span></div><div class="client-amount"><span class="label">Cantidad de</span><span class="value">${importe}</span></div></div><div class="location"><span class="label">Concepto</span><span class="value">${concepto}</span></div></section>
<h2 class="section-title">Detalle del servicio</h2><section class="details"><div class="row"><span class="key">Tipo de bien</span><span class="data">${tipoBien}</span></div><div class="row"><span class="key">Tipo de avalúo</span><span class="data">${tipoAvaluo}</span></div></section>
<section class="signature"><div class="date">Torreón, Coahuila a ${fechaPago}</div><div class="line"></div><div class="sign-label">Firma de conformidad</div></section>
</div>
<footer class="footer"><strong>Correduría Pública No. 6 · Plaza Coahuila</strong><br>Este comprobante acredita la recepción del importe indicado por el servicio de elaboración y expedición del avalúo.</footer>
</div>
<script>window.onload=()=>window.print();<\/script>
</body>
</html>`;
  }
  async function openReceipt(record) { if (!record || !record.seEntregoA || !record.montoPagado || !record.numeroAvaluo || !record.tipoAvaluo) { $("#formMessage").textContent = "Completa quién recibe, cantidad, número y tipo de avalúo para generar el recibo."; return; } const receiptWindow = window.open("", "_blank", "width=980,height=900"); if (!receiptWindow) { alert("El navegador bloqueó la ventana del recibo. Permite ventanas emergentes e inténtalo de nuevo."); return; } try { const receiptRecord = { ...record, folioRecibo: await getReceiptFolio(record) }; receiptWindow.document.write(receiptHtml(receiptRecord)); receiptWindow.document.close(); } catch (error) { receiptWindow.close(); $("#formMessage").textContent = error.message; } }

  function reportData(start, end) {
    const active = records.filter((record) => dateInRange(record.fechaAvaluo, start, end) && !isExpiredWithoutDeliveryOrPayment(record));
    const paid = active.filter((record) => record.pagado);
    const pending = active.filter((record) => !record.pagado && !record.seEntregoA);
    const delivered = active.filter((record) => !record.pagado && Boolean(record.seEntregoA));
    return { paid, pending, delivered, totalPaid: paid.reduce((total, record) => total + parseMoney(record.montoPagado), 0) };
  }
  function inlineReportHtml(start, end) {
    const { paid, pending, delivered, totalPaid } = reportData(start, end);
    const pendingRows = pending.map((record) => `<tr><td>${escapeHtml(record.numeroAvaluo)}</td><td>${escapeHtml(record.usuario)}</td><td>${escapeHtml(record.solicitante)}</td><td>${escapeHtml(record.tipoBien)}</td><td>${escapeHtml(record.tipoAvaluo)}</td></tr>`).join("") || `<tr><td colspan="5" class="empty">No hay pendientes de entrega en este periodo.</td></tr>`;
    const deliveredRows = delivered.map((record) => `<tr><td>${escapeHtml(record.numeroAvaluo)}</td><td>${escapeHtml(record.solicitante)}</td><td>${escapeHtml(record.seEntregoA || "Sin especificar")}</td><td>Sin pago registrado</td></tr>`).join("") || `<tr><td colspan="4" class="empty">No hay avalúos entregados sin pago en este periodo.</td></tr>`;
    const paidRows = paid.map((record) => `<tr><td>${escapeHtml(record.numeroAvaluo)}</td><td>${escapeHtml(record.solicitante)}</td><td>${formatDate(record.fechaPago)}</td><td>${escapeHtml(record.pagoEntregadoA || "Sin especificar")}</td><td>${escapeHtml(record.metodoPago || "Sin especificar")}</td><td>${formatCurrency(record.montoPagado)}</td></tr>`).join("") || `<tr><td colspan="6" class="empty">No hay pagos registrados en este periodo.</td></tr>`;
    const deliverySummary = paid.reduce((result, record) => {
      const recipient = String(record.pagoEntregadoA || "Sin especificar").trim() || "Sin especificar";
      const current = result.get(recipient) || { count: 0, cashAmount: 0, transferAmount: 0, cardAmount: 0, total: 0 };
      const amount = parseMoney(record.montoPagado);
      const method = normalizeSearchText(record.metodoPago);
      current.count += 1;
      if (method === "efectivo") current.cashAmount += amount;
      if (method === "transferencia" || method === "deposito") current.transferAmount += amount;
      if (method === "tarjeta") current.cardAmount += amount;
      current.total += amount;
      result.set(recipient, current);
      return result;
    }, new Map());
    const totalCash = paid.filter((record) => normalizeSearchText(record.metodoPago) === "efectivo").reduce((total, record) => total + parseMoney(record.montoPagado), 0);
    const totalTransfer = paid.filter((record) => ["transferencia", "deposito"].includes(normalizeSearchText(record.metodoPago))).reduce((total, record) => total + parseMoney(record.montoPagado), 0);
    const totalCard = paid.filter((record) => normalizeSearchText(record.metodoPago) === "tarjeta").reduce((total, record) => total + parseMoney(record.montoPagado), 0);
    const deliveryRows = [...deliverySummary.entries()].sort((left, right) => right[1].total - left[1].total || left[0].localeCompare(right[0], "es-MX")).map(([recipient, summary]) => `<tr><td>${escapeHtml(recipient)}</td><td>${summary.count}</td><td>${formatCurrency(summary.cashAmount)}</td><td>${formatCurrency(summary.transferAmount)}</td><td>${formatCurrency(summary.cardAmount)}</td><td>${formatCurrency(summary.total)}</td></tr>`).join("") || `<tr><td colspan="6" class="empty">No hay pagos entregados en este periodo.</td></tr>`;
    const paymentCountLabel = `${paid.length} ${paid.length === 1 ? "pago" : "pagos"} en el periodo`;
    return `<article class="print-report"><header class="report-header"><p class="eyebrow">CORREDURÍA PÚBLICA 6 · PLAZA COAHUILA</p><h2>Resumen general de avalúos</h2><p>Av. Morelos 854 Oriente, Col. Centro · Torreón, Coahuila</p></header><div class="report-period"><strong>Periodo del reporte:</strong> ${formatDate(start)} al ${formatDate(end)}</div><section class="report-metrics"><article><span>Avalúos pagados</span><strong>${paid.length}</strong><span>En el periodo seleccionado</span></article><article class="report-amount"><span>Importe total pagado</span><strong>${formatCurrency(totalPaid)}</strong><span>Suma de pagos registrados</span></article><article><span>Entregados sin pago</span><strong>${delivered.length}</strong><span>Sin pago registrado</span></article></section><section class="report-table-section report-payment-summary"><div class="report-table-heading"><div><h3>¿A quién se entregó el pago?</h3><p>Importes agrupados por persona y método de pago.</p></div><span class="report-count-pill">${paymentCountLabel}</span></div><div class="report-table-wrap"><table><thead><tr><th>Pago entregado a</th><th>N.º de pagos</th><th>Efectivo</th><th>Depósito / transferencia</th><th>Tarjeta</th><th>Total recibido</th></tr></thead><tbody>${deliveryRows}</tbody><tfoot><tr><td>Total del periodo</td><td>${paid.length}</td><td>${formatCurrency(totalCash)}</td><td>${formatCurrency(totalTransfer)}</td><td>${formatCurrency(totalCard)}</td><td>${formatCurrency(totalPaid)}</td></tr></tfoot></table></div><p class="report-method-note">“Depósito / transferencia” agrupa únicamente los métodos registrados como depósito o transferencia.</p></section><div class="report-list-grid"><section class="report-table-section report-unpaid-list"><div class="report-table-heading"><div><h3>Entregados sin pago</h3><p>Identifica cuáles siguen sin pago registrado.</p></div><span class="report-count-pill">${delivered.length} ${delivered.length === 1 ? "avalúo" : "avalúos"}</span></div><div class="report-table-wrap"><table><thead><tr><th>Avalúo</th><th>Solicitante</th><th>Entregado a</th><th>Estado</th></tr></thead><tbody>${deliveredRows}</tbody></table></div></section><section class="report-table-section report-pending-list"><div class="report-table-heading"><div><h3>Pendientes de entrega</h3><p>Registros que aún no se han entregado ni pagado.</p></div><span class="report-count-pill">${pending.length} ${pending.length === 1 ? "avalúo" : "avalúos"}</span></div><div class="report-table-wrap"><table><thead><tr><th>Avalúo</th><th>Usuario</th><th>Solicitante</th><th>Tipo de bien</th><th>Tipo de avalúo</th></tr></thead><tbody>${pendingRows}</tbody></table></div></section></div><section class="report-table-section report-payment-detail"><div class="report-table-heading"><div><h3>Detalle de pagos registrados</h3><p>Consulta cada movimiento, destinatario, método e importe.</p></div><span class="report-count-pill">${paymentCountLabel}</span></div><div class="report-table-wrap"><table><thead><tr><th>Avalúo</th><th>Solicitante</th><th>Fecha de pago</th><th>Pago entregado a</th><th>Método</th><th>Importe</th></tr></thead><tbody>${paidRows}</tbody><tfoot><tr><td colspan="5">Importe total pagado</td><td>${formatCurrency(totalPaid)}</td></tr></tfoot></table></div></section></article>`;
  }
  function initialiseReportDates() { const week = currentWeekRange(); if (!$("#inlineReportStartDate").value) $("#inlineReportStartDate").value = week.start; if (!$("#inlineReportEndDate").value) $("#inlineReportEndDate").value = week.end; }
  function prepareInlineReport() {
    if (!canViewSummary()) return;
    const start = $("#inlineReportStartDate").value;
    const end = $("#inlineReportEndDate").value;
    const message = $("#inlineReportMessage");
    if (!start || !end || start > end) { message.textContent = "Selecciona un periodo válido: la fecha inicial debe ser anterior o igual a la final."; return; }
    message.textContent = "";
    $("#reportPreview").innerHTML = inlineReportHtml(start, end);
    $("#printInlineReportButton").disabled = false;
  }
  function printInlineReport() { if (!canViewSummary() || !$("#reportPreview .print-report")) return; window.print(); }

  const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
  function exportRecords() {
    if (!isAdmin()) return;
    const start = $("#exportStartDate").value;
    const end = $("#exportEndDate").value;
    const message = $("#exportMessage");
    if (!start || !end || start > end) { message.textContent = "Selecciona un periodo válido antes de descargar el archivo."; return; }
    const selectedRecords = prioritize(records.filter((record) => dateInRange(record.fechaAvaluo, start, end)));
    const rows = [["Número de avalúo", "Fecha del avalúo", "Usuario", "Tipo de bien", "Tipo de avalúo", "Solicitante", "Se entregó a", "Fecha de entrega", "Pagado", "Cantidad pagada", "Método de pago", "Fecha de pago", "Vence", "Observación", "Fecha de creación", "Última actualización"], ...selectedRecords.map((record) => [record.numeroAvaluo, formatDate(record.fechaAvaluo), record.usuario, record.tipoBien, record.tipoAvaluo, record.solicitante, record.seEntregoA, record.seEntregoA ? deliveryDateLabel(record) : "", record.pagado ? "Sí" : "No", record.pagado ? record.montoPagado : "", record.metodoPago, formatDate(record.fechaPago), formatDate(getExpiryDate(record.fechaAvaluo)), record.observacion, formatDate(record.creadoEn), formatDate(record.actualizadoEn)])];
    downloadBlob(new Blob([`\uFEFF${rows.map((row) => row.map(csvCell).join(",")).join("\r\n")}`], { type: "text/csv;charset=utf-8;" }), `control-avaluos-${start}-a-${end}.csv`);
    message.classList.remove("is-error");
    message.textContent = `${selectedRecords.length} ${selectedRecords.length === 1 ? "registro exportado" : "registros exportados"} del periodo seleccionado.`;
  }
  function downloadBlob(blob, filename) { const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = filename; document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(link.href); }
  async function exportBackup() {
    if (!isAdmin()) return;
    try {
      const backup = serverOnline ? await apiRequest("/export") : { app: "Control de Avalúos", version: BACKUP_VERSION, exportedAt: new Date().toISOString(), records };
      downloadBlob(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }), `respaldo-control-avaluos-${today()}.json`);
    } catch (error) { $("#importMessage").textContent = error.message; }
  }
  async function importBackup() {
    if (!isAdmin()) return;
    const file = $("#importFileInput").files?.[0];
    const mode = $("#importMode").value;
    const message = $("#importMessage");
    if (!file) { message.textContent = "Selecciona un archivo de respaldo JSON para importar."; return; }
    try {
      const source = JSON.parse(await file.text());
      const incoming = Array.isArray(source) ? source : source?.records;
      const incomingAppraisals = Array.isArray(source?.appraisals) ? source.appraisals.filter((item) => item && item.tipo === "automotriz" && Array.isArray(item.vehiculos)) : [];
      if (!Array.isArray(incoming)) throw new Error("Estructura no válida");
      const valid = incoming.filter((item) => item && typeof item === "object" && /^\d{4}$/.test(normalizeNumber(item.numeroAvaluo))).map(normalizeRecord);
      if (!valid.length && incoming.length) throw new Error("Sin registros compatibles");
      if (mode === "replace" && !window.confirm("Se reemplazarán todos los avalúos actuales por los del respaldo. ¿Deseas continuar?")) return;
      if (serverOnline) {
        await apiRequest("/import", { method: "POST", body: JSON.stringify({ mode, records: valid, appraisals: incomingAppraisals }) });
        const remoteState = await apiRequest("/state");
        records = remoteState.records.map(normalizeRecord);
        technicalAppraisals = Array.isArray(remoteState.appraisals) ? remoteState.appraisals : [];
      } else if (mode === "replace") {
        records = valid;
        technicalAppraisals = incomingAppraisals;
      } else {
        const existingByNumber = new Map(records.map((record) => [record.numeroAvaluo, record]));
        valid.forEach((record) => { const existing = existingByNumber.get(record.numeroAvaluo); if (existing) Object.assign(existing, { ...record, id: existing.id }); else records.push({ ...record, id: record.id || `${Date.now()}-${Math.random().toString(16).slice(2)}` }); });
        const existingAppraisals = new Map(technicalAppraisals.map((appraisal) => [appraisal.id, appraisal]));
        incomingAppraisals.forEach((appraisal) => existingAppraisals.set(appraisal.id, appraisal));
        technicalAppraisals = [...existingAppraisals.values()];
      }
      saveRecords();
      saveTechnicalAppraisals();
      window.dispatchEvent(new CustomEvent("control-avaluos:technical-appraisals-updated"));
      $("#importFileInput").value = "";
      message.classList.remove("is-error");
      message.textContent = `${valid.length} ${valid.length === 1 ? "registro fue importado" : "registros fueron importados"} correctamente${serverOnline ? " en la base central" : ""}.`;
      render();
    } catch { message.textContent = "No se pudo importar el archivo. Selecciona un respaldo JSON generado desde esta aplicación."; }
  }

  async function updateUserRole(user, nextRole) {
    if (!isAdmin() || !allUsers().includes(user) || DEFAULT_ROLE_BY_USER[user] === "admin" || !VALID_ROLES.includes(nextRole)) return;
    const message = $("#roleMessage");
    try {
      const remoteUser = remoteUsers?.find((item) => item.name === user);
      if (serverOnline && remoteUser) {
        const saved = await apiRequest(`/users/${encodeURIComponent(remoteUser.id)}`, { method: "PUT", body: JSON.stringify({ role: nextRole }) });
        remoteUsers = remoteUsers.map((item) => item.id === saved.id ? { ...item, ...saved } : item);
      } else {
        const roles = loadRoles();
        roles[user] = nextRole;
        saveRoles(roles);
      }
      message.classList.add("is-success");
      message.textContent = `${user} ahora tiene el rol ${roleLabel(nextRole)}.`;
      renderUserPermissions();
      applyRoleUi();
    } catch (error) { message.textContent = error.message; message.classList.add("is-error"); }
  }
  async function updateUserEmail(user, nextEmail) {
    if (!isAdmin() || !allUsers().includes(user)) return;
    const email = String(nextEmail || "").trim().toLowerCase();
    const message = $("#roleMessage");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { message.textContent = "Captura un correo electrónico válido."; message.classList.add("is-error"); return; }
    try {
      const remoteUser = remoteUsers?.find((item) => item.name === user);
      if (serverOnline && remoteUser) {
        const saved = await apiRequest(`/users/${encodeURIComponent(remoteUser.id)}`, { method: "PUT", body: JSON.stringify({ email }) });
        remoteUsers = remoteUsers.map((item) => item.id === saved.id ? { ...item, ...saved } : item);
      }
      message.classList.remove("is-error");
      message.classList.add("is-success");
      message.textContent = `Correo de ${user} actualizado.`;
      renderUserPermissions();
    } catch (error) { message.textContent = error.message; message.classList.add("is-error"); }
  }
  function renderUserPermissions() {
    const credentials = loadCredentials();
    $("#userPermissionsList").innerHTML = allUsers().map((user) => {
      const role = roleFor(user);
      const remoteUser = remoteUsers?.find((item) => item.name === user);
      const email = remoteUser?.email || "";
      const roleControl = DEFAULT_ROLE_BY_USER[user] === "admin" ? `<span class="role-badge admin">Administrador</span>` : `<details class="users-role-editor"><summary>${escapeHtml(roleLabel(role))}</summary><select class="role-select" data-role-user="${escapeHtml(user)}" aria-label="Cambiar rol de ${escapeHtml(user)}"><option value="editor" ${role === "editor" ? "selected" : ""}>Editor(a)</option><option value="viewer" ${role === "viewer" ? "selected" : ""}>Solo lectura</option><option value="valuador" ${role === "valuador" ? "selected" : ""}>Valuador</option><option value="auditor" ${role === "auditor" ? "selected" : ""}>Auditor</option></select></details>`;
      const emailEditor = `<details class="users-email-editor"><summary>Editar correo</summary><label class="user-email-editor">Correo electrónico<input type="email" value="${escapeHtml(email)}" data-email-user="${escapeHtml(user)}" placeholder="correo@ejemplo.com" required /><button type="button" class="text-action-button btn-copu-primary" data-save-email-user="${escapeHtml(user)}">Guardar correo</button></label></details>`;
      const emailLabel = email || "Correo no registrado";
      const hasPassword = Boolean(credentials[user] || remoteUser?.hasPassword);
      return `<article class="user-permission-row"><div class="user-initial">${escapeHtml(user.split(" ").map((part) => part[0]).slice(0, 2).join(""))}</div><div class="users-account-copy"><strong>${escapeHtml(user)}</strong><span class="users-account-email">${escapeHtml(emailLabel)}</span>${emailEditor}</div><div class="user-permission-status">${roleControl}<small>${hasPassword ? "Contraseña configurada" : "Sin contraseña"}</small></div></article>`;
    }).join("");
    $$(".role-select").forEach((select) => select?.addEventListener("change", () => updateUserRole(select.dataset.roleUser, select.value)));
    $$('[data-save-email-user]').forEach((button) => button?.addEventListener("click", () => { const input = document.querySelector(`[data-email-user="${CSS.escape(button.dataset.saveEmailUser)}"]`); updateUserEmail(button.dataset.saveEmailUser, input?.value); }));
  }

  async function registerUser(event) {
    event.preventDefault();
    if (!isAdmin()) return;
    const user = normalizeUserName($("#newUserName").value);
    const role = VALID_ROLES.includes($("#newUserRole").value) ? $("#newUserRole").value : "viewer";
    const email = String($("#newUserEmail").value || "").trim().toLowerCase();
    const message = $("#addUserMessage");
    if (user.length < 3) { message.textContent = "Escribe el nombre completo del nuevo usuario."; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { message.textContent = "Captura un correo electrónico válido."; return; }
    if (!/[\p{L}]/u.test(user)) { message.textContent = "El nombre debe incluir al menos una letra."; return; }
    if (allUsers().some((candidate) => candidate.localeCompare(user, "es", { sensitivity: "base" }) === 0)) { message.textContent = "Ese usuario ya está registrado."; return; }
    const nextRole = role === "editor" ? "editor" : "viewer";
    try {
      if (serverOnline) {
        const created = await apiRequest("/users", { method: "POST", body: JSON.stringify({ name: user, role: nextRole, email }) });
        remoteUsers = [...(remoteUsers || []), created];
      } else {
        const addedUsers = loadAddedUsers();
        addedUsers.push(user);
        saveAddedUsers(addedUsers);
        const roles = loadRoles();
        roles[user] = nextRole;
        saveRoles(roles);
      }
    } catch (error) { message.textContent = error.message; message.classList.add("is-error"); return; }
    $("#newUserName").value = "";
    $("#newUserEmail").value = "";
    message.classList.add("is-success");
    message.textContent = `${user} fue registrado como ${roleLabel(nextRole)}. Configura su contraseña antes de iniciar sesión.`;
    syncUserOptions();
    renderUserPermissions();
  }

  function renderNotarySettings() {
    const target = $("#notariesSettingsList");
    if (!target) return;
    target.innerHTML = notarias.length ? notarias.map((item) => `<article class="settings-data-row"><div><strong>Notaría ${escapeHtml(item.numero)} · ${escapeHtml(item.municipio)}</strong><span>${escapeHtml(item.nombre)}${item.direccion ? ` · ${escapeHtml(item.direccion)}` : ""}${item.telefono ? ` · ${escapeHtml(item.telefono)}` : ""}</span></div><div class="settings-row-actions"><button type="button" class="text-action-button btn-copu-primary" data-edit-notary="${escapeHtml(item.id)}">Editar</button><button type="button" class="text-action-button btn-copu-primary is-danger" data-delete-notary="${escapeHtml(item.id)}">Eliminar</button></div></article>`).join("") : '<p class="settings-empty">No hay notarías cargadas.</p>';
    target.querySelectorAll("[data-edit-notary]").forEach((button) => button?.addEventListener("click", () => { const item = notarias.find((candidate) => candidate.id === button.dataset.editNotary); if (!item) return; $("#notaryEditId").value = item.id; $("#notaryMunicipalityInput").value = item.municipio; $("#notaryNumberInput").value = item.numero; $("#notaryNameInput").value = item.nombre; $("#notaryAddressInput").value = item.direccion || ""; $("#notaryPhoneInput").value = item.telefono || ""; }));
    target.querySelectorAll("[data-delete-notary]").forEach((button) => button?.addEventListener("click", async () => { if (!window.confirm("¿Eliminar esta notaría?")) return; try { await apiRequest(`/notarias/${encodeURIComponent(button.dataset.deleteNotary)}`, { method: "DELETE" }); notarias = notarias.filter((item) => item.id !== button.dataset.deleteNotary); renderNotarySettings(); window.dispatchEvent(new CustomEvent("control-avaluos:notarias-updated", { detail: notarias })); } catch (error) { $("#notaryMessage").textContent = error.message; } }));
  }
  function renderAuthorizedFolios() {
    const targets = [$("#authorizedFoliosList"), $("#authorizedFoliosListAvaluos")].filter(Boolean);
    const validationCard = $(".validation-choice");
    const validationPanel = $("#avaluosAuthorizedFoliosPanel");
    const permitted = canAuthorizeFolios();
    validationCard?.classList.toggle("is-hidden", !permitted);
    if (validationPanel) validationPanel.classList.toggle("is-hidden", !permitted || !validationPanel.dataset.open);
    const markup = authorizedAppraisalNumbers.length ? authorizedAppraisalNumbers.map((number) => {
      const normalized = normalizeNumber(number);
      const registered = records.some((record) => normalizeNumber(record.numeroAvaluo) === normalized);
      return `<article class="settings-data-row"><div><strong>#${escapeHtml(number)}</strong><span class="folio-validation-status ${registered ? "is-registered" : "is-pending"}">${registered ? "Registrado en Recepción" : "Autorizado · pendiente de Recepción"}</span></div><button type="button" class="text-action-button btn-copu-primary is-danger" data-delete-authorized-folio="${escapeHtml(number)}">Retirar</button></article>`;
    }).join("") : '<p class="settings-empty">Aún no hay folios autorizados.</p>';
    targets.forEach((target) => { target.innerHTML = markup; target.querySelectorAll("[data-delete-authorized-folio]").forEach((button) => button?.addEventListener("click", async () => { try { await apiRequest(`/authorized-folios/${encodeURIComponent(button.dataset.deleteAuthorizedFolio)}`, { method: "DELETE" }); authorizedAppraisalNumbers = authorizedAppraisalNumbers.filter((value) => value !== button.dataset.deleteAuthorizedFolio); renderAuthorizedFolios(); } catch (error) { const message = $("#authorizedFolioMessage") || $("#authorizedFolioMessageAvaluos"); if (message) message.textContent = error.message; } })); });
  }
  function paintValidationRegistry() {
    const target = $("#validationRegistryList");
    if (!target) return;
    const filter = $("#validationRegistryFilter")?.value || "todos";
    $$('[data-validation-filter]').forEach((button) => {
      const active = button.dataset.validationFilter === filter;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    const query = String($("#validationRegistrySearch")?.value || "").trim().toLocaleLowerCase("es-MX");
    const uniqueValidationRows = new Map();
    validationRegistryRows.forEach((item) => {
      const key = normalizeNumber(item.numeroAvaluo) || String(item.id || item.numeroAvaluo || "");
      const previous = uniqueValidationRows.get(key);
      const currentStamp = new Date(item.fechaRegistro || item.creadoEn || 0).getTime();
      const previousStamp = previous ? new Date(previous.fechaRegistro || previous.creadoEn || 0).getTime() : -1;
      if (!previous || currentStamp >= previousStamp) uniqueValidationRows.set(key, item);
    });
    const visible = [...uniqueValidationRows.values()]
      .filter(item => filter === "todos" || (filter === "registrado" ? item.registrado : !item.registrado))
      .filter(item => !query || [item.numeroAvaluo, item.valuador, item.estado].some(value => String(value || "").toLocaleLowerCase("es-MX").includes(query)))
      .sort((a, b) => new Date(b.fechaRegistro || b.creadoEn || 0) - new Date(a.fechaRegistro || a.creadoEn || 0));
    const pages = Math.max(1, Math.ceil(visible.length / VALIDATION_PAGE_SIZE));
    validationRegistryPage = Math.min(Math.max(1, validationRegistryPage), pages);
    const start = (validationRegistryPage - 1) * VALIDATION_PAGE_SIZE;
    const items = visible.slice(start, start + VALIDATION_PAGE_SIZE);
    if (!items.length) { target.innerHTML = '<p class="settings-empty">No hay avalúos para este filtro.</p>'; return; }
    const firstButton = Math.max(1, Math.min(validationRegistryPage - 3, pages - 6));
    const pageButtons = Array.from({length: Math.min(7, pages)}, (_, index) => firstButton + index)
      .map(page => `<button type="button" class="table-page-button${page === validationRegistryPage ? " is-active" : ""}" data-validation-page="${page}" aria-current="${page === validationRegistryPage ? "page" : "false"}">${page}</button>`).join("");
    target.innerHTML = `<table class="validation-registry-table"><thead><tr><th>Número de avalúo</th><th>Fecha</th><th>Valuador</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${items.map(item => {
      const stamp = item.fechaRegistro || item.creadoEn;
      const date = stamp ? new Date(stamp).toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
      return `<tr><td><strong>${escapeHtml(item.numeroAvaluo)}</strong></td><td>${escapeHtml(date)}</td><td>${escapeHtml(item.valuador || "Sin valuador")}</td><td><span class="folio-validation-status ${item.registrado ? "is-registered" : "is-pending"}">${escapeHtml(item.estado || (item.registrado ? "Registrado en Recepción" : "Pendiente de Recepción"))}</span></td><td><button type="button" class="validation-delete-button" data-delete-validation-folio="${escapeHtml(item.numeroAvaluo)}" aria-label="Retirar folio ${escapeHtml(item.numeroAvaluo)}" title="Retirar folio"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="m19 6-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg></button></td></tr>`;
    }).join("")}</tbody></table><nav class="table-pagination validation-pagination" aria-label="Paginación de avalúos validados"><span>Mostrando ${start + 1}-${start + items.length} de ${visible.length}</span><div><button type="button" class="table-page-button" data-validation-page="${validationRegistryPage - 1}" ${validationRegistryPage === 1 ? "disabled" : ""} aria-label="Página anterior">‹</button>${pageButtons}<button type="button" class="table-page-button" data-validation-page="${validationRegistryPage + 1}" ${validationRegistryPage === pages ? "disabled" : ""} aria-label="Página siguiente">›</button></div></nav>`;
    target.querySelectorAll("[data-validation-page]").forEach(button => button.addEventListener("click", () => { if (button.disabled) return; validationRegistryPage = Number(button.dataset.validationPage); paintValidationRegistry(); }));
    target.querySelectorAll("[data-delete-validation-folio]").forEach(button => button.addEventListener("click", async () => {
      try {
        await apiRequest(`/authorized-folios/${encodeURIComponent(button.dataset.deleteValidationFolio)}`, { method: "DELETE" });
        authorizedAppraisalNumbers = authorizedAppraisalNumbers.filter(value => normalizeNumber(value) !== normalizeNumber(button.dataset.deleteValidationFolio));
        validationRegistryRows = validationRegistryRows.filter(item => normalizeNumber(item.numeroAvaluo) !== normalizeNumber(button.dataset.deleteValidationFolio));
        renderAuthorizedFolios(); paintValidationRegistry(); await renderValidationRegistry();
      } catch (error) { window.alert(error.message); }
    }));
  }
  async function renderValidationRegistry() {
    const target = $("#validationRegistryList");
    if (!target || !serverOnline || !canAuthorizeFolios()) return;
    const request = ++validationRegistryRequest;
    const user = activeSessionUser;
    try {
      const rows = await apiRequest("/authorized-folios/registry");
      if (request !== validationRegistryRequest || user !== activeSessionUser) return;
      validationRegistryRows = Array.isArray(rows) ? rows : [];
      paintValidationRegistry();
    } catch (error) {
      if (request !== validationRegistryRequest || user !== activeSessionUser) return;
      if (validationRegistryRows.length) paintValidationRegistry();
      else target.innerHTML = `<p class="settings-empty">${escapeHtml(error.message)}</p>`;
    }
  }
  async function renderPendingReceptionSummary() {
    const target = $("#pendingReceptionSummary");
    if (!target || !serverOnline) return;
    try { const data = await apiRequest("/summary/pending-reception"); const pending = Array.isArray(data.pending) ? data.pending : []; target.innerHTML = pending.length ? pending.map((item) => `<article class="settings-data-row"><div><strong>#${escapeHtml(item.numeroAvaluo || "Sin folio")}</strong><span>${escapeHtml(item.tipoAvaluo || item.tipo || "Avalúo técnico")} · ${escapeHtml(item.solicitante || "Sin solicitante")}</span></div></article>`).join("") : '<p class="settings-empty">No hay avalúos pendientes de registrar en Recepción.</p>'; } catch (error) { target.innerHTML = `<p class="settings-empty">${escapeHtml(error.message)}</p>`; }
  }
  async function refreshOperationalSettings() {
    if (!serverOnline) return;
    try { notarias = await apiRequest("/notarias"); authorizedAppraisalNumbers = await apiRequest("/authorized-folios"); window.__controlNotarias = notarias; window.__controlAuthorizedFolios = authorizedAppraisalNumbers; renderNotarySettings(); renderAuthorizedFolios(); renderPendingReceptionSummary(); window.dispatchEvent(new CustomEvent("control-avaluos:notarias-updated", { detail: notarias })); } catch (error) { const message = $("#notaryMessage"); if (message) message.textContent = error.message; }
  }
  function closeCustomSelects(except) {
    $$(".custom-select.is-open").forEach((wrapper) => { if (wrapper !== except) { wrapper.classList.remove("is-open"); wrapper.querySelector(".custom-select-menu")?.style.setProperty("display", "none", "important"); wrapper.__restoreCustomMenu?.(); } });
  }
  function enhanceSelect(select) {
    if (!select || select.dataset.customEnhanced === "true") return;
    select.dataset.customEnhanced = "true";
    const wrapper = document.createElement("div");
    wrapper.className = `custom-select${select.id === "methodInput" ? " custom-select-opens-up" : ""}`;
    if (select.id === "statusViewSelect") wrapper.classList.add("reception-native-filter-wrap");
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    select.classList.add("custom-select-native");
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "custom-select-trigger";
    trigger.setAttribute("aria-haspopup", "listbox");
    const menu = document.createElement("div");
    menu.className = "custom-select-menu";
    menu.setAttribute("role", "listbox");
    function syncOptions() {
      const selected = select.options[select.selectedIndex];
      if (select.id === "loginUser") {
        const selectedName = String(selected?.value || "").trim();
        const remote = Array.isArray(remoteUsers) ? remoteUsers.find((item) => String(item.name || "") === selectedName) : null;
        trigger.classList.toggle("admin-user-trigger-selected", Boolean(selectedName));
        trigger.innerHTML = selectedName
          ? `<strong>${escapeHtml(selectedName)}</strong><small>${escapeHtml(`${roleLabel(roleFor(selectedName))} · ${remote?.email || "Correo no registrado"}`)}</small>`
          : `<span>Selecciona tu usuario</span>`;
      } else {
        trigger.textContent = selected?.textContent || "Selecciona una opción";
      }
      trigger.setAttribute("aria-expanded", String(wrapper.classList.contains("is-open")));
      menu.innerHTML = [...select.options].map((option, index) => `<button type="button" class="custom-select-option${option.selected ? " is-selected" : ""}" role="option" aria-selected="${option.selected}" data-option-index="${index}">${escapeHtml(option.textContent || "")}</button>`).join("");
      menu.querySelectorAll("[data-option-index]").forEach((optionButton) => optionButton?.addEventListener("click", () => {
        select.selectedIndex = Number(optionButton.dataset.optionIndex);
        select.dispatchEvent(new Event("change", { bubbles: true }));
        wrapper.classList.remove("is-open");
        wrapper.__restoreCustomMenu?.();
        syncOptions();
      }));
    }
    trigger?.addEventListener("click", () => {
      const open = !wrapper.classList.contains("is-open");
      const floatingMenu = select.id === "methodInput" || select.id === "paymentDeliveredToInput";
      closeCustomSelects(wrapper);
      wrapper.classList.toggle("is-open", open);
      menu.style.setProperty("display", open ? "grid" : "none", "important");
      if (!open && floatingMenu) wrapper.__restoreCustomMenu?.();
      if (open && floatingMenu) {
        const rect = trigger.getBoundingClientRect();
        wrapper.__restoreCustomMenu = () => {
          if (menu.parentNode !== wrapper) wrapper.appendChild(menu);
          menu.classList.remove("custom-select-menu-floating");
          menu.style.removeProperty("position");
          menu.style.removeProperty("left");
          menu.style.removeProperty("top");
          menu.style.removeProperty("bottom");
          menu.style.removeProperty("width");
          menu.style.removeProperty("max-height");
          menu.style.removeProperty("opacity");
          menu.style.removeProperty("pointer-events");
          menu.style.removeProperty("z-index");
          menu.style.removeProperty("display");
        };
        document.body.appendChild(menu);
        menu.classList.add("custom-select-menu-floating");
        menu.style.setProperty("position", "fixed", "important");
        menu.style.setProperty("left", `${Math.round(rect.left)}px`, "important");
        menu.style.setProperty("width", `${Math.round(rect.width)}px`, "important");
        menu.style.setProperty("bottom", `${Math.max(8, Math.round(window.innerHeight - rect.top + 7))}px`, "important");
        menu.style.setProperty("top", "auto", "important");
        menu.style.setProperty("max-height", `${Math.min(320, Math.max(150, Math.round(rect.top - 16)))}px`, "important");
        menu.style.setProperty("opacity", "1", "important");
        menu.style.setProperty("pointer-events", "auto", "important");
        menu.style.setProperty("z-index", "30000", "important");
      }
      if (select.id === "methodInput") {
        menu.style.setProperty("top", "auto", "important");
        if (!floatingMenu) menu.style.setProperty("bottom", "calc(100% + 7px)", "important");
        menu.style.setProperty("transform-origin", "bottom", "important");
      }
      syncOptions();
    });
    select?.addEventListener("change", syncOptions);
    const optionObserver = new MutationObserver(syncOptions);
    optionObserver.observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ["selected"] });
    wrapper.__syncCustomOptions = syncOptions;
    select.__customWrapper = wrapper;
    wrapper.append(trigger, menu);
    syncOptions();
  }
  function enhanceAllSelects() { $("body").querySelectorAll("select:not([data-custom-enhanced='true'])").forEach(enhanceSelect); }
  function normalizePaymentMethodOptions() {
    const select = $("#methodInput");
    if (!select) return;
    const currentValue = String(select.value || "").trim();
    const officialMethods = ["Efectivo", "Transferencia", "Tarjeta"];
    select.replaceChildren(new Option("Selecciona una opción", ""), ...officialMethods.map((method) => new Option(method, method)));
    select.value = officialMethods.includes(currentValue) ? currentValue : "";
  }
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".custom-select") && !event.target.closest(".custom-select-menu-floating")) closeCustomSelects();
  });
  const selectObserver = new MutationObserver(enhanceAllSelects);
  selectObserver.observe(document.body, { childList: true, subtree: true });
  normalizePaymentMethodOptions();
  enhanceAllSelects();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker?.addEventListener("controllerchange", () => {
      const requestDialog = document.querySelector("#publicRequestDialog");
      const activeForm = requestDialog?.open ? document.querySelector("#publicRequestForm") : document.querySelector("form:focus-within");
      const message = activeForm?.querySelector("#publicRequestMessage") || (activeForm?.id === "recordForm" ? document.querySelector("#formMessage") : null);
      if (activeForm && message) {
        message.textContent = "Hay una actualización disponible. Tus datos siguen en esta pantalla; termina o guarda el formulario antes de recargar.";
        message.className = "form-message is-success";
        message.hidden = false;
      }
    });
  }
  loginForm?.addEventListener("submit", authenticate);
  loginUser?.addEventListener("change", () => { syncCredentialSetupVisibility(); syncAdminLoginPreview(); });
  $("#openInternalAccessButton")?.addEventListener("click", () => { loginMessage.textContent = ""; loginPassword.value = ""; syncCredentialSetupVisibility(); syncAdminLoginPreview(); adminAccessDialog.showModal(); window.setTimeout(() => loginUser.focus(), 40); });
  $("#closeAdminAccessButton")?.addEventListener("click", () => adminAccessDialog.close());
  $("#cancelAdminAccessButton")?.addEventListener("click", () => adminAccessDialog.close());
  $("#taskForm")?.addEventListener("submit", createTask);
  $("#homeButton")?.addEventListener("click", (event) => { event.preventDefault(); switchAppView("inicio"); });
  $$('[data-home-action]').forEach((card) => card?.addEventListener('click', () => openHomeAction(card.dataset.homeAction)));
  $$('[data-home-filter]').forEach((button) => button.addEventListener("click", () => {
    homeRequestFilter = button.dataset.homeFilter || "todos";
    homeRequestsPage = 1;
    renderAdminHome();
  }));
  $("#homeUserFilter")?.addEventListener("change", (event) => {
    workspaceSelectedUser = event.target.value || "__all";
    homeRequestsPage = 1;
    renderAdminHome();
  });
  $("#homeDateFilter")?.addEventListener("change", (event) => {
    homeDateFilter = event.target.value || "week";
    $("#homeCustomDates") && ($("#homeCustomDates").hidden = homeDateFilter !== "custom");
    homeRequestsPage = 1;
    renderAdminHome();
  });
  ["#homeStartDate", "#homeEndDate"].forEach((selector) => $(selector)?.addEventListener("change", () => {
    homeRequestsPage = 1;
    renderAdminHome();
  }));
  $("#homeRequestsPagination")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-home-page]");
    if (!button || button.disabled) return;
    homeRequestsPage = Number(button.dataset.homePage) || 1;
    renderAdminHome();
  });
  $("#openCredentialSetupButton")?.addEventListener("click", openCredentialSetup);
  $("#adminProfileButton")?.addEventListener("click", openCredentialSetup);
  manageUsersButton?.addEventListener("click", () => switchAppView("usuarios"));
  credentialForm?.addEventListener("submit", saveCredential);
  $("#closeCredentialDialogButton")?.addEventListener("click", closeCredentialSetup);
  $("#cancelCredentialDialogButton")?.addEventListener("click", closeCredentialSetup);
  $("#inlineCredentialForm")?.addEventListener("submit", saveInlineCredential);
  $("#addUserForm")?.addEventListener("submit", registerUser);
  const profileButton = $("#profileButton");
  const profileMenu = $("#profileMenu");
  const closeProfileMenu = () => { if (profileMenu) profileMenu.hidden = true; profileButton?.setAttribute("aria-expanded", "false"); };
  function profileRequestMatches(item, selectedUser) {
    const normalizedSelected = String(selectedUser || "").trim().toLowerCase();
    if (normalizedSelected === "__all") return true;
    const candidates = [item.asesor, item.usuario, item.creadoPor, item.creadoPorNombre, item.asignadoA, item.responsable, item.solicitante?.nombre, item.solicitante?.correo].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean);
    const selected = Array.isArray(remoteUsers) ? remoteUsers.find((user) => String(user.name || "").toLowerCase() === normalizedSelected) : null;
    return candidates.includes(normalizedSelected) || Boolean(selected?.email && candidates.includes(String(selected.email).toLowerCase()));
  }
  function syncProfileMetricsFilter(user) {
    const wrap = $("#profileMetricsFilterWrap");
    const select = $("#profileMetricsFilter");
    const isAdmin = roleFor(user) === "admin";
    if (!wrap || !select) return;
    wrap.hidden = !isAdmin;
    if (!isAdmin) return;
    const selected = select.value || "__all";
    const users = Array.isArray(remoteUsers) ? remoteUsers : [];
    select.innerHTML = `<option value="__all">Todos los usuarios</option>${users.map((item) => `<option value="${escapeHtml(item.name)}">${escapeHtml(item.name)}</option>`).join("")}`;
    select.value = users.some((item) => item.name === selected) || selected === "__all" ? selected : "__all";
  }
  function profileRequestDate(item) {
    const value = item?.fechaSolicitud || item?.createdAt || item?.fecha || item?.date || item?.creadoEn || item?.updatedAt || "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  function profileRequestStatus(item) {
    const status = String(item?.estado || "recibida").trim().toLowerCase();
    return status === "concluida" ? "concluida" : status === "vencido" ? "vencido" : status === "cancelada" ? "cancelada" : "pendiente";
  }
  function profileRequestRecord(item) {
    const appraisalNumber = String(item?.numeroAvaluo || "").replace(/\D/g, "");
    return (appraisalNumber && records.find((record) => String(record?.numeroAvaluo || "").replace(/\D/g, "") === appraisalNumber)) || item;
  }
  function profileRequestCategory(item) {
    const workflowStatus = profileRequestStatus(item);
    if (workflowStatus === "vencido") return "vencido";
    const appraisalNumber = String(item?.numeroAvaluo || item?.numeroAvalúo || item?.avaluo || "").replace(/\D/g, "");
    const source = appraisalNumber ? records.find((record) => String(record?.numeroAvaluo || "").replace(/\D/g, "") === appraisalNumber) : null;
    if (!source) return workflowStatus;
    const flag = (value) => [true, 1, "1", "true", "si", "sí", "yes", "pagado"].includes(typeof value === "string" ? value.trim().toLowerCase() : value);
    const paid = flag(source?.pagado);
    const deliveryValue = String(source?.seEntregoA || "").trim().toLowerCase();
    const delivered = Boolean(deliveryValue && !["no", "false", "0", "pendiente", "sin entregar"].includes(deliveryValue));
    if (paid) return "pagado";
    if (delivered) return "entregado-sin-pago";
    return "pendiente-entrega";
  }
  function profileRequestCategoryLabel(item) {
    return { pagado: "Pagado", "pendiente-entrega": "Pendiente de entrega", "entregado-sin-pago": "Entregado sin pago", vencido: "Vencido" }[profileRequestCategory(item)] || (profileRequestStatus(item) === "concluida" ? "Concluido" : "Pendiente");
  }
  function profileDateRange() {
    const period = $("#profilePeriodFilter")?.value || "all";
    if (period === "all") return null;
    if (period === "custom") {
      const start = $("#profileStartDate")?.value ? new Date(`${$("#profileStartDate").value}T00:00:00`) : null;
      const end = $("#profileEndDate")?.value ? new Date(`${$("#profileEndDate").value}T23:59:59`) : null;
      return { start, end };
    }
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (period === "week") start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    if (period === "month") start.setDate(1);
    return { start, end: now };
  }
  function profileRequestMatchesDate(item, range) {
    if (!range) return true;
    const date = profileRequestDate(item);
    if (!date) return false;
    return (!range.start || date >= range.start) && (!range.end || date <= range.end);
  }
  function profileRequestDisplayDate(item) {
    const date = profileRequestDate(item);
    return date ? date.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }).replace(" de ", " ") : "—";
  }
  function profileRequestOwner(item) {
    const specific = item?.datosEspecificos || {};
    const linkedRecord = profileRequestRecord(item);
    return String(item?.propietario || specific.propietario || specific.razonSocial || linkedRecord?.propietario || linkedRecord?.razonSocial || "").trim() || "No registrado";
  }
  function profileRequestAddress(item) {
    const specific = item?.datosEspecificos || {};
    const linkedRecord = profileRequestRecord(item);
    const linkedSpecific = linkedRecord?.datosEspecificos || {};
    const direct = String(specific.direccionVisita || specific.direccion_visita || specific.direccion || item?.contactoVisita?.direccion || item?.direccionVisita || item?.direccion || linkedSpecific.direccionVisita || linkedSpecific.direccion_visita || linkedRecord?.direccionVisita || linkedRecord?.direccion || "").trim();
    if (direct) return direct;
    const sources = [specific, linkedSpecific, item?.ubicacion || {}, linkedRecord?.ubicacion || {}];
    const firstPart = (...keys) => {
      for (const source of sources) {
        for (const key of keys) {
          const value = String(source?.[key] || "").trim();
          if (value) return value;
        }
      }
      return "";
    };
    const addressParts = [
      firstPart("calle", "direccion_calle"),
      firstPart("numeroExterior", "numero", "direccion_numero"),
      firstPart("colonia", "direccion_colonia"),
      firstPart("municipio", "municipio_visita"),
      firstPart("estado", "estado_visita"),
    ].filter(Boolean);
    return addressParts.length ? addressParts.join(", ") : "Sin ubicación registrada";
  }
  function profileRequestApplicant(item) {
    return String(item?.solicitante?.nombre || item?.solicitante?.name || item?.nombreSolicitante || item?.nombre || "—").trim();
  }
  function profileRequestFolio(item) { return String(item?.folio || item?.numeroSolicitud || item?.id || "—"); }
  function profileRequestAppraisal(item) { return String(item?.numeroAvaluo || item?.numeroAvalúo || item?.avaluo || "—"); }
  function profileRequestMatches(item, selectedUser) {
    const normalizedSelected = String(selectedUser || "").trim().toLowerCase();
    if (normalizedSelected === "__all") return true;
    const candidates = [item.asesor, item.usuario, item.creadoPor, item.creadoPorNombre, item.asignadoA, item.responsable, item.solicitante?.nombre, item.solicitante?.correo].map((value) => String(value || "").trim().toLowerCase()).filter(Boolean);
    const selected = Array.isArray(remoteUsers) ? remoteUsers.find((user) => String(user.name || "").toLowerCase() === normalizedSelected) : null;
    return candidates.includes(normalizedSelected) || Boolean(selected?.email && candidates.includes(String(selected.email).toLowerCase()));
  }
  function renderProfileRequestsTable(list) {
    const target = $("#profileRequestsTable");
    const pagination = $("#profileRequestsPagination");
    if (!target || !pagination) return;
    const totalPages = Math.max(1, Math.ceil(list.length / PROFILE_REQUESTS_PAGE_SIZE));
    profileRequestsPage = Math.min(Math.max(1, profileRequestsPage), totalPages);
    const pageItems = list.slice((profileRequestsPage - 1) * PROFILE_REQUESTS_PAGE_SIZE, profileRequestsPage * PROFILE_REQUESTS_PAGE_SIZE);
    if (!pageItems.length) target.innerHTML = '<div class="cp6-profile-empty">No hay avalúos que coincidan con los filtros seleccionados.</div>';
    else target.innerHTML = `<table class="cp6-profile-table"><thead><tr><th>Número de solicitud</th><th>Número de avalúo</th><th>Solicitante</th><th>Dirección del inmueble</th><th>Estado</th><th>Fecha</th><th>Ver</th></tr></thead><tbody>${pageItems.map((item) => { const status = profileRequestCategory(item); return `<tr><td><strong>${escapeHtml(profileRequestFolio(item))}</strong></td><td>${escapeHtml(profileRequestAppraisal(item))}</td><td>${escapeHtml(profileRequestApplicant(item))}</td><td>${escapeHtml(profileRequestAddress(item))}</td><td><span class="cp6-profile-status is-${status}"><i></i>${escapeHtml(profileRequestCategoryLabel(item))}</span></td><td>${escapeHtml(profileRequestDisplayDate(item))}</td><td><button aria-label="Ver detalle" class="cp6-profile-view" data-profile-request-detail="${escapeHtml(item.id || "")}" title="Ver detalle" type="button"><i class="fa-regular fa-eye" aria-hidden="true"></i><span class="cp6-profile-view-label">Ver</span></button></td></tr>`; }).join("")}</tbody></table>`;
    const first = list.length ? (profileRequestsPage - 1) * PROFILE_REQUESTS_PAGE_SIZE + 1 : 0;
    const last = Math.min(profileRequestsPage * PROFILE_REQUESTS_PAGE_SIZE, list.length);
    const paginationItems = [];
    const pageStart = Math.max(1, profileRequestsPage - 2);
    const pageEnd = Math.min(totalPages, profileRequestsPage + 2);
    paginationItems.push(1);
    if (pageStart > 2) paginationItems.push("ellipsis");
    for (let page = Math.max(2, pageStart); page <= Math.min(totalPages - 1, pageEnd); page += 1) paginationItems.push(page);
    if (pageEnd < totalPages - 1) paginationItems.push("ellipsis");
    if (totalPages > 1) paginationItems.push(totalPages);
    const pages = paginationItems.map((page) => page === "ellipsis" ? '<span class="cp6-pagination-ellipsis" aria-hidden="true">…</span>' : `<button type="button" data-profile-page="${page}" class="${page === profileRequestsPage ? "is-active" : ""}">${page}</button>`).join("");
    pagination.innerHTML = `<div><button type="button" data-profile-page="${profileRequestsPage - 1}" ${profileRequestsPage === 1 ? "disabled" : ""}>‹</button>${pages}<button type="button" data-profile-page="${profileRequestsPage + 1}" ${profileRequestsPage === totalPages ? "disabled" : ""}>›</button></div>`;
    pagination.querySelectorAll("[data-profile-page]").forEach((button) => button.addEventListener("click", () => { if (button.disabled) return; profileRequestsPage = Number(button.dataset.profilePage) || 1; renderProfileDashboard(); }));
    target.querySelectorAll("[data-profile-request-detail]").forEach((button) => button.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); window.SolicitudesControl?.openDetail?.(button.dataset.profileRequestDetail); }));
  }
  function renderProfileDashboard() {
    const user = String(activeSessionUser || "");
    syncProfileMetricsFilter(user);
    const selected = roleFor(user) === "admin" ? ($("#profileMetricsFilter")?.value || "__all") : user;
    const allRequests = Array.isArray(window.__controlSolicitudes) ? window.__controlSolicitudes : [];
    const range = profileDateRange();
    const baseList = allRequests.filter((item) => profileRequestMatches(item, selected) && profileRequestMatchesDate(item, range));
    const completed = baseList.filter((item) => profileRequestStatus(item) === "concluida").length;
    const pending = baseList.filter((item) => profileRequestStatus(item) === "pendiente").length;
    const categoryCounts = baseList.reduce((counts, item) => { const category = profileRequestCategory(item); counts[category] = (counts[category] || 0) + 1; return counts; }, {});
    const performanceUser = selected === "__all" ? (roleFor(user) === "admin" ? "Todos los usuarios" : user) : selected;
    const productionRate = baseList.length ? Math.round((completed / baseList.length) * 100) : 0;
    const paid = categoryCounts.pagado || 0;
    const collectionRate = completed ? Math.round((paid / completed) * 100) : 0;
    const globalPerformance = Math.round((productionRate + collectionRate) / 2);
    const performanceCard = $("#profilePerformanceCard");
    if (performanceCard) {
      performanceCard.hidden = false;
      $("#profilePerformanceUser") && ($("#profilePerformanceUser").textContent = `Usuario seleccionado: ${performanceUser}`);
      $("#profileProductionRate") && ($("#profileProductionRate").textContent = `${productionRate}%`);
      $("#profileProductionBreakdown") && ($("#profileProductionBreakdown").textContent = `${completed} concluidos de ${baseList.length} solicitudes`);
      $("#profileProductionBar") && ($("#profileProductionBar").style.width = `${productionRate}%`);
      $("#profileCollectionRate") && ($("#profileCollectionRate").textContent = `${collectionRate}%`);
      $("#profileCollectionBreakdown") && ($("#profileCollectionBreakdown").textContent = `${paid} pagados de ${completed} concluidos`);
      $("#profileCollectionBar") && ($("#profileCollectionBar").style.width = `${collectionRate}%`);
      $("#profileGlobalPerformance") && ($("#profileGlobalPerformance").textContent = `${globalPerformance}%`);
    }
    $("#profileTotalRequests") && ($("#profileTotalRequests").textContent = String(baseList.length));
    $("#profilePendingRequests") && ($("#profilePendingRequests").textContent = String(pending));
    $("#profileCompletedRequests") && ($("#profileCompletedRequests").textContent = String(completed));
    $("#profilePaidRequests") && ($("#profilePaidRequests").textContent = String(categoryCounts.pagado || 0));
    $("#profileDeliveryPendingRequests") && ($("#profileDeliveryPendingRequests").textContent = String(categoryCounts["pendiente-entrega"] || 0));
    $("#profileUnpaidDeliveredRequests") && ($("#profileUnpaidDeliveredRequests").textContent = String(categoryCounts["entregado-sin-pago"] || 0));
    $("#profileExpiredRequests") && ($("#profileExpiredRequests").textContent = String(categoryCounts.vencido || 0));
    const status = profileQuickFilter;
    const visible = baseList.filter((item) => { const category = profileRequestCategory(item); return !status || (status === "pendiente" || status === "concluida" ? profileRequestStatus(item) === status : category === status); });
    const periodLabel = { all: "Todas las fechas", today: "Hoy", week: "Esta semana", month: "Este mes", custom: "Rango personalizado" }[$("#profilePeriodFilter")?.value || "all"];
    $("#profileListSummary") && ($("#profileListSummary").textContent = `Mostrando: ${selected === "__all" ? "Todos los usuarios" : selected} · ${periodLabel}`);
    const followups = [{ label: "Recibidas", value: baseList.length, color: "blue", description: "Solicitudes recibidas en el sistema." }, { label: "En proceso", value: pending, color: "gold", description: "Solicitudes en proceso de asignación o evaluación." }, { label: "Concluidas", value: completed, color: "green", description: "Solicitudes finalizadas y entregadas." }];
    const max = Math.max(baseList.length, 1);
    $("#profileFollowupList") && ($("#profileFollowupList").innerHTML = followups.map((item) => `<div class="cp6-followup-row"><div class="cp6-followup-title"><span><i class="is-${item.color}"></i>${item.label}</span><strong>${Math.round((item.value / max) * 100)}% <small>${item.value}</small></strong></div><p>${item.description}</p><div class="cp6-followup-bar"><i class="is-${item.color}" style="width:${Math.max(item.value ? 5 : 0, Math.round((item.value / max) * 100))}%"></i></div></div>`).join(""));
    renderProfileRequestsTable(visible);
  }
  const openAdminProfile = () => {
    closeProfileMenu();
    const user = String(activeSessionUser || "");
    const remote = Array.isArray(remoteUsers) ? remoteUsers.find((item) => item.name === user) : null;
    $("#profilePageName") && ($("#profilePageName").textContent = user || "No registrado");
    $("#profilePageInitial") && ($("#profilePageInitial").textContent = Array.from(user.trim())[0]?.toLocaleUpperCase("es-MX") || "U");
    $("#profilePageEmail") && ($("#profilePageEmail").textContent = remote?.email || "No registrado");
    $("#profilePagePhone") && ($("#profilePagePhone").textContent = remote?.phone || "No registrado");
    $("#profilePageRole") && ($("#profilePageRole").textContent = roleLabel(roleFor(user)));
    $("#profilePageBrokerage") && ($("#profilePageBrokerage").textContent = remote?.brokerage || "Correduría Pública 6 - Torreón");
    switchAppView("perfil");
    profileRequestsPage = 1;
    renderProfileDashboard();
  };
  profileButton?.addEventListener("click", (event) => { event.stopPropagation(); const open = profileMenu?.hidden !== false; if (profileMenu) profileMenu.hidden = !open; profileButton.setAttribute("aria-expanded", String(open)); });
  $("#profileChangePasswordButton")?.addEventListener("click", openCredentialSetup);
  $("#profileMetricsFilter")?.addEventListener("change", () => { profileRequestsPage = 1; renderProfileDashboard(); });
  $("#profilePeriodFilter")?.addEventListener("change", (event) => { $("#profileCustomDates") && ($("#profileCustomDates").hidden = event.target.value !== "custom"); profileRequestsPage = 1; renderProfileDashboard(); });
  $("#profileStartDate")?.addEventListener("change", () => { profileRequestsPage = 1; renderProfileDashboard(); });
  $("#profileEndDate")?.addEventListener("change", () => { profileRequestsPage = 1; renderProfileDashboard(); });
  document.querySelectorAll("[data-profile-quick-filter]").forEach((button) => button.addEventListener("click", () => { profileQuickFilter = button.dataset.profileQuickFilter || ""; profileRequestsPage = 1; renderProfileDashboard(); }));
  window.addEventListener("control-avaluos:home-refresh", () => { if (activeAppView === "perfil") renderProfileDashboard(); });
  $("#logoutHeaderButton")?.addEventListener("click", resetAuthUiBeforeLogout);
  profileMenu?.querySelectorAll("[data-profile-action]").forEach((button) => button?.addEventListener("click", () => { const action = button.dataset.profileAction; if (action === "data") openAdminProfile(); else if (action === "password") { closeProfileMenu(); openCredentialSetup(); } else { closeProfileMenu(); resetAuthUiBeforeLogout(); } }));
  document.addEventListener("click", (event) => { if (profileMenu && !event.target.closest(".profile-menu-wrap")) closeProfileMenu(); });
  $("#profilePageBackButton")?.addEventListener("click", () => switchAppView("perfil"));
  $("#newRecordButton")?.addEventListener("click", () => openDialog());
  $("#newTechnicalAppraisalButton")?.addEventListener("click", () => window.dispatchEvent(new CustomEvent("control-avaluos:open-technical-creation")));
  $("#backAvaluosButton")?.addEventListener("click", () => {
    const creationPanel = $("#technicalCreationPanel");
    const mobiliarioEditor = $("#mobiliarioEditor");
    const automotrizEditor = $("#automotrizEditor");
    const editingTechnical = !creationPanel.hidden || !mobiliarioEditor.hidden || !automotrizEditor.hidden;
    if (editingTechnical) window.dispatchEvent(new CustomEvent("control-avaluos:close-technical-creation"));
    else window.dispatchEvent(new CustomEvent("control-avaluos:section", { detail: "inicio" }));
  });
  window.addEventListener("control-avaluos:subsection-change", (event) => {
    const section = event.detail;
    $("#avaluosView")?.classList.toggle("is-validating", section === "validacion");
    // Cambiar entre Recepción, Gestión o Validación siempre abandona el formulario.
    if (section !== "recepcion") window.dispatchEvent(new CustomEvent("control-avaluos:close-reception-editor"));
    if (section !== "crear") window.dispatchEvent(new CustomEvent("control-avaluos:close-technical-creation"));
    const details = {
      inicio: { title: "Gestión de Avalúos", description: "Consulta y administra los expedientes técnicos de la Correduría Pública No. 6." },
      recepcion: { title: "Recepción", description: "Registra y controla los avalúos recibidos, sus pagos y entregas." },
      crear: { title: "Tipo de avalúo", description: "Selecciona el tipo de avalúo y continúa con las pestañas de avance." },
      validacion: { title: "Validación", description: "Autoriza folios y verifica cuáles siguen pendientes de Recepción." },
    }[section] || { title: "Avalúos", description: "" };
    const inAvaluos = activeAppView === "avaluos";
    appShell.classList.toggle("is-reception-view", inAvaluos && section === "recepcion");
    $("#pageTitle").textContent = details.title;
    $("#pageDescription").textContent = details.description;
    const workspaceHeader = $("#pageTitle").closest(".workspace-header");
    workspaceHeader?.classList.toggle("reception-header", inAvaluos && section === "recepcion");
    workspaceHeader?.classList.toggle("technical-creation-header", inAvaluos && section === "crear");
    workspaceHeader?.classList.toggle("avaluos-header", inAvaluos && section === "inicio");
    const backButton = $("#backAvaluosButton");
    const registerButton = $("#newRecordButton");
    const createButton = $("#newTechnicalAppraisalButton");
        backButton?.classList.toggle("is-hidden", !inAvaluos || section === "inicio");
    registerButton?.classList.toggle("is-hidden", !inAvaluos || section !== "recepcion" || !canEditReception());
    createButton?.classList.toggle("is-hidden", !inAvaluos || section !== "crear" || !canEdit());
    if (backButton && inAvaluos && section === "recepcion") backButton.innerHTML = '<i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Regresar';
    if (registerButton && inAvaluos && section === "recepcion") registerButton.innerHTML = '<i class="fa-solid fa-plus" aria-hidden="true"></i> Nueva Recepción';
    if (section === "recepcion") createButton?.classList.add("is-hidden");
    const validationPanel = $("#avaluosAuthorizedFoliosPanel");
    if (section !== "validacion") {
      if (validationPanel) { delete validationPanel.dataset.open; validationPanel.classList.add("is-hidden"); validationPanel.hidden = true; validationPanel.style.removeProperty("display"); }
      const validationMessage = $("#authorizedFolioMessageAvaluos");
      if (validationMessage) { validationMessage.textContent = ""; validationMessage.className = "form-message"; }
    }
    if (section === "validacion") {
      if (validationPanel) { validationPanel.dataset.open = "true"; validationPanel.hidden = false; validationPanel.style.removeProperty("display"); }
      renderAuthorizedFolios();
      renderValidationRegistry();
    }
  });
  window.addEventListener("control-avaluos:technical-creation-state", (event) => {
    if (activeAppView !== "avaluos") return;
    $("#newTechnicalAppraisalButton").classList.toggle("is-hidden", Boolean(event.detail) || !canEdit());
  });
  window.addEventListener("control-avaluos:close-reception-editor", closeDialog);
  $("#closeDialogButton")?.addEventListener("click", closeDialog);
  $("#cancelDialogButton")?.addEventListener("click", closeDialog);
  $("#recordFormBackButton")?.addEventListener("click", closeDialog);
  $("#previewReceiptButton")?.addEventListener("click", () => openReceipt(formDraft()));
  paidInput?.addEventListener("change", setPaymentVisibility);
  numberInput?.addEventListener("input", () => { numberInput.value = normalizeNumber(numberInput.value); });
    searchInput?.addEventListener("input", () => { receptionPage = 1; if (searchInput.value.trim()) { operationalView = "todos"; $$('[data-reception-filter]').forEach((item) => item.classList.toggle("is-active", item.dataset.receptionFilter === "todos")); } render(); });
    $("#searchRecordsInput")?.addEventListener("input", () => { searchPage = 1; selectedSearchItemId = ""; renderSearchWorkspace(); });
    $("#searchRecordList")?.addEventListener("click", (event) => {
      const selectButton = event.target.closest("[data-search-select]");
      const pageButton = event.target.closest("[data-search-page]");
      if (selectButton) { selectedSearchItemId = selectButton.dataset.searchSelect || ""; renderSearchWorkspace(); }
      if (pageButton && !pageButton.disabled) { searchPage = Number(pageButton.dataset.searchPage) || 1; selectedSearchItemId = ""; renderSearchWorkspace(); }
    });
    $("#searchRecordPagination")?.addEventListener("click", (event) => {
      const pageButton = event.target.closest("[data-search-page]");
      if (!pageButton || pageButton.disabled) return;
      searchPage = Number(pageButton.dataset.searchPage) || 1;
      selectedSearchItemId = "";
      renderSearchWorkspace();
    });
    $("#searchRecordDetail")?.addEventListener("click", (event) => {
      const requestButton = event.target.closest("[data-search-view-request]");
      const viewRecordButton = event.target.closest("[data-search-view-record]");
      const editButton = event.target.closest("[data-search-edit-record]");
      if (requestButton && canViewRequests()) {
        const requestId = requestButton.dataset.searchViewRequest || "";
        const hasRequest = (window.__controlSolicitudes || []).some((request) => String(request.id) === String(requestId));
        if (hasRequest && window.SolicitudesControl?.openDetail) {
          switchAppView("solicitudes");
          window.setTimeout(() => window.SolicitudesControl?.openDetail?.(requestId), 0);
        }
      }
      if (viewRecordButton) { switchAppView("avaluos"); openDialog(viewRecordButton.dataset.searchViewRecord, true); }
      if (editButton && canEditReception()) { switchAppView("avaluos"); openDialog(editButton.dataset.searchEditRecord); }
    });
  $$("[data-view]").forEach((button) => button?.addEventListener("click", () => { operationalView = button.dataset.view; $$("[data-view]").forEach((item) => item.classList.toggle("is-active", item === button)); render(); }));
  $$("[data-app-view]").forEach((button) => button?.addEventListener("click", (event) => { event.preventDefault(); if (button.dataset.appView === "mensajeria") { window.dispatchEvent(new CustomEvent("control-avaluos:open-messaging-popup")); return; } switchAppView(button.dataset.appView); }));
  $("#generateInlineReportButton")?.addEventListener("click", prepareInlineReport);
  $$('[data-users-section]').forEach((button) => button?.addEventListener("click", () => setUsersSection(button.dataset.usersSection)));
  $$('[data-users-back]').forEach((button) => button?.addEventListener("click", () => setUsersSection("menu")));
  $("#printInlineReportButton")?.addEventListener("click", printInlineReport);
  $("#exportCsvSettingsButton")?.addEventListener("click", exportRecords);
  $("#exportBackupButton")?.addEventListener("click", exportBackup);
  $("#importDataButton")?.addEventListener("click", importBackup);
  $("#exportButton")?.addEventListener("click", () => switchAppView("configuracion"));
  $("#reportButton")?.addEventListener("click", () => switchAppView("resumen"));
    $("#statusViewSelect")?.addEventListener("change", (event) => { operationalView = event.target.value; receptionPage = 1; render(); });
    $$('[data-reception-filter]').forEach((button) => button?.addEventListener("click", () => {
      const filter = $("#statusViewSelect");
      if (!filter) return;
      filter.value = button.dataset.receptionFilter || "todos";
      filter.dispatchEvent(new Event("change", { bubbles: true }));
    }));
  $("#notaryForm")?.addEventListener("submit", async (event) => { event.preventDefault(); if (!isAdmin()) return; const id = $("#notaryEditId").value.trim(); const payload = { municipio: $("#notaryMunicipalityInput").value.trim(), numero: $("#notaryNumberInput").value, nombre: $("#notaryNameInput").value.trim(), direccion: $("#notaryAddressInput").value.trim(), telefono: $("#notaryPhoneInput").value.trim() }; const message = $("#notaryMessage"); try { const saved = await apiRequest(id ? `/notarias/${encodeURIComponent(id)}` : "/notarias", { method: id ? "PUT" : "POST", body: JSON.stringify(payload) }); notarias = Array.isArray(saved) ? saved : (id ? notarias.map((item) => item.id === id ? saved : item) : [...notarias, saved]); $("#notaryForm").reset(); $("#notaryEditId").value = ""; message.textContent = "Notaría guardada correctamente."; message.className = "form-message is-success"; renderNotarySettings(); window.dispatchEvent(new CustomEvent("control-avaluos:notarias-updated", { detail: notarias })); } catch (error) { message.textContent = error.message; message.className = "form-message is-error"; } });
  $("#toggleNotariesRecordsButton")?.addEventListener("click", () => { const target = $("#notariesSettingsList"); const button = $("#toggleNotariesRecordsButton"); if (!target || !button) return; const willShow = target.hidden; target.hidden = !willShow; button.setAttribute("aria-expanded", String(willShow)); button.textContent = willShow ? "Ocultar registros" : "Ver registros"; if (willShow) renderNotarySettings(); });
  $("#cancelNotaryEditButton")?.addEventListener("click", () => { $("#notaryForm").reset(); $("#notaryEditId").value = ""; });
  $("#notaryForm")?.addEventListener("invalid", (event) => { event.target.closest("details")?.setAttribute("open", ""); }, true);
  $("#notariesSettingsList")?.addEventListener("click", (event) => { if (event.target.closest("[data-edit-notary]")) $("#notaryDetailSection")?.setAttribute("open", ""); });
  async function saveAuthorizedFolioFrom(inputSelector, messageSelector) { if (!canAuthorizeFolios()) return; const value = normalizeNumber($(inputSelector)?.value || ""); const message = $(messageSelector); if (!/^\d{4}$/.test(value)) { if (message) message.textContent = "Escribe un número de avalúo de cuatro dígitos."; return; }     try { const response = await apiRequest("/authorized-folios", { method: "POST", body: JSON.stringify({ numeroAvaluo: value }) }); authorizedAppraisalNumbers = Array.isArray(response.values) ? response.values : [...new Set([...authorizedAppraisalNumbers, value])].sort(); $(inputSelector).value = ""; if (message) { message.textContent = `El avalúo ${value} quedó autorizado para Recepción.`; message.className = "form-message is-success"; } renderAuthorizedFolios(); await renderPendingReceptionSummary(); await renderValidationRegistry(); } catch (error) { if (message) { message.textContent = error.message; message.className = "form-message is-error"; } } }
  $("#authorizedFolioForm")?.addEventListener("submit", async (event) => { event.preventDefault(); await saveAuthorizedFolioFrom("#authorizedFolioInput", "#authorizedFolioMessage"); });
  $("#authorizedFolioFormAvaluos")?.addEventListener("submit", async (event) => { event.preventDefault(); await saveAuthorizedFolioFrom("#authorizedFolioInputAvaluos", "#authorizedFolioMessageAvaluos"); });
  $("#searchAuthorizedFolioButton")?.addEventListener("click", () => { const value = normalizeNumber($("#authorizedFolioSearchInputAvaluos")?.value || ""); const message = $("#authorizedFolioMessageAvaluos"); if (!/^\d{4}$/.test(value)) { if (message) message.textContent = "Escribe un número de avalúo de cuatro dígitos para buscar."; return; } const authorized = authorizedAppraisalNumbers.some((item) => normalizeNumber(item) === value); const technical = technicalAppraisals.some((item) => normalizeNumber(item.numeroAvaluo || item.numero) === value); const received = records.some((item) => normalizeNumber(item.numeroAvaluo) === value); if (message) { message.textContent = authorized || technical || received ? `El avalúo ${value} fue localizado${received ? " y ya está en Recepción" : technical ? " en expedientes técnicos" : " como folio autorizado"}.` : `No se encontró el avalúo ${value}.`; message.className = `form-message ${authorized || technical || received ? "is-success" : "is-error"}`; } });
  $("#refreshPendingSummaryButton")?.addEventListener("click", renderPendingReceptionSummary);
  $("#validationRegistryFilter")?.addEventListener("change", () => { validationRegistryPage = 1; paintValidationRegistry(); });
  $$('[data-validation-filter]').forEach((button) => button?.addEventListener("click", () => {
    const filter = $("#validationRegistryFilter");
    if (!filter) return;
    filter.value = button.dataset.validationFilter || "todos";
    filter.dispatchEvent(new Event("change", { bubbles: true }));
  }));
  $("#validationRegistrySearch")?.addEventListener("input", () => { validationRegistryPage = 1; paintValidationRegistry(); });

  // Cotizaciones se abre dentro del flujo normal de Avalúos, no como popup.
  const cotizacionesPanel = $("#cotizacionesEmbeddedPanel");
  const cotizacionesFrame = $("#cotizacionesFrame");
  const closeCotizaciones = $("#closeCotizacionesButton");
  $$('[data-cotizaciones-open]').forEach((button) => button?.addEventListener("click", () => {
    if (!cotizacionesPanel || !cotizacionesFrame) return;
    cotizacionesPanel.hidden = false;
    const quotationUrl = new URL("cotizacion.html", document.querySelector('script[src*="app.js"]')?.src || location.href);
    if (activeSessionUser) quotationUrl.searchParams.set("usuario", activeSessionUser);
    cotizacionesFrame.src = quotationUrl.href;
    document.querySelector(".avaluos-choice-grid")?.classList.add("is-hidden");
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    document.querySelector("#appShell main")?.scrollTo?.({ top: 0, left: 0, behavior: "auto" });
    document.querySelector("#animaniaEmbeddedPanel")?.setAttribute("hidden", "");
    document.querySelector("#avaluosAuthorizedFoliosPanel")?.classList.add("is-hidden");
    cotizacionesPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  closeCotizaciones?.addEventListener("click", () => {
    if (cotizacionesFrame) cotizacionesFrame.src = "about:blank";
    if (cotizacionesPanel) cotizacionesPanel.hidden = true;
    document.querySelector(".avaluos-choice-grid")?.classList.remove("is-hidden");
  });
  // Animania Studios se abre dentro del flujo normal de Avalúos, no como popup.
  const animaniaPanel = $("#animaniaEmbeddedPanel");
  const animaniaFrame = $("#animaniaFrame");
  const closeAnimania = $("#closeAnimaniaButton");
  $$('[data-animania-open]').forEach((button) => button?.addEventListener("click", () => {
    if (!animaniaPanel || !animaniaFrame) return;
    animaniaPanel.hidden = false;
    // En GitHub Pages las rutas relativas apuntan a GitHub y producen 404.
    // Animania debe pasar por el mismo backend público que usa el resto de la app.
    animaniaFrame.src = `${API_BASE_URL}/animania`;
    document.querySelector(".avaluos-choice-grid")?.classList.add("is-hidden");
    document.querySelector("#avaluosAuthorizedFoliosPanel")?.classList.add("is-hidden");
    animaniaPanel.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
  closeAnimania?.addEventListener("click", () => {
    if (animaniaFrame) animaniaFrame.src = "about:blank";
    if (animaniaPanel) animaniaPanel.hidden = true;
    document.querySelector(".avaluos-choice-grid")?.classList.remove("is-hidden");
  });
  window.addEventListener("control-avaluos:subsection-change", () => {
    if (cotizacionesPanel && !cotizacionesPanel.hidden) { cotizacionesPanel.hidden = true; if (cotizacionesFrame) cotizacionesFrame.src = "about:blank"; }
    if (animaniaPanel && !animaniaPanel.hidden) { animaniaPanel.hidden = true; if (animaniaFrame) animaniaFrame.src = "about:blank"; }
    document.querySelector(".avaluos-choice-grid")?.classList.remove("is-hidden");
  });
  bindHomeIntelligence();
  bindGames();
  startVersionMonitor();
  syncUserOptions();
  bindMoneyInputs();
  renderNotarySettings();
  renderAuthorizedFolios();
  renderValidationRegistry();
  // Restaurar la sesión antes de pedir /state permite que la primera petición ya lleve
  // el usuario correcto; loadRemoteState vuelve a aplicar rol, perfil y métricas al terminar.
  syncCredentialSetupVisibility();
  const storedSession = sessionStorage.getItem(SESSION_KEY);
  if (storedSession) { loginUser.value = storedSession; showAuthenticatedApp(storedSession); } else { showLogin(); }
  loadRemoteState();

  window.ControlAvaluosDesktop = {
    canEdit,
    switchAppView,
    getActiveUser: () => activeSessionUser,
    getTechnicalObjectives: loadTechnicalObjectives,
    saveTechnicalObjectives,
    saveTechnicalAppraisal,
    deleteTechnicalAppraisal,
    getNextTechnicalFolio,
    getTechnicalAppraisals: () => [...technicalAppraisals],
    apiRequest,
    getApiBaseUrl: () => API_BASE_URL,
    allUsers,
    canViewRequests,
    renderAuthorizedFolios,
    renderPendingReceptionSummary,
    renderValidationRegistry,
    refreshRecords: render,
  };
})();

/* Herramientas flotantes: cierre externo de alertas y calculadora movible. */
(() => {
  const $ = (selector) => document.querySelector(selector);
  const panel = $("#calculatorPanel");
  const toggle = $("#calculatorToggleButton");
  const close = $("#calculatorCloseButton");
  const display = $("#calculatorDisplay");
  if (!panel || !toggle || !display) return;
  let expression = "";
  let dragging = false;
  let offsetX = 0;
  let offsetY = 0;
  const show = (visible) => { panel.hidden = !visible; panel.style.display = visible ? "" : "none"; toggle.setAttribute("aria-expanded", String(visible)); };
  toggle?.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); show(panel.hidden); });
  close?.addEventListener("click", (event) => { event.preventDefault(); event.stopPropagation(); show(false); panel.hidden = true; panel.style.display = "none"; });
  const calculate = () => {
    const candidate = expression.trim();
    if (!candidate || !/^[0-9+*/().% -]+$/.test(candidate)) return false;
    try {
      const result = Function(`"use strict"; return (${candidate})`)();
      if (!Number.isFinite(result)) return false;
      expression = String(result);
      display.value = expression;
      return true;
    } catch {
      display.value = "Error";
      expression = "";
      return false;
    }
  };
  panel.querySelectorAll("[data-calc-key]").forEach((button) => button?.addEventListener("click", () => {
    const key = button.dataset.calcKey;
    if (key === "C") { expression = ""; display.value = "0"; return; }
    if (key === "backspace") { expression = expression.slice(0, -1); display.value = expression || "0"; return; }
    if (key === "=") { calculate(); return; }
    expression += key;
    display.value = expression;
  }));
  const dragHandle = panel.querySelector("[data-calculator-drag]");
  dragHandle?.addEventListener("pointerdown", (event) => { dragging = true; const rect = panel.getBoundingClientRect(); offsetX = event.clientX - rect.left; offsetY = event.clientY - rect.top; dragHandle.setPointerCapture?.(event.pointerId); panel.classList.add("is-dragging"); });
  dragHandle?.addEventListener("pointermove", (event) => { if (!dragging) return; panel.style.setProperty("left", `${Math.max(8, event.clientX - offsetX)}px`, "important"); panel.style.setProperty("top", `${Math.max(68, event.clientY - offsetY)}px`, "important"); panel.style.setProperty("right", "auto", "important"); });
  dragHandle?.addEventListener("pointerup", () => { dragging = false; panel.classList.remove("is-dragging"); });
  document.addEventListener("keydown", (event) => {
    if (panel.hidden) return;
    if (event.key === "Enter") {
      event.preventDefault();
      event.stopPropagation();
      calculate();
      return;
    }
    if (event.key === "Backspace") {
      if (panel.contains(document.activeElement)) {
        event.preventDefault();
        expression = expression.slice(0, -1);
        display.value = expression || "0";
      }
      return;
    }
    if (/^[0-9+*/().%-]$/.test(event.key) && panel.contains(document.activeElement)) {
      event.preventDefault();
      expression += event.key;
      display.value = expression;
    }
  }, true);
})();
