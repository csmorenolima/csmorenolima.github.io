/* Portfolio system: reading progress, scroll reveal, card spotlight, work filter. */
(() => {
  "use strict";

  const root = document.documentElement;
  const body = document.body;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Reading progress ---------- */
  const bar = document.createElement("div");
  bar.className = "ps-progress";
  bar.setAttribute("aria-hidden", "true");
  body.prepend(bar);

  let ticking = false;
  const updateProgress = () => {
    const max = root.scrollHeight - window.innerHeight;
    bar.style.setProperty("--ps-p", max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : "0");
    ticking = false;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateProgress);
    }
  }, { passive: true });
  window.addEventListener("resize", updateProgress, { passive: true });
  updateProgress();

  /* ---------- Work filter (home) ---------- */
  document.querySelectorAll("[data-ps-filter]").forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.psFilter;
      const scope = button.closest(".ps-work") || document;
      scope.querySelectorAll("[data-ps-filter]").forEach((chip) => {
        const active = chip === button;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", String(active));
      });
      scope.querySelectorAll("[data-ps-cat]").forEach((card) => {
        card.hidden = filter !== "all" && card.dataset.psCat !== filter;
      });
    });
  });

  /* ---------- Card spotlight ---------- */
  if (window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".ps-work .project-card > a").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${event.clientX - rect.left}px`);
        card.style.setProperty("--my", `${event.clientY - rect.top}px`);
      }, { passive: true });
    });
  }

  /* ---------- Scroll reveal ---------- */
  if (reduceMotion || !("IntersectionObserver" in window)) return;

  const caseStudy = body.matches(
    ".dropmini-page, .honecomb-page, .s360-page, .brightup-page, .enova-page, .scaar-page, .morning-prayer-page"
  );
  const candidates = new Set(document.querySelectorAll("[data-ps-reveal], .ps-reveal"));

  if (caseStudy) {
    document.querySelectorAll("main > section:not(:first-of-type)").forEach((section) => {
      const wrapper = section.querySelector(":scope > .container");
      Array.from((wrapper || section).children).forEach((child) => candidates.add(child));
    });
  }

  root.classList.add("ps-js");

  const finish = (element) => element.classList.remove("ps-reveal", "is-in");
  const skipTags = new Set(["SCRIPT", "STYLE", "CANVAS", "TEMPLATE"]);
  const viewportBottom = window.innerHeight * 0.95;
  const targets = [];

  candidates.forEach((element) => {
    const style = window.getComputedStyle(element);
    const skip = skipTags.has(element.tagName) || element.hidden || style.display === "none" ||
      style.position === "fixed" || style.position === "absolute";
    if (skip || element.getBoundingClientRect().top <= viewportBottom) {
      finish(element);
      return;
    }
    targets.push(element);
  });

  if (!targets.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      observer.unobserve(element);
      element.classList.add("is-in");
      window.setTimeout(() => finish(element), 1400);
    });
  }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });

  targets.forEach((element, index) => {
    element.classList.add("ps-reveal");
    element.style.setProperty("--ps-delay", `${(index % 4) * 70}ms`);
    observer.observe(element);
  });
})();
