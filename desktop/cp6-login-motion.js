/* CP6 · Movimiento del login.
   Solo agrega y quita clases visuales. No lee ni guarda usuarios, contraseñas ni datos,
   no llama al servidor y no cambia el funcionamiento del inicio de sesión. */
(function () {
  "use strict";
  try {
    var reduceQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    function reduced() { return !!(reduceQuery && reduceQuery.matches); }

    function playOnce(element, className) {
      if (!element || reduced()) return;
      element.classList.remove(className);
      void element.offsetWidth; // reinicia la animación si ya se había mostrado
      element.classList.add(className);
      var clear = function () { element.classList.remove(className); };
      element.addEventListener("animationend", clear, { once: true });
      window.setTimeout(clear, 1200);
    }

    function isError(message) {
      var text = (message.textContent || "").trim();
      if (!text || message.hidden) return false;
      var tone = message.dataset ? message.dataset.tone : "";
      return tone !== "success" && tone !== "info";
    }

    function watchMessage(messageId, shakeTarget, messageClass) {
      var message = document.getElementById(messageId);
      if (!message) return;
      var lastText = "";
      new MutationObserver(function () {
        var text = (message.textContent || "").trim();
        if (text && text !== lastText && isError(message)) {
          playOnce(shakeTarget(), "cp6-login-shake");
          playOnce(message, messageClass);
        }
        lastText = text;
      }).observe(message, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden", "data-tone"] });
      // En cada nuevo intento se permite volver a animar el mismo aviso.
      var form = message.closest("form");
      if (form) form.addEventListener("submit", function () { lastText = ""; }, true);
    }

    function init() {
      watchMessage("applicantLoginMessage", function () { return document.querySelector("#loginScreen .public-entry-content"); }, "cp6-login-message-in");
      watchMessage("applicantRegisterMessage", function () { return document.querySelector("#loginScreen .public-entry-content"); }, "cp6-login-message-in");
      watchMessage("loginMessage", function () { return document.getElementById("adminAccessDialog"); }, "cp6-login-message-in");

      // Llegada al sistema: fundido suave del Home cuando el usuario ya entró.
      window.addEventListener("control-avaluos:authenticated", function () {
        var shell = document.getElementById("appShell");
        playOnce(shell, "cp6-login-arrive");
      });
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  } catch (error) {
    // Un fallo visual nunca debe impedir iniciar sesión.
    if (window.console && console.warn) console.warn("cp6-login-motion:", error);
  }
})();
