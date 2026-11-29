(() => {
  const localHost = /^(localhost|127\.0\.0\.1|192\.168\..*|10\..*|172\.(1[6-9]|2\d|3[0-1])\..*)$/i.test(window.location.hostname) || window.location.hostname === "";
  const API = localHost ? `${window.location.origin}/api` : "https://api.cp6coahuila.com/api";
  const INTERNAL_SESSION = "control-avaluos.desktop.session.v1";
  const esc = (value) => String(value ?? "").replace(/[&<>\"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const firstName = (name) => String(name || "Usuario").trim().split(/\s+/)[0] || "Usuario";
  const displayName = (name) => /juan manuel barrera martinez/i.test(String(name || "")) && !/^Lic\.\s/i.test(String(name || "")) ? `Lic. ${String(name).trim()}` : String(name || "Usuario").trim();
  const initials = (name) => String(name || "CP6").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const time = (value) => value ? new Date(value).toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" }) : "";
  let currentUser = null;
  let contacts = [], messages = [], activeConversation = "general", activeContact = null, timer = null, loadedIds = new Set(), lastSeenByConversation = new Map(), unreadByConversation = new Map();
  const unreadStorageKey = "control-avaluos.messaging.unread.v1";
  let audioContext = null;
  function unlockIncomingSound() {
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      audioContext ||= new AudioCtor();
      if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
    } catch {}
  }
  function playIncomingSound() {
    try {
      if (!audioContext || audioContext.state !== "running") return;
      const start = audioContext.currentTime;
      [[740, 0], [990, 0.14]].forEach(([frequency, offset]) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(frequency, start + offset);
        gain.gain.setValueAtTime(0.0001, start + offset);
        gain.gain.exponentialRampToValueAtTime(0.075, start + offset + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + 0.15);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(start + offset);
        oscillator.stop(start + offset + 0.17);
      });
    } catch {}
  }
  function openMessagingPopup() {
    const layer = document.querySelector("#messagingPopupLayer");
    if (layer) { layer.hidden = false; document.body.classList.add("messaging-popup-open"); }
    window.setTimeout(() => document.querySelector("#messagingInput")?.focus(), 40);
  }
  function closeMessagingPopup() {
    const layer = document.querySelector("#messagingPopupLayer");
    if (layer) layer.hidden = true;
    document.body.classList.remove("messaging-popup-open");
  }

  function getIdentity() {
    const internal = sessionStorage.getItem(INTERNAL_SESSION);
    if (!internal) return null;
    try {
      const featureSession = JSON.parse(sessionStorage.getItem("cp6.notes.reminders.session.v1") || "null");
      if (!featureSession?.token || featureSession.name !== internal || Number(featureSession.expiresAtMs) <= Date.now()) return null;
      return { headers: { "x-user-name": encodeURIComponent(internal), "x-cp6-notes-session": featureSession.token }, name: internal, fullName: internal, kind: "internal" };
    } catch { return null; }
  }
  async function api(path, options = {}) {
    const identity = getIdentity();
    const headers = { ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }), ...(identity?.headers || {}), ...(options.headers || {}) };
    const response = await fetch(`${API}${path}`, { ...options, headers });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "No fue posible conectar con Mensajería.");
    return data;
  }
  const administrativeContacts = (list) => (Array.isArray(list) ? list : []).filter((item) => item && item.id === "general" && item.kind === "channel");
  const isMine = (item) => Boolean(currentUser && item.sender_kind === "internal" && item.sender_id === currentUser.id);
  function loadUnreadState() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(unreadStorageKey) || "{}");
      unreadByConversation = new Map();
      const generalUnread = Number(saved?.general || 0);
      if (generalUnread > 0) unreadByConversation.set("general", generalUnread);
    } catch { unreadByConversation = new Map(); }
  }
  function saveUnreadState() {
    try { sessionStorage.setItem(unreadStorageKey, JSON.stringify(Object.fromEntries(unreadByConversation))); } catch {}
  }
  function updateChatIcon() {
    const button = document.querySelector("#messagingHeaderButton"); if (!button) return;
    const total = Number(unreadByConversation.get("general") || 0);
    button.classList.toggle("has-unread", total > 0);
    button.dataset.unread = total > 99 ? "99+" : String(total);
    button.title = total ? `Mensajes nuevos (${total})` : "Mensajes";
    button.setAttribute("aria-label", total ? `Mensajes nuevos (${total})` : "Mensajes");
    saveUnreadState();
  }

  function viewMarkup() {
    return `<div class="messaging-popup-layer" id="messagingPopupLayer" role="dialog" aria-modal="true" aria-label="Mensajería administrativa"><div class="messaging-popup-window"><button class="messaging-popup-close" id="messagingPopupClose" type="button" aria-label="Cerrar mensajería">×</button><div class="messaging-shell" id="messagingShellReady"><aside class="messaging-sidebar"><div class="messaging-sidebar-head"><div class="messaging-self-avatar" id="messagingSelfAvatar">CP</div><div><strong id="messagingSelfName">Usuario CP6</strong><small id="messagingSelfEmail">Correo no registrado</small></div></div><div class="messaging-sidebar-caption"><i class="fa-solid fa-users"></i><span>Chat general para usuarios administrativos</span></div><div id="messagingContacts" class="messaging-contacts"></div></aside><section class="messaging-conversation"><header class="messaging-conversation-head" id="messagingConversationHead"><div id="messagingContactAvatar" class="messaging-contact-avatar">CG</div><div><strong id="messagingContactName">Chat General</strong><small id="messagingContactRole">Canal administrativo CP6</small></div></header><div id="messagingMessages" class="messaging-messages" aria-live="polite"></div><form id="messagingForm" class="messaging-compose"><textarea id="messagingInput" rows="1" maxlength="2000" placeholder="Escribe un mensaje para el equipo administrativo..." required></textarea><button type="submit" aria-label="Enviar mensaje" title="Enviar"><i class="fa-solid fa-arrow-right" aria-hidden="true"></i></button></form></section></div></div></div><div id="messagingProfileCard" class="messaging-profile-card" hidden></div>`;
  }
  function renderContacts() {
    const target = document.querySelector("#messagingContacts"); if (!target) return;
    const channel = administrativeContacts(contacts).find((item) => item.id === "general");
    const members = Array.isArray(channel?.members) ? channel.members : [];
    const roleLabel = (role) => ({ admin: "Administrador", auditor: "Auditor", editor: "Editor(a)", valuador: "Valuador", viewer: "Solo lectura" }[role] || "Usuario administrativo");
    target.innerHTML = `<div class="cp6-chat-roster-head"><strong>Equipo administrativo</strong><small>Solo usuarios administrativos</small></div><ul class="cp6-chat-roster-list" aria-label="Usuarios administrativos">${members.map((member) => `<li class="cp6-chat-member"><span class="cp6-chat-member-avatar" aria-hidden="true">${esc(initials(displayName(member.name)))}</span><span><strong>${esc(displayName(member.name))}</strong><small>${esc(roleLabel(member.role))}</small></span></li>`).join("") || `<li class="cp6-chat-roster-empty">No hay usuarios administrativos disponibles.</li>`}</ul>`;
  }
  function renderMessages() {
    const target = document.querySelector("#messagingMessages"); if (!target) return;
    target.innerHTML = messages.length ? messages.map((item) => { const mine = isMine(item); return `<article class="messaging-message ${mine ? "is-sent" : "is-received"}"><div class="messaging-message-author">${mine ? "Tú" : esc(displayName(item.sender_name))}</div><div class="messaging-bubble">${esc(item.message).replace(/\n/g, "<br>")}</div><div class="messaging-meta">${esc(time(item.created_at))}${mine ? " · ✓✓" : ""}</div></article>`; }).join("") : `<div class="messaging-empty-state"><strong>Inicia la conversación</strong><span>Este canal es visible para los usuarios administrativos de CP6.</span></div>`;
    target.scrollTop = target.scrollHeight;
  }
  function updateHeader() {
    const c = activeContact || contacts.find((item) => item.id === activeConversation) || contacts[0]; if (!c) return;
    activeContact = c;
    const avatar = document.querySelector("#messagingContactAvatar"); const name = document.querySelector("#messagingContactName"); const role = document.querySelector("#messagingContactRole");
    if (avatar) avatar.textContent = initials(c.name); if (name) name.textContent = c.name; if (role) role.textContent = c.email || c.role || "Usuario administrativo";
  }
  async function selectConversation(id) {
    activeConversation = id; activeContact = contacts.find((item) => item.id === id) || null; loadedIds = new Set(); unreadByConversation.delete(id); updateChatIcon();
    const target = document.querySelector("#messagingMessages"); if (target) target.innerHTML = ""; renderContacts(); updateHeader();
    try { messages = await api(`/messaging/messages?conversationId=${encodeURIComponent(id)}`); messages.forEach((item) => loadedIds.add(item.id)); renderMessages(); }
    catch (error) { if (target) target.innerHTML = `<p class="messaging-error">${esc(error.message)}</p>`; }
  }
  function chatIsVisible() {
    const layer = document.querySelector("#messagingPopupLayer");
    return Boolean(layer && !layer.hidden && document.visibilityState !== "hidden");
  }
  function showToast(item) {
    if (!item || isMine(item) || (chatIsVisible() && item.conversation_id === activeConversation)) return;
    let toast = document.querySelector("#messagingToast");
    if (!toast) { toast = document.createElement("div"); toast.id = "messagingToast"; toast.className = "messaging-toast messenger-style-toast"; document.body.appendChild(toast); }
    const contact = contacts.find((entry) => entry.id === item.conversation_id);
    toast.setAttribute("role", "status"); toast.setAttribute("aria-live", "polite");
    toast.innerHTML = `<button class="messaging-toast-close" type="button" aria-label="Cerrar">×</button><span class="messaging-toast-avatar">${esc(initials(item.sender_name))}</span><div><strong>${esc(displayName(item.sender_name))}</strong><small>${esc(contact?.name || "Chat General")}</small><span>${esc(item.message)}</span></div>`;
    toast.onclick = (event) => { if (event.target.closest(".messaging-toast-close")) { toast.hidden = true; return; } toast.hidden = true; const layer = document.querySelector("#messagingPopupLayer"); if (layer) { openMessagingPopup(); selectConversation(item.conversation_id); } else { loadMessaging(document.querySelector("#messagingApp")).then(() => selectConversation(item.conversation_id)); } };
    toast.hidden = false; clearTimeout(toast._timer); toast._timer = setTimeout(() => { toast.hidden = true; }, 8000);
  }
  async function pollMessages() {
    if (!currentUser) return;
    if (!getIdentity()) {
      if (timer) { clearInterval(timer); timer = null; }
      closeMessagingPopup();
      document.querySelectorAll("#messagingPopupLayer, #messagingProfileCard").forEach((node) => node.remove());
      currentUser = null; contacts = []; messages = []; activeContact = null; loadedIds = new Set();
      unreadByConversation.clear(); updateChatIcon();
      document.querySelectorAll("#messagingToast").forEach((node) => { clearTimeout(node._timer); node.remove(); });
      return;
    }
    try {
      const data = await api("/messaging/contacts");
      const nextContacts = administrativeContacts(data.contacts || []);
      for (const contact of nextContacts) {
        const previous = lastSeenByConversation.get(contact.id);
        const changed = Boolean(previous && contact.lastAt && contact.lastAt !== previous);
        if (!contact.lastAt) continue;
        lastSeenByConversation.set(contact.id, contact.lastAt);
        if (!changed) continue;
        const latest = await api(`/messaging/messages?conversationId=${encodeURIComponent(contact.id)}`);
        const incoming = latest.filter((item) => !isMine(item));
        const newIncoming = previous ? incoming.filter((item) => item.created_at && new Date(item.created_at).getTime() > new Date(previous).getTime()) : incoming;
        const newest = incoming.at(-1);
        const conversationIsOpen = chatIsVisible() && contact.id === activeConversation;
        if (newest && !conversationIsOpen && newIncoming.length) { playIncomingSound(); const previousUnread = Number(unreadByConversation.get(contact.id) || 0); unreadByConversation.set(contact.id, previousUnread + newIncoming.length); showToast(newIncoming.at(-1)); }
        if (contact.id === activeConversation && chatIsVisible()) { unreadByConversation.delete(contact.id); messages = latest; latest.forEach((item) => loadedIds.add(item.id)); renderMessages(); }
      }
      contacts = nextContacts; renderContacts(); updateHeader(); updateChatIcon();
    } catch {}
  }
  async function startBackgroundMessaging() {
    if (timer || !getIdentity()) return;
    try {
      const data = await api("/messaging/contacts");
      currentUser = data.me || null;
      loadUnreadState();
      contacts = administrativeContacts(data.contacts || []);
      lastSeenByConversation = new Map(contacts.filter((item) => item.lastAt).map((item) => [item.id, item.lastAt]));
      timer = setInterval(pollMessages, 2000);
    } catch {}
  }
  async function loadMessaging(root) {
    const identity = getIdentity();
    if (!identity) { if (root) root.innerHTML = `<div class="messaging-access-blocked"><i class="fa-solid fa-lock"></i><strong>Mensajería administrativa</strong><span>Inicia sesión con tu cuenta administrativa CP6. La sesión puede haber expirado.</span></div>`; return; }
    if (timer) { clearInterval(timer); timer = null; }
    document.querySelectorAll("#messagingPopupLayer, #messagingProfileCard").forEach((node) => node.remove());
    root.innerHTML = viewMarkup();
    const popupLayer = root.querySelector("#messagingPopupLayer");
    const profileCard = root.querySelector("#messagingProfileCard");
    if (popupLayer) document.body.appendChild(popupLayer);
    if (profileCard) document.body.appendChild(profileCard);
    document.querySelector("#messagingPopupClose")?.addEventListener("click", closeMessagingPopup);
    openMessagingPopup();
    try {
      const data = await api("/messaging/contacts"); currentUser = data.me || null; contacts = administrativeContacts(data.contacts || []); loadUnreadState(); updateChatIcon(); lastSeenByConversation = new Map(contacts.filter((item) => item.lastAt).map((item) => [item.id, item.lastAt]));
      const self = document.querySelector("#messagingSelfAvatar"); if (self) self.textContent = initials(currentUser?.name || identity.name);
      const selfName = document.querySelector("#messagingSelfName"); const selfEmail = document.querySelector("#messagingSelfEmail"); if (selfName) selfName.textContent = displayName(currentUser?.name || identity.name) || "Usuario CP6"; if (selfEmail) selfEmail.textContent = currentUser?.email || "Correo no registrado";
      renderContacts(); await selectConversation(contacts[0]?.id || "general");
      document.querySelector("#messagingInput")?.addEventListener("keydown", (event) => { if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); document.querySelector("#messagingForm")?.requestSubmit(); } });
      document.querySelector("#messagingForm")?.addEventListener("submit", async (event) => { event.preventDefault(); const input = document.querySelector("#messagingInput"); const text = input.value.trim(); if (!text) return; input.disabled = true; try { const sent = await api("/messaging/messages", { method: "POST", body: JSON.stringify({ conversationId: activeConversation, message: text }) }); messages.push(sent); loadedIds.add(sent.id); unreadByConversation.delete(activeConversation); lastSeenByConversation.set(activeConversation, sent.created_at); updateChatIcon(); input.value = ""; renderMessages(); const refreshed = await api("/messaging/contacts"); contacts = administrativeContacts(refreshed.contacts || contacts); renderContacts(); } catch (error) { window.alert(error.message); } finally { input.disabled = false; input.focus(); } });
    } catch (error) { root.innerHTML = `<div class="messaging-error">${esc(error.message)}</div>`; }
    timer = setInterval(pollMessages, 2000);
  }
  function boot() {
    window.addEventListener("control-avaluos:open-messaging-popup", () => loadMessaging(document.querySelector("#messagingApp")));
    window.addEventListener("control-avaluos:authenticated", () => { document.querySelector('[data-app-view="mensajeria"]')?.classList.remove("is-hidden"); startBackgroundMessaging(); });
    document.addEventListener("pointerdown", unlockIncomingSound, { once: true });
    document.addEventListener("keydown", unlockIncomingSound, { once: true });
    loadUnreadState(); updateChatIcon(); startBackgroundMessaging();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
