/* CP6 · Home motion v4.
   La animación de cifras solo comienza en una entrada real a Inicio.
   Los repintados de app.js son autoritativos: si conservan la misma firma,
   se reatachan sin reiniciar; si cambian, se adoptan sin contar desde cero. */
(() => {
  const shell = document.getElementById("appShell");
  const home = document.getElementById("inicioView");
  if (!shell || !home) return;

  home.classList.add("cp6-home-motion-ready");

  const duration = 2800;
  const numberIds = [
    "homeProgressTotal",
    "homeProgressCompleted",
    "homeProgressPending",
    "homeProgressPaid",
    "homeProgressDeliveryPending",
    "homeProgressUnpaidDelivered",
    "homeProgressExpired",
    "homeProductionRate",
    "homeCollectionRate",
    "homeGlobalPerformance",
  ];
  const breakdownDefinitions = [
    { id: "homeProductionBreakdown", pattern: /^(\s*)(\d+)\s+(concluidos?\s+de\s+)(\d+)(\s+solicitudes?\s*)$/i },
    { id: "homeCollectionBreakdown", pattern: /^(\s*)(\d+)\s+(pagados?\s+de\s+)(\d+)(\s+concluidos?\s*)$/i },
  ];
  const barIds = ["homeProductionBar", "homeCollectionBar"];

  let animationFrame = 0;
  let initialTimer = 0;
  let activeAnimation = null;
  let currentTargets = null;
  let lastTargetSignature = "";
  let homeWasVisible = false;
  let homeEntryPending = false;
  let sidebarTimer = 0;
  let activeSidebarTimer = 0;
  let sidebarSessionVisible = false;

  const reducedMotion = () => Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const homeIsVisible = () => !shell.hidden && !home.hidden && home.classList.contains("is-active");
  const sidebarIsVisible = () => !shell.hidden && !shell.classList.contains("is-hidden") && Boolean(shell.querySelector(".v2-sidebar"));
  function syncSidebarSessionVisibility() {
    const visible = sidebarIsVisible();
    if (!visible) {
      sidebarSessionVisible = false;
      return;
    }
    if (sidebarSessionVisible) return;
    sidebarSessionVisible = true;
    replaySidebar();
  }
  const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, Number(value) || 0));
  const readNumber = (value) => {
    const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  };
  const readWidth = (element) => clamp(readNumber(element?.style?.width || ""));
  const readGaugeValue = (element) => clamp(readNumber(element?.style?.getPropertyValue("--gauge-progress") || ""));
  const targetIsEmpty = (targets) => Boolean(targets && !targets.numbers.length && !targets.breakdowns.length && !targets.bars.length && !targets.gauge);

  function replaySidebar(targetView) {
    if (!sidebarIsVisible() || reducedMotion()) return;
    const sidebar = shell.querySelector(".v2-sidebar");
    if (!sidebar) return;
    const links = [...sidebar.querySelectorAll("[data-app-view]")];
    const active = targetView
      ? links.find((item) => item.dataset.appView === String(targetView))
      : links.find((item) => item.classList.contains("is-active"));

    shell.classList.remove("cp6-sidebar-entry-motion");
    void shell.offsetWidth;
    shell.classList.add("cp6-sidebar-entry-motion");
    if (active) {
      active.classList.remove("cp6-sidebar-active-motion");
      void active.offsetWidth;
      active.classList.add("cp6-sidebar-active-motion");
    }
    if (sidebarTimer) window.clearTimeout(sidebarTimer);
    if (activeSidebarTimer) window.clearTimeout(activeSidebarTimer);
    sidebarTimer = window.setTimeout(() => {
      shell.classList.remove("cp6-sidebar-entry-motion");
      sidebarTimer = 0;
    }, 1400);
    activeSidebarTimer = window.setTimeout(() => {
      active?.classList.remove("cp6-sidebar-active-motion");
      activeSidebarTimer = 0;
    }, 520);
  }

  function captureTargets() {
    const numbers = numberIds.map((id) => {
      const element = document.getElementById(id);
      if (!element) return null;
      const target = element.textContent || "";
      return { id, element, target, value: readNumber(target), isPercent: /%\s*$/.test(target) };
    }).filter(Boolean);

    const breakdowns = breakdownDefinitions.map(({ id, pattern }) => {
      const element = document.getElementById(id);
      const original = element?.textContent || "";
      const match = original.match(pattern);
      return element && match ? {
        id,
        element,
        original,
        prefix: match[1],
        left: Number(match[2]),
        middle: match[3],
        right: Number(match[4]),
        suffix: match[5],
      } : null;
    }).filter(Boolean);

    const bars = barIds.map((id) => {
      const element = document.getElementById(id);
      return element ? { id, element, width: readWidth(element) } : null;
    }).filter(Boolean);

    const gaugeElement = document.getElementById("homePerformanceRing");
    const gauge = gaugeElement ? {
      element: gaugeElement,
      value: readGaugeValue(gaugeElement),
      range: gaugeElement.dataset.range || "low",
      ariaValueNow: gaugeElement.getAttribute("aria-valuenow"),
      ariaLabel: gaugeElement.getAttribute("aria-label"),
    } : null;

    const signature = JSON.stringify({
      numbers: numbers.map(({ id, target, isPercent }) => [id, target, isPercent]),
      breakdowns: breakdowns.map(({ id, original }) => [id, original]),
      bars: bars.map(({ id, width }) => [id, width]),
      gauge: gauge ? [gauge.value, gauge.range, gauge.ariaValueNow, gauge.ariaLabel] : null,
    });
    return { numbers, breakdowns, bars, gauge, signature };
  }

  function cancelQueuedStart() {
    if (initialTimer) window.clearTimeout(initialTimer);
    initialTimer = 0;
  }

  function cancelAnimationFrameIfNeeded() {
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }

  function animatedInteger(value, progress) {
    if (progress >= 1) return Math.round(value);
    if (!value) return 0;
    const rounded = Math.round(value * progress);
    if (value > 0 && rounded >= value) return Math.max(0, Math.round(value) - 1);
    if (value < 0 && rounded <= value) return Math.min(0, Math.round(value) + 1);
    return rounded;
  }

  function restoreTargets(targets) {
    if (!targets) return;
    targets.numbers.forEach(({ element, target }) => { if (element) element.textContent = target; });
    targets.breakdowns.forEach(({ element, original }) => { if (element) element.textContent = original; });
    targets.bars.forEach(({ element, width }) => { if (element) element.style.width = `${width}%`; });
    if (targets.gauge?.element) {
      const { element, value, range, ariaValueNow, ariaLabel } = targets.gauge;
      element.style.setProperty("--gauge-progress", `${value}%`);
      element.dataset.range = range;
      if (ariaValueNow == null) element.removeAttribute("aria-valuenow");
      else element.setAttribute("aria-valuenow", ariaValueNow);
      if (ariaLabel == null) element.removeAttribute("aria-label");
      else element.setAttribute("aria-label", ariaLabel);
    }
  }

  function paintTargets(targets, progress) {
    if (!targets) return;
    const normalized = clamp(progress, 0, 1);
    if (normalized >= 1) {
      restoreTargets(targets);
      return;
    }
    targets.numbers.forEach(({ element, value, isPercent }) => {
      if (element) element.textContent = `${animatedInteger(value, normalized)}${isPercent ? "%" : ""}`;
    });
    targets.breakdowns.forEach(({ element, left, right, prefix, middle, suffix }) => {
      if (!element) return;
      element.textContent = `${prefix}${animatedInteger(left, normalized)}${middle}${animatedInteger(right, normalized)}${suffix}`;
    });
    targets.bars.forEach(({ element, width }) => { if (element) element.style.width = `${width * normalized}%`; });
    if (targets.gauge?.element) {
      const value = targets.gauge.value * normalized;
      const element = targets.gauge.element;
      const rounded = Math.round(value);
      element.style.setProperty("--gauge-progress", `${value}%`);
      element.setAttribute("aria-valuenow", String(rounded));
      element.setAttribute("aria-label", `Rendimiento general ${rounded}%`);
      element.dataset.range = value < 50 ? "low" : value < 80 ? "mid" : "high";
    }
  }

  function clearHomeCounting() {
    shell.classList.remove("cp6-home-counting");
  }

  function stopAnimation(restore = true) {
    cancelAnimationFrameIfNeeded();
    const targets = activeAnimation?.targets || currentTargets;
    activeAnimation = null;
    clearHomeCounting();
    if (restore) restoreTargets(targets);
  }

  function adoptTargets(targets, restore = true, restorePrevious = true) {
    if (!targets) return;
    stopAnimation(restorePrevious && restore);
    currentTargets = targets;
    lastTargetSignature = targets.signature;
    if (restore) restoreTargets(targets);
  }

  function animateFromZero(targets) {
    if (!homeIsVisible() || !targets || targetIsEmpty(targets)) return false;
    currentTargets = targets;
    lastTargetSignature = targets.signature;
    homeEntryPending = false;

    if (reducedMotion()) {
      stopAnimation(false);
      restoreTargets(targets);
      return true;
    }

    stopAnimation(false);
    activeAnimation = { targets, signature: targets.signature, startedAt: performance.now() };
    shell.classList.add("cp6-home-counting");
    paintTargets(targets, 0);

    const frame = (now) => {
      if (!activeAnimation || !homeIsVisible()) {
        stopAnimation(true);
        return;
      }
      if (reducedMotion()) {
        stopAnimation(true);
        return;
      }
      const progress = Math.min(1, (now - activeAnimation.startedAt) / duration);
      paintTargets(activeAnimation.targets, progress);
      if (progress < 1) {
        animationFrame = window.requestAnimationFrame(frame);
      } else {
        animationFrame = 0;
        stopAnimation(true);
      }
    };
    animationFrame = window.requestAnimationFrame(frame);
    return true;
  }

  function startPendingHomeEntry() {
    initialTimer = 0;
    if (!homeEntryPending || !homeIsVisible()) return;
    const targets = captureTargets();
    if (targetIsEmpty(targets)) return;
    animateFromZero(targets);
  }

  function scheduleHomeEntry(delay = 0) {
    if (!homeIsVisible() || !homeEntryPending || activeAnimation || initialTimer) return;
    initialTimer = window.setTimeout(startPendingHomeEntry, Math.max(0, delay));
  }

  function handleProgressRendered() {
    // Capturar siempre el DOM recién pintado, incluso con Home oculto. Esto evita
    // que una actualización fuera de Inicio deje guardados targets anteriores.
    const targets = captureTargets();
    if (targetIsEmpty(targets)) return;

    if (!homeIsVisible()) {
      adoptTargets(targets, true);
      return;
    }

    if (homeEntryPending) {
      currentTargets = targets;
      lastTargetSignature = targets.signature;
      return;
    }

    if (!activeAnimation) {
      currentTargets = targets;
      lastTargetSignature = targets.signature;
      restoreTargets(targets);
      return;
    }

    const elapsedProgress = Math.min(1, (performance.now() - activeAnimation.startedAt) / duration);
    if (targets.signature === activeAnimation.signature) {
      // app.js volvió a escribir los targets finales. Reatachar elementos nuevos
      // (incluida la tabla reemplazada) y devolver inmediatamente el frame actual.
      activeAnimation.targets = targets;
      activeAnimation.signature = targets.signature;
      currentTargets = targets;
      lastTargetSignature = targets.signature;
      paintTargets(targets, elapsedProgress);
      return;
    }

    // Un cambio real de datos no hereda el conteo anterior y tampoco vuelve a 0:
    // cancela la animación y deja visibles los nuevos targets autoritativos.
    adoptTargets(targets, true, false);
  }

  function handleView(event) {
    const view = String(event.detail || "");
    if (view === "inicio") {
      const entering = !homeWasVisible;
      homeWasVisible = true;
      if (entering) {
        cancelQueuedStart();
        homeEntryPending = true;
        scheduleHomeEntry(0);
      }
      return;
    }

    const wasHome = homeWasVisible;
    homeWasVisible = false;
    cancelQueuedStart();
    if (wasHome || activeAnimation) stopAnimation(true);
    homeEntryPending = false;
  }

  window.addEventListener("control-avaluos:authenticated", () => {
    // La sidebar solo reentra por autenticación/restauración, nunca por view.
    syncSidebarSessionVisibility();
    if (homeIsVisible()) {
      homeWasVisible = true;
      if (!activeAnimation && !homeEntryPending) homeEntryPending = true;
      scheduleHomeEntry(0);
    }
  });
  window.addEventListener("control-avaluos:view", handleView);
  window.addEventListener("control-avaluos:home-progress-rendered", handleProgressRendered);

  // Cubre la sesión restaurada antes de registrar el evento de autenticación.
  const sidebarSessionObserver = new MutationObserver(syncSidebarSessionVisibility);
  sidebarSessionObserver.observe(shell, { attributes: true, attributeFilter: ["hidden", "class"] });

  // La sesión puede restaurarse automáticamente antes de que este archivo cargue.
  homeWasVisible = homeIsVisible();
  if (homeWasVisible) {
    homeEntryPending = true;
    scheduleHomeEntry(650);
  }
  syncSidebarSessionVisibility();
})();
