const CACHE_NAME = "cp6-search-detail-refresh-20261201-01";
const APP_SHELL = ["./cp6-machinery-equipment.css", "./cp6-tables-quotes-style.css", "./cp6-approved.css", "./cp6-approved-quotes.css", "./cp6-home-progress.css?v=home-homeowner-address-filters-20261201-05", "./cotizacion.html", "./cp6-presentation.js?v=notes-reminders-20261129-03", "./cp6-cotizaciones.css", "./cp6-components.css", "./cp6-final.css", "./cp6-system.css", "./cp6-foundation.css", "./", "./index.html", "./cp6-logo-icon-motion.css?v=cp6-logo-icon-motion-20261130-02", "./cp6-search-detail-refresh.css?v=cp6-search-detail-refresh-20261201-01", "./styles.css", "./dashboard.css", "./override.css", "./cp6-chat-fe-publica.css?v=chat-general-fe-publica-20261129-01", "./cp6-delivery-report.css?v=delivery-report-20261129-02", "./app.js?v=home-homeowner-address-filters-20261201-05", "./automotriz-form.js", "./automotriz-model.js", "./mobiliario-form.js", "./solicitudes-form.js?v=cp6-request-full-detail-20261201-05", "./cp6-solicitudes-inbox.css?v=solicitudes-inbox-20261129-03", "./cp6-applicant-mailbox.css?v=cp6-applicant-mailbox-20261130-02", "./cp6-navigation-graphite.css?v=navigation-graphite-20261201-01", "./cp6-request-detail-page.css?v=cp6-request-full-detail-20261201-05", "./messaging.js?v=chat-general-fe-publica-20261129-01", "./cp6-notes-reminders-shell.js?v=notes-reminders-20261129-03", "./cp6-notes-reminders.js?v=notes-reminders-20261129-03", "./cp6-notes-reminders.css?v=notes-reminders-20261129-02", "./cp6-login-motion.css?v=cp6-external-focus-home-stable-20261130-04", "./cp6-login-motion.js?v=cp6-admin-inline-home-20261130-02", "./cp6-login-inline-bridge.js?v=cp6-admin-inline-home-20261130-02", "./cp6-post-login-home-motion.css?v=home-homeowner-address-filters-20261201-05", "./cp6-post-login-home-motion.js?v=cp6-external-focus-home-stable-20261130-05", "./image-utils.js", "./word-export.js", "./vendor/html-docx.js", "./manifest.webmanifest", "./assets/fondo.jpg", "./assets/pwa-icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.pathname.startsWith("/api/")) {
    const headers = new Headers(event.request.headers);
    const apiRequest = new Request(event.request, { headers });
    event.respondWith(fetch(apiRequest, { cache: "no-store" }));
    return;
  }
  event.respondWith(fetch(event.request).then((response) => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
    }
    return response;
  }).catch(async () => {
    const cached = await caches.match(event.request);
    if (cached) return cached;
    if (event.request.mode === "navigate") return caches.match("./index.html");
    throw new Error("Recurso no disponible sin conexión.");
  }));
});
