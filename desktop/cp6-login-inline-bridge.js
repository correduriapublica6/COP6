/* CP6 · puente de acceso administrativo inline.
   Conserva la API showModal()/close() que usa app.js, pero nunca crea un
   <dialog> ni un elemento :modal. Solo alterna la tarjeta existente. */
(function () {
  "use strict";
  function install() {
    var dialog = document.getElementById("adminAccessDialog");
    var screen = document.getElementById("loginScreen");
    if (!dialog) return;

    var isOpen = false;
    try {
      Object.defineProperty(dialog, "open", {
        configurable: true,
        enumerable: false,
        get: function () { return isOpen; },
        set: function (value) { isOpen = Boolean(value); },
      });
    } catch (error) {
      dialog.open = false;
    }

    dialog.showModal = function () {
      isOpen = true;
      dialog.hidden = false;
      dialog.setAttribute("aria-hidden", "false");
      screen?.classList.add("preview-admin-mode");
      dialog.classList.remove("cp6-inline-closing");
      dialog.classList.add("cp6-inline-open");
    };
    dialog.close = function () {
      isOpen = false;
      dialog.classList.remove("cp6-inline-open");
      dialog.classList.add("cp6-inline-closing");
      dialog.hidden = true;
      dialog.setAttribute("aria-hidden", "true");
      screen?.classList.remove("preview-admin-mode");
    };

    dialog.close();
    window.__cp6AdminInlineBridgeReady = true;
  }

  // Este script se carga al final del body, cuando la tarjeta ya existe. La
  // instalación síncrona es deliberada: app.js debe encontrar showModal/close
  // ya adaptados al registrar sus handlers y el primer click nunca debe abrir
  // un dialog nativo.
  install();
})();
