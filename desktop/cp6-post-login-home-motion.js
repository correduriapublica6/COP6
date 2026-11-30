/* CP6 · animación de entrada y reentrada del Home.
   Solo anima los valores que la aplicación ya calculó y renderizó; no consulta ni modifica datos. */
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
  let animationFrame = 0;
  let startFrame = 0;
  let initialTimer = 0;
  let panelTimer = 0;
  let currentTargets = null;
  let hasEnteredHome = false;
  let lastMetricsSignature = "";
  let sidebarTimer = 0;
  let activeSidebarTimer = 0;

  const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const homeIsVisible = () => !shell.hidden && !home.hidden && home.classList.contains("is-active");
  const sidebarIsVisible = () => !shell.hidden && !shell.classList.contains("is-hidden") && Boolean(shell.querySelector(".v2-sidebar"));
  function replaySidebar(targetView) {
    if (!sidebarIsVisible() || reducedMotion()) return;
    const sidebar = shell.querySelector(".v2-sidebar");
    const active = targetView
      ? sidebar.querySelector(`[data-app-view="${CSS.escape(String(targetView))}"]`)
      : sidebar.querySelector("[data-app-view].is-active");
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
  const readNumber = (value) => {
    const match = String(value ?? "").replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
    return match ? Number(match[0]) : 0;
  };

  function captureTargets() {
    const numbers = numberIds.map((id) => {
      const element = document.getElementById(id);
      if (!element) return null;
      return { element, target: element.textContent, value: readNumber(element.textContent), isPercent: /%\s*$/.test(element.textContent) };
    }).filter(Boolean);
    const breakdowns = [
      { id: "homeProductionBreakdown", pattern: /^(\s*)(\d+)\s+(concluidos?\s+de\s+)(\d+)(\s+solicitudes?\s*)$/i },
      { id: "homeCollectionBreakdown", pattern: /^(\s*)(\d+)\s+(pagados?\s+de\s+)(\d+)(\s+concluidos?\s*)$/i },
    ].map(({ id, pattern }) => {
      const element = document.getElementById(id);
      const match = element?.textContent.match(pattern);
      return element && match ? { element, original: element.textContent, prefix: match[1], left: Number(match[2]), middle: match[3], right: Number(match[4]), suffix: match[5] } : null;
    }).filter(Boolean);
    const bars = ["homeProductionBar", "homeCollectionBar"].map((id) => {
      const element = document.getElementById(id);
      return element ? { element, width: Math.max(0, Math.min(100, readNumber(element.style.width))) } : null;
    }).filter(Boolean);
    const gauge = document.getElementById("homePerformanceRing");
    return {
      numbers,
      breakdowns,
      bars,
      gauge: gauge ? {
        element: gauge,
        value: Math.max(0, Math.min(100, readNumber(gauge.style.getPropertyValue("--gauge-progress")))),
        range: gauge.dataset.range || "low",
        ariaValueNow: gauge.getAttribute("aria-valuenow"),
        ariaLabel: gauge.getAttribute("aria-label"),
      } : null,
    };
  }

  function metricsSignature() {
    return numberIds.map((id) => document.getElementById(id)?.textContent || "")
      .concat(["homeProductionBreakdown", "homeCollectionBreakdown"].map((id) => document.getElementById(id)?.textContent || ""))
      .join("|");
  }

  function cancelQueuedStart() {
    if (startFrame) cancelAnimationFrame(startFrame);
    startFrame = 0;
  }

  function finishAnimation(restore = true) {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    cancelQueuedStart();
    if (restore && currentTargets) {
      currentTargets.numbers.forEach(({ element, target }) => { element.textContent = target; });
      currentTargets.breakdowns.forEach(({ element, original }) => { element.textContent = original; });
      currentTargets.bars.forEach(({ element, width }) => { element.style.width = `${width}%`; });
      if (currentTargets.gauge) {
        const { element, value, range, ariaValueNow, ariaLabel } = currentTargets.gauge;
        element.style.setProperty("--gauge-progress", `${value}%`);
        element.dataset.range = range;
        if (ariaValueNow == null) element.removeAttribute("aria-valuenow");
        else element.setAttribute("aria-valuenow", ariaValueNow);
        if (ariaLabel == null) element.removeAttribute("aria-label");
        else element.setAttribute("aria-label", ariaLabel);
      }
    }
    currentTargets = null;
    shell.classList.remove("cp6-home-counting");
    home.classList.remove("cp6-home-entry-motion");
    if (panelTimer) window.clearTimeout(panelTimer);
    panelTimer = 0;
  }

  function animateHome() {
    if (!homeIsVisible()) return;
    if (reducedMotion()) {
      finishAnimation();
      hasEnteredHome = true;
      lastMetricsSignature = metricsSignature();
      return;
    }

    // Captura primero el estado recién renderizado; cancelar un conteo anterior no debe
    // restaurar por encima métricas nuevas que app.js acaba de pintar.
    const targets = captureTargets();
    const signature = metricsSignature();
    finishAnimation(false);
    currentTargets = targets;
    lastMetricsSignature = signature;
    shell.classList.add("cp6-home-counting");
    home.classList.add("cp6-home-entry-motion");
    panelTimer = window.setTimeout(() => home.classList.remove("cp6-home-entry-motion"), 1200);

    currentTargets.numbers.forEach(({ element, isPercent }) => { element.textContent = isPercent ? "0%" : "0"; });
    currentTargets.breakdowns.forEach(({ element, prefix, middle, suffix }) => { element.textContent = `${prefix}0${middle}0${suffix}`; });
    currentTargets.bars.forEach(({ element }) => { element.style.width = "0%"; });
    if (currentTargets.gauge) currentTargets.gauge.element.style.setProperty("--gauge-progress", "0%");

    const startedAt = performance.now();
    const frame = (now) => {
      if (!homeIsVisible() || !currentTargets) { finishAnimation(); return; }
      const progress = Math.min(1, (now - startedAt) / duration);
      currentTargets.numbers.forEach(({ element, value, isPercent }) => {
        element.textContent = `${Math.round(value * progress)}${isPercent ? "%" : ""}`;
      });
      currentTargets.breakdowns.forEach(({ element, left, right, prefix, middle, suffix }) => {
        element.textContent = `${prefix}${Math.round(left * progress)}${middle}${Math.round(right * progress)}${suffix}`;
      });
      currentTargets.bars.forEach(({ element, width }) => { element.style.width = `${width * progress}%`; });
      if (currentTargets.gauge) {
        const value = currentTargets.gauge.value * progress;
        const element = currentTargets.gauge.element;
        element.style.setProperty("--gauge-progress", `${value}%`);
        element.setAttribute("aria-valuenow", String(Math.round(value)));
        element.setAttribute("aria-label", `Rendimiento general ${Math.round(value)}%`);
        element.dataset.range = value < 50 ? "low" : value < 80 ? "mid" : "high";
      }
      if (progress < 1) animationFrame = requestAnimationFrame(frame);
      else {
        animationFrame = 0;
        finishAnimation();
        hasEnteredHome = true;
      }
    };
    animationFrame = requestAnimationFrame(frame);
  }

  function queueAnimation() {
    if (startFrame) return;
    startFrame = requestAnimationFrame(() => {
      startFrame = 0;
      animateHome();
    });
  }

  function scheduleInitial(delay = 650) {
    if (hasEnteredHome || initialTimer) return;
    initialTimer = window.setTimeout(() => {
      initialTimer = 0;
      if (homeIsVisible()) animateHome();
    }, delay);
  }

  window.addEventListener("control-avaluos:authenticated", () => {
    replaySidebar("inicio");
    scheduleInitial(500);
  });
  window.addEventListener("control-avaluos:state-ready", () => {
    if (!homeIsVisible()) return;
    if (initialTimer) window.clearTimeout(initialTimer);
    initialTimer = 0;
    if (animationFrame || startFrame) return;
    if (hasEnteredHome && metricsSignature() === lastMetricsSignature) return;
    queueAnimation();
  });
  window.addEventListener("control-avaluos:view", (event) => {
    replaySidebar(event.detail);
    if (event.detail === "inicio") {
      if (!hasEnteredHome) scheduleInitial(700);
      else if (!animationFrame && !startFrame) queueAnimation();
      return;
    }
    if (initialTimer) window.clearTimeout(initialTimer);
    initialTimer = 0;
    finishAnimation();
  });
  window.addEventListener("control-avaluos:home-progress-rendered", () => {
    if (!homeIsVisible()) return;
    const signature = metricsSignature();
    if (!hasEnteredHome) {
      if (animationFrame) {
        if (signature !== lastMetricsSignature) {
          finishAnimation(false);
          queueAnimation();
        }
        return;
      }
      if (!initialTimer && !startFrame) scheduleInitial(50);
      return;
    }
    if (signature === lastMetricsSignature || startFrame) return;
    if (animationFrame) finishAnimation(false);
    queueAnimation();
  });

  // La sesión puede restaurarse automáticamente antes de que este archivo cargue.
  if (sidebarIsVisible()) replaySidebar();
  if (homeIsVisible()) scheduleInitial(650);
})();
