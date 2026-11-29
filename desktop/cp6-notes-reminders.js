(() => {
  const TOKEN_KEY = "cp6.notes.reminders.session.v1";
  const $ = (selector, root = document) => root.querySelector(selector);
  const escapeHtml = (value) => String(value ?? "").replace(/[&<>\'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#039;", '"': "&quot;" }[character]));
  const section = () => $("#notasView");
  const activeUser = () => String(window.ControlAvaluosDesktop?.getActiveUser?.() || $("#activeUser")?.textContent || "").trim();
  const apiBase = () => String(window.ControlAvaluosDesktop?.getApiBaseUrl?.() || `${window.location.origin}/api`).replace(/\/$/, "");
  let session = null;
  let users = [];
  let notes = [];
  let reminders = [];
  let editingNoteId = "";
  let editingReminderId = "";
  let loading = false;

  function setFeedback(id, message = "", tone = "") {
    const node = document.getElementById(id);
    if (!node) return;
    node.textContent = message;
    node.dataset.tone = tone;
    node.hidden = !message;
  }
  function getSavedSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || "null");
      return saved && typeof saved === "object" ? saved : null;
    } catch { return null; }
  }
  function saveSession(value) {
    session = value;
    if (value) sessionStorage.setItem(TOKEN_KEY, JSON.stringify(value));
    else sessionStorage.removeItem(TOKEN_KEY);
  }
  function clearModuleData() {
    notes = [];
    reminders = [];
    users = [];
    resetNoteForm();
    resetReminderForm();
    if ($("#cp6NotesSearch")) $("#cp6NotesSearch").value = "";
    renderUsers();
    renderNotes();
    renderReminders();
  }
  function closeModuleSession(message = "La sesión de CP6 venció. Cierra sesión y vuelve a entrar para renovar el acceso a este apartado.") {
    saveSession(null);
    clearModuleData();
    setBusy(false);
    setGateVisible(true);
    setFeedback("cp6NotesAccessFeedback", message, "warning");
  }
  function checkSessionExpiry() {
    if (session && !canUseCurrentSession()) closeModuleSession();
  }
  function setGateVisible(visible) {
    const gate = $("#cp6NotesGate");
    const workspace = $("#cp6NotesWorkspace");
    if (gate) gate.hidden = !visible;
    if (workspace) workspace.hidden = visible;
    const userField = $("#cp6NotesLoginUser");
    if (userField) userField.value = activeUser();
  }
  function setBusy(value) {
    loading = Boolean(value);
    section()?.classList.toggle("is-loading", loading);
    ["#cp6SharedNoteForm", "#cp6ReminderForm"].forEach((selector) => {
      const form = $(selector);
      if (form) form.querySelectorAll("button, input, textarea, select").forEach((field) => { field.disabled = loading; });
    });
  }
  async function request(path, options = {}) {
    const requestToken = session?.token || "";
    const headers = { Accept: "application/json", ...(options.body ? { "Content-Type": "application/json" } : {}), ...(requestToken ? { "X-CP6-Notes-Session": requestToken } : {}), ...(options.headers || {}) };
    let response;
    try {
      response = await fetch(`${apiBase()}${path}`, { ...options, headers, cache: "no-store" });
    } catch {
      throw new Error("No se pudo conectar con el servidor CP6. Revisa la conexión antes de guardar.");
    }
    if (response.status === 401 && session?.token === requestToken) {
      closeModuleSession();
    }
    if (!response.ok) {
      let message = "No fue posible completar la operación.";
      try { message = (await response.json()).error || message; } catch {}
      throw new Error(message);
    }
    if (response.status === 204) return null;
    return response.json();
  }
  function canUseCurrentSession() {
    return Boolean(session?.token && session?.name === activeUser() && Number(session.expiresAtMs) > Date.now());
  }
  async function connectSession() {
    const current = activeUser();
    if (!current) {
      setGateVisible(true);
      setFeedback("cp6NotesAccessFeedback", "Inicia sesión en CP6 antes de entrar a Notas y recordatorios.", "error");
      return false;
    }
    const saved = getSavedSession();
    if (saved?.name === current && Number(saved.expiresAtMs) > Date.now() && saved.token) {
      session = saved;
      setGateVisible(false);
      return true;
    }
    if (saved || session) closeModuleSession("La sesión segura de Notas y recordatorios venció o no coincide con la cuenta actual. Cierra sesión y vuelve a entrar a CP6 para renovarla.");
    setGateVisible(true);
    if (!saved && !session) setFeedback("cp6NotesAccessFeedback", "Este apartado usa la sesión de CP6. Si acabas de entrar y no se puede validar, revisa la conexión con el servidor y vuelve a iniciar sesión.", "warning");
    return false;
  }
  function localDateParts(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return { day: "", time: "" };
    const pad = (number) => String(number).padStart(2, "0");
    return {
      day: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
      time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    };
  }
  function displayDateTime(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "Fecha no disponible";
    return new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(date);
  }
  function displayAudience(reminder) {
    if (reminder.audience === "self") return "Para mí";
    if (reminder.audience === "all") return "Todos los usuarios administrativos";
    const names = (reminder.recipients || []).map((person) => person.name).filter(Boolean);
    return names.length ? `Usuarios específicos: ${names.join(", ")}` : "Usuarios específicos";
  }
  function displayWhatsAppDelivery(reminder) {
    const delivery = reminder.whatsappDelivery;
    if (!delivery || delivery.status === "not-scheduled") return "";
    const labels = { pending: "En espera de la hora", sent: "Enviado", partial: "Envío parcial", failed: "No se pudo enviar" };
    const counts = `${Number(delivery.sent || 0)}/${Number(delivery.total || 0)}`;
    const failures = (delivery.failures || []).map((failure) => `${failure.name}: ${failure.reason}`).join("; ");
    const help = failures ? ` title="${escapeHtml(failures)}"` : "";
    const detail = delivery.status === "sent" ? ` (${counts})` : delivery.failed ? ` · ${delivery.failed} fallido(s)` : "";
    const failureDetail = failures ? `<small class="cp6-reminder-whatsapp-failure">${escapeHtml(failures)}</small>` : "";
    return `<div class="cp6-reminder-whatsapp-wrap"><p class="cp6-reminder-whatsapp cp6-reminder-whatsapp-${escapeHtml(delivery.status)}"${help}><i class="fa-brands fa-whatsapp" aria-hidden="true"></i> WhatsApp: ${escapeHtml(labels[delivery.status] || "Programado")}${detail}</p>${failureDetail}</div>`;
  }
  function renderNotes() {
    const list = $("#cp6SharedNotesList");
    const query = String($("#cp6NotesSearch")?.value || "").trim().toLocaleLowerCase("es-MX");
    const visible = notes.filter((note) => !query || `${note.title} ${note.content}`.toLocaleLowerCase("es-MX").includes(query));
    if (!list) return;
    if (!visible.length) {
      list.innerHTML = `<div class="cp6-notes-empty"><span aria-hidden="true"><i class="fa-regular fa-note-sticky"></i></span><strong>${query ? "No hay coincidencias" : "Aún no hay notas"}</strong><p>${query ? "Prueba con otras palabras." : "Agrega una nota general para que el equipo pueda consultarla."}</p></div>`;
      return;
    }
    list.innerHTML = visible.map((note) => `<article class="cp6-note-card"><div class="cp6-note-copy"><h3>${escapeHtml(note.title)}</h3><p>${escapeHtml(note.content).replace(/\n/g, "<br>")}</p></div>${note.canEdit ? `<div class="cp6-note-actions"><button type="button" data-edit-note="${escapeHtml(note.id)}" aria-label="Modificar nota ${escapeHtml(note.title)}" title="Modificar"><i class="fa-regular fa-pen-to-square" aria-hidden="true"></i><span>Modificar</span></button><button type="button" class="is-danger" data-delete-note="${escapeHtml(note.id)}" aria-label="Eliminar nota ${escapeHtml(note.title)}" title="Eliminar"><i class="fa-regular fa-trash-can" aria-hidden="true"></i><span>Eliminar</span></button></div>` : ""}</article>`).join("");
  }
  function renderReminderCard(reminder, overdue) {
    return `<article class="cp6-reminder-card${overdue ? " is-overdue" : ""}"><div class="cp6-reminder-icon" aria-hidden="true"><i class="fa-regular ${overdue ? "fa-clock" : "fa-calendar-check"}"></i></div><div class="cp6-reminder-main"><h4>${escapeHtml(reminder.title)}</h4><p class="cp6-reminder-subject"><strong>Asunto:</strong> ${escapeHtml(reminder.subject)}</p><p class="cp6-reminder-date"><i class="fa-regular fa-calendar" aria-hidden="true"></i>${escapeHtml(displayDateTime(reminder.reminderAt))}</p><span class="cp6-reminder-audience">${escapeHtml(displayAudience(reminder))}</span>${displayWhatsAppDelivery(reminder)}</div>${reminder.canEdit ? `<div class="cp6-reminder-actions"><button type="button" data-edit-reminder="${escapeHtml(reminder.id)}" aria-label="Modificar recordatorio ${escapeHtml(reminder.title)}"><i class="fa-regular fa-pen-to-square" aria-hidden="true"></i><span>Modificar</span></button><button type="button" class="is-danger" data-delete-reminder="${escapeHtml(reminder.id)}" aria-label="Eliminar recordatorio ${escapeHtml(reminder.title)}"><i class="fa-regular fa-trash-can" aria-hidden="true"></i><span>Eliminar</span></button></div>` : ""}</article>`;
  }
  function renderReminders() {
    const upcomingList = $("#cp6UpcomingReminders");
    const overdueList = $("#cp6OverdueReminders");
    if (!upcomingList || !overdueList) return;
    const now = Date.now();
    const upcoming = reminders.filter((item) => new Date(item.reminderAt).getTime() >= now).sort((a, b) => new Date(a.reminderAt) - new Date(b.reminderAt));
    const overdue = reminders.filter((item) => new Date(item.reminderAt).getTime() < now).sort((a, b) => new Date(b.reminderAt) - new Date(a.reminderAt));
    const renderEmpty = (text) => `<div class="cp6-reminders-empty"><i class="fa-regular fa-calendar" aria-hidden="true"></i><span>${text}</span></div>`;
    upcomingList.innerHTML = upcoming.length ? upcoming.map((item) => renderReminderCard(item, false)).join("") : renderEmpty("No hay recordatorios próximos.");
    overdueList.innerHTML = overdue.length ? overdue.map((item) => renderReminderCard(item, true)).join("") : renderEmpty("No hay recordatorios vencidos.");
    const upcomingCount = $("#cp6UpcomingCount");
    const overdueCount = $("#cp6OverdueCount");
    if (upcomingCount) upcomingCount.textContent = String(upcoming.length);
    if (overdueCount) overdueCount.textContent = String(overdue.length);
  }
  function renderUsers() {
    const select = $("#cp6ReminderRecipients");
    if (!select) return;
    const current = new Set([...select.selectedOptions].map((option) => option.value));
    const roleLabels = { admin: "Administrador", editor: "Editor", viewer: "Consulta", valuador: "Valuador", auditor: "Auditor" };
    select.innerHTML = users.map((user) => `<option value="${escapeHtml(user.id)}">${escapeHtml(user.name)} · ${escapeHtml(roleLabels[user.role] || user.roleLabel || "CP6")}</option>`).join("");
    [...select.options].forEach((option) => { option.selected = current.has(option.value); });
  }
  async function loadData({ quiet = false } = {}) {
    if (!canUseCurrentSession()) {
      if (session) closeModuleSession();
      else setGateVisible(true);
      return;
    }
    const requestSessionToken = session.token;
    if (!quiet) setBusy(true);
    try {
      const [loadedNotes, loadedReminders, loadedUsers] = await Promise.all([
        request("/cp6-notes/notes"),
        request("/cp6-notes/reminders"),
        request("/cp6-notes/users"),
      ]);
      if (!canUseCurrentSession() || session?.token !== requestSessionToken) return;
      notes = Array.isArray(loadedNotes) ? loadedNotes : [];
      reminders = Array.isArray(loadedReminders) ? loadedReminders : [];
      users = Array.isArray(loadedUsers) ? loadedUsers : [];
      renderUsers();
      renderNotes();
      renderReminders();
      setFeedback("cp6NotesAccessFeedback");
    } catch (error) {
      if (session) setFeedback("cp6NotesAccessFeedback", error.message, "error");
      if (!quiet) {
        setFeedback("cp6NotesFeedback", error.message, "error");
        setFeedback("cp6ReminderFeedback", error.message, "error");
      }
    } finally {
      if (!quiet) setBusy(false);
    }
  }
  function resetNoteForm() {
    const form = $("#cp6SharedNoteForm");
    form?.reset();
    editingNoteId = "";
    const submit = $("#cp6SaveNoteButton");
    if (submit) submit.textContent = "Guardar nota";
    const cancel = $("#cp6CancelNoteEdit");
    if (cancel) cancel.hidden = true;
    setFeedback("cp6NotesFeedback");
  }
  function resetReminderForm() {
    const form = $("#cp6ReminderForm");
    form?.reset();
    editingReminderId = "";
    const submit = $("#cp6SaveReminderButton");
    if (submit) submit.textContent = "Guardar recordatorio";
    const cancel = $("#cp6CancelReminderEdit");
    if (cancel) cancel.hidden = true;
    const select = $("#cp6ReminderRecipients");
    if (select) [...select.options].forEach((option) => { option.selected = false; });
    syncAudienceControls();
    setFeedback("cp6ReminderFeedback");
  }
  function syncAudienceControls() {
    const audience = $("#cp6ReminderAudience")?.value;
    const wrapper = $("#cp6ReminderRecipientsWrap");
    const select = $("#cp6ReminderRecipients");
    const selected = audience === "selected";
    if (wrapper) wrapper.hidden = !selected;
    if (select) select.required = selected;
  }
  async function onNoteSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const title = String($("#cp6NoteTitle")?.value || "").trim();
    const content = String($("#cp6NoteContent")?.value || "").trim();
    if (!title || !content) {
      setFeedback("cp6NotesFeedback", "Completa el título y el contenido de la nota.", "error");
      return;
    }
    const wasEditing = Boolean(editingNoteId);
    setBusy(true);
    setFeedback("cp6NotesFeedback");
    try {
      const endpoint = editingNoteId ? `/cp6-notes/notes/${encodeURIComponent(editingNoteId)}` : "/cp6-notes/notes";
      await request(endpoint, { method: editingNoteId ? "PUT" : "POST", body: JSON.stringify({ title, content }) });
      resetNoteForm();
      await loadData({ quiet: true });
      setFeedback("cp6NotesFeedback", wasEditing ? "Nota actualizada para el equipo." : "Nota guardada para el equipo.", "success");
    } catch (error) { setFeedback("cp6NotesFeedback", error.message, "error"); }
    finally { setBusy(false); }
  }
  async function onReminderSubmit(event) {
    event.preventDefault();
    if (loading) return;
    const title = String($("#cp6ReminderTitle")?.value || "").trim();
    const subject = String($("#cp6ReminderSubject")?.value || "").trim();
    const day = String($("#cp6ReminderDate")?.value || "");
    const time = String($("#cp6ReminderTime")?.value || "");
    const localValue = day && time ? `${day}T${time}:00` : "";
    const audience = String($("#cp6ReminderAudience")?.value || "");
    const date = localValue ? new Date(localValue) : null;
    const recipientIds = audience === "selected" ? [...($("#cp6ReminderRecipients")?.selectedOptions || [])].map((option) => option.value) : [];
    if (!title || !subject || !date || !Number.isFinite(date.getTime()) || !audience || (audience === "selected" && !recipientIds.length)) {
      setFeedback("cp6ReminderFeedback", "Completa el título, asunto, día, hora y destinatarios del recordatorio.", "error");
      return;
    }
    setBusy(true);
    setFeedback("cp6ReminderFeedback");
    try {
      const endpoint = editingReminderId ? `/cp6-notes/reminders/${encodeURIComponent(editingReminderId)}` : "/cp6-notes/reminders";
      await request(endpoint, { method: editingReminderId ? "PUT" : "POST", body: JSON.stringify({ title, subject, reminderAt: date.toISOString(), audience, recipientIds }) });
      resetReminderForm();
      await loadData({ quiet: true });
      setFeedback("cp6ReminderFeedback", "Recordatorio guardado.", "success");
    } catch (error) { setFeedback("cp6ReminderFeedback", error.message, "error"); }
    finally { setBusy(false); }
  }
  function editNote(id) {
    const note = notes.find((item) => item.id === id && item.canEdit);
    if (!note) return;
    editingNoteId = id;
    $("#cp6NoteTitle").value = note.title;
    $("#cp6NoteContent").value = note.content;
    $("#cp6SaveNoteButton").textContent = "Guardar cambios";
    $("#cp6CancelNoteEdit").hidden = false;
    setFeedback("cp6NotesFeedback", "Modifica el título o el contenido de la nota.", "info");
    $("#cp6NoteTitle").focus();
  }
  function editReminder(id) {
    const reminder = reminders.find((item) => item.id === id && item.canEdit);
    if (!reminder) return;
    editingReminderId = id;
    $("#cp6ReminderTitle").value = reminder.title;
    $("#cp6ReminderSubject").value = reminder.subject;
    const dateParts = localDateParts(reminder.reminderAt);
    $("#cp6ReminderDate").value = dateParts.day;
    $("#cp6ReminderTime").value = dateParts.time;
    $("#cp6ReminderAudience").value = reminder.audience;
    syncAudienceControls();
    const recipientIds = new Set((reminder.recipients || []).map((item) => item.id));
    [...($("#cp6ReminderRecipients")?.options || [])].forEach((option) => { option.selected = recipientIds.has(option.value); });
    $("#cp6SaveReminderButton").textContent = "Guardar cambios";
    $("#cp6CancelReminderEdit").hidden = false;
    setFeedback("cp6ReminderFeedback", "Modifica los datos del recordatorio, incluso si ya venció.", "info");
    $("#cp6ReminderTitle").focus();
  }
  async function deleteNote(id) {
    const note = notes.find((item) => item.id === id && item.canEdit);
    if (!note || !window.confirm(`¿Eliminar la nota “${note.title}”?`)) return;
    setBusy(true);
    try {
      await request(`/cp6-notes/notes/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (editingNoteId === id) resetNoteForm();
      await loadData({ quiet: true });
      setFeedback("cp6NotesFeedback", "Nota eliminada.", "success");
    } catch (error) { setFeedback("cp6NotesFeedback", error.message, "error"); }
    finally { setBusy(false); }
  }
  async function deleteReminder(id) {
    const reminder = reminders.find((item) => item.id === id && item.canEdit);
    if (!reminder || !window.confirm(`¿Eliminar el recordatorio “${reminder.title}”?`)) return;
    setBusy(true);
    try {
      await request(`/cp6-notes/reminders/${encodeURIComponent(id)}`, { method: "DELETE" });
      if (editingReminderId === id) resetReminderForm();
      await loadData({ quiet: true });
      setFeedback("cp6ReminderFeedback", "Recordatorio eliminado.", "success");
    } catch (error) { setFeedback("cp6ReminderFeedback", error.message, "error"); }
    finally { setBusy(false); }
  }
  function bindEvents() {
    $("#cp6SharedNoteForm")?.addEventListener("submit", onNoteSubmit);
    $("#cp6ReminderForm")?.addEventListener("submit", onReminderSubmit);
    $("#cp6NotesSearch")?.addEventListener("input", renderNotes);
    $("#cp6ReminderAudience")?.addEventListener("change", syncAudienceControls);
    $("#cp6CancelNoteEdit")?.addEventListener("click", resetNoteForm);
    $("#cp6CancelReminderEdit")?.addEventListener("click", resetReminderForm);
    $("#cp6NotesRenewSession")?.addEventListener("click", () => $("#logoutHeaderButton")?.click());
    $("#cp6SharedNotesList")?.addEventListener("click", (event) => {
      const edit = event.target.closest("[data-edit-note]");
      const remove = event.target.closest("[data-delete-note]");
      if (edit) editNote(edit.dataset.editNote);
      if (remove) void deleteNote(remove.dataset.deleteNote);
    });
    [$("#cp6UpcomingReminders"), $("#cp6OverdueReminders")].filter(Boolean).forEach((list) => list.addEventListener("click", (event) => {
      const edit = event.target.closest("[data-edit-reminder]");
      const remove = event.target.closest("[data-delete-reminder]");
      if (edit) editReminder(edit.dataset.editReminder);
      if (remove) void deleteReminder(remove.dataset.deleteReminder);
    }));
  }
  async function openNotesView() {
    if (!section() || section().hidden) return;
    if (!(await connectSession())) return;
    setGateVisible(false);
    setFeedback("cp6NotesAccessFeedback");
    await loadData();
  }
  function init() {
    if (!section()) return;
    bindEvents();
    syncAudienceControls();
    const saved = getSavedSession();
    if (saved?.name === activeUser() && Number(saved.expiresAtMs) > Date.now()) session = saved;
    window.addEventListener("control-avaluos:view", (event) => {
      if (event.detail === "notas") void openNotesView();
      else if (session && event.detail) setBusy(false);
    });
    window.addEventListener("control-avaluos:authenticated", () => {
      const saved = getSavedSession();
      if (saved?.name === activeUser() && Number(saved.expiresAtMs) > Date.now() && saved.token) {
        if (session && session.name !== saved.name) clearModuleData();
        session = saved;
        setFeedback("cp6NotesAccessFeedback");
      } else if (session && session.name !== activeUser()) closeModuleSession();
    });
    window.setInterval(checkSessionExpiry, 1000);
    window.addEventListener("focus", checkSessionExpiry);
    document.addEventListener("visibilitychange", checkSessionExpiry);
    window.setInterval(() => {
      if (!section()?.hidden && canUseCurrentSession() && !loading) void loadData({ quiet: true });
    }, 45000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
