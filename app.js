/* ==========================================================================
   TECHCRAAFT — Stage Acoustic Canvas, Rig Configurator & RFQ Handler
   ========================================================================== */

(function () {
  "use strict";

  // 1. Mobile Drawer Toggle
  const mobileBtn = document.getElementById("mobileMenuBtn");
  const mobileDrawer = document.getElementById("mobileDrawer");

  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener("click", () => {
      const isOpen = mobileDrawer.classList.toggle("open");
      mobileBtn.setAttribute("aria-expanded", String(isOpen));
      mobileDrawer.setAttribute("aria-hidden", String(!isOpen));
    });

    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileDrawer.classList.remove("open");
        mobileBtn.setAttribute("aria-expanded", "false");
        mobileDrawer.setAttribute("aria-hidden", "true");
      });
    });
  }

  // 2. Hero Acoustic Dispersion & Stage Beam Canvas (Battery-Aware)
  const canvas = document.getElementById("stageCanvas");
  const heroSection = document.querySelector(".hero");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let tick = 0;
    let rafId = null;
    let isHeroVisible = true;

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function renderFrame() {
      ctx.clearRect(0, 0, width, height);

      // Subtle LED pixel matrix grid in upper-right stage zone
      const originX = width * 0.78;
      const originY = height * 0.24;

      // Warm tungsten stage glow
      const glow = ctx.createRadialGradient(originX, originY, 10, originX, originY, Math.max(width, height) * 0.55);
      glow.addColorStop(0, "rgba(255, 90, 31, 0.22)");
      glow.addColorStop(0.45, "rgba(255, 176, 32, 0.06)");
      glow.addColorStop(1, "rgba(7, 7, 9, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Acoustic SPL dispersion arcs from line-array origin
      const arcCount = 7;
      for (let i = 1; i <= arcCount; i++) {
        const radius = i * 95 + ((tick * 0.45) % 95);
        const alpha = Math.max(0.03, 0.22 - i * 0.025);
        ctx.beginPath();
        ctx.arc(originX, originY, radius, Math.PI * 0.55, Math.PI * 1.15);
        ctx.strokeStyle = `rgba(244, 244, 240, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Vertical truss & rigging reference lines
      ctx.strokeStyle = "rgba(244, 244, 240, 0.04)";
      ctx.lineWidth = 1;
      const cols = 6;
      for (let c = 1; c < cols; c++) {
        const x = (width / cols) * c;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
    }

    function drawStageDispersion() {
      if (prefersReducedMotion || !isHeroVisible || document.hidden) {
        rafId = null;
        return;
      }
      renderFrame();
      tick += 1;
      rafId = requestAnimationFrame(drawStageDispersion);
    }

    function startOrStopCanvas() {
      if (prefersReducedMotion) {
        renderFrame();
        return;
      }
      if (isHeroVisible && !document.hidden && !rafId) {
        rafId = requestAnimationFrame(drawStageDispersion);
      } else if ((!isHeroVisible || document.hidden) && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    resizeCanvas();
    renderFrame();
    startOrStopCanvas();

    if ("IntersectionObserver" in window && heroSection) {
      const heroObserver = new IntersectionObserver(
        (entries) => {
          isHeroVisible = entries[0]?.isIntersecting ?? true;
          startOrStopCanvas();
        },
        { threshold: 0.05 }
      );
      heroObserver.observe(heroSection);
    }

    document.addEventListener("visibilitychange", startOrStopCanvas);

    window.addEventListener("resize", () => {
      resizeCanvas();
      renderFrame();
    });
  }

  // Hide mobile thumb bar when RFQ form is visible so it never blocks submit
  const thumbBar = document.getElementById("mobileThumbBar");
  const rfqSection = document.getElementById("rfq");
  if (thumbBar && rfqSection && "IntersectionObserver" in window) {
    const rfqObserver = new IntersectionObserver(
      (entries) => {
        thumbBar.classList.toggle("is-hidden", Boolean(entries[0]?.isIntersecting));
      },
      { threshold: 0.15 }
    );
    rfqObserver.observe(rfqSection);
  }

  // 3. Interactive Rig Configurator
  const state = {
    preset: "concert",
    crowd: 2500,
    env: "outdoor",
  };

  const presetBtns = document.querySelectorAll(".preset-btn");
  const envBtns = document.querySelectorAll(".env-btn");
  const crowdRange = document.getElementById("crowdRange");
  const crowdOutput = document.getElementById("crowdOutput");
  const rigCodeEl = document.getElementById("rigCode");
  const specPAEl = document.getElementById("specPA");
  const specConsoleEl = document.getElementById("specConsole");
  const specLEDEl = document.getElementById("specLED");
  const specStageEl = document.getElementById("specStage");
  const applyRigBtn = document.getElementById("applyRigBtn");
  const rigSummaryInput = document.getElementById("rigSummary");

  function computeRigSpec() {
    const pax = state.crowd;
    const isOutdoor = state.env === "outdoor";
    const prefix = state.preset === "concert" ? "CON" : state.preset === "corporate" ? "CRP" : "GAL";

    let pa = "";
    let consoleSpec = "SSL Live L450+ (96kHz Dual-Redundant)";
    let led = "";
    let stage = "";

    if (pax <= 1000) {
      pa = "d&b V-Series (6 Tops + 4 B22 Subs, D40 Racks)";
      led = isOutdoor ? "400 sq. ft. P3.9 Outdoor High-Nit Wall" : "300 sq. ft. Seamless Panoramic LED Wall";
      stage = isOutdoor ? "24x20 ft Covered Truss Stage + Wash" : "Custom Ballroom Riser + Keynote Wash";
    } else if (pax <= 4000) {
      pa = "d&b V-Series (12 Tops + 8 B22 Subs, D40 Racks)";
      led = isOutdoor ? "800 sq. ft. P3.9 Outdoor High-Nit Wall" : "600 sq. ft. Wide-Format LED Backdrop + IMAG";
      stage = isOutdoor ? "40x30 ft Box-Truss Roof + Moving Heads" : "Multi-Tier Stage + Intelligent Lighting Plot";
    } else {
      pa = "d&b V-Series Full Arena Array (16+ Tops + 12 B22 Subs + Delays)";
      led = "1,200+ sq. ft. P3.9 Outdoor Main Wall + Dual IMAG Wings";
      stage = isOutdoor ? "60x40 ft Festival Roof + Full Concert Lighting Rig" : "Arena-Scale Truss Grid + Redundant Show Control";
    }

    if (state.preset === "corporate" && pax <= 1500) {
      consoleSpec = "SSL Live L450+ + Redundant Wireless RF & Presentation Switcher";
    } else if (state.preset === "social") {
      consoleSpec = "SSL Live L450+ (FOH + DJ/Band Changeover Routing)";
    }

    if (crowdOutput) crowdOutput.textContent = `${pax.toLocaleString("en-IN")} PAX`;
    if (rigCodeEl) rigCodeEl.textContent = `RIG-${prefix}-${pax}`;
    if (specPAEl) specPAEl.textContent = pa;
    if (specConsoleEl) specConsoleEl.textContent = consoleSpec;
    if (specLEDEl) specLEDEl.textContent = led;
    if (specStageEl) specStageEl.textContent = stage;

    return {
      code: `RIG-${prefix}-${pax}`,
      format: state.preset.toUpperCase(),
      env: state.env.toUpperCase(),
      pax,
      pa,
      consoleSpec,
      led,
      stage,
    };
  }

  presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      presetBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.preset = btn.dataset.preset || "concert";
      computeRigSpec();
    });
  });

  envBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      envBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.env = btn.dataset.env || "outdoor";
      computeRigSpec();
    });
  });

  if (crowdRange) {
    crowdRange.addEventListener("input", (e) => {
      state.crowd = Number(e.target.value);
      computeRigSpec();
    });
  }

  if (applyRigBtn && rigSummaryInput) {
    applyRigBtn.addEventListener("click", () => {
      const spec = computeRigSpec();
      rigSummaryInput.value =
        `[${spec.code}] Format: ${spec.format} (${spec.env}, ~${spec.pax} PAX)\n` +
        `• PA: ${spec.pa}\n` +
        `• Console: ${spec.consoleSpec}\n` +
        `• LED: ${spec.led}\n` +
        `• Stage: ${spec.stage}`;
      document.getElementById("rfq")?.scrollIntoView({ behavior: "smooth" });
      rigSummaryInput.focus();
    });
  }

  computeRigSpec();

  // 4. RFQ Form Submission (Client-Side Validation & Confirmation)
  const rfqForm = document.getElementById("rfqForm");
  const formStatus = document.getElementById("formStatus");

  if (rfqForm && formStatus) {
    rfqForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("clientName")?.value.trim();
      const phone = document.getElementById("clientPhone")?.value.trim();
      const city = document.getElementById("eventCity")?.value.trim();
      const date = document.getElementById("eventDate")?.value.trim();

      if (!name || !phone || !city || !date) {
        formStatus.textContent = "Please complete Name, Phone, Event City, and Target Date.";
        return;
      }

      formStatus.textContent = `Production brief logged for ${name} (${city} on ${date}). Our Chennai technical desk will reach out on ${phone}.`;
      rfqForm.reset();
    });
  }
})();
