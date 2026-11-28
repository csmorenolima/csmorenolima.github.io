(() => {
  "use strict";
  const mobileButton = document.querySelector(".mobile-menu-btn");
  const navLinks = document.querySelector(".nav-links");
  // One Work gallery replaces the old category dropdown on existing case studies.
  if (navLinks) {
    const oldMenu = navLinks.querySelector(".nav-projects-dropdown");
    const categoryLinks = oldMenu && Array.from(oldMenu.querySelectorAll("a[href]"));
    if (categoryLinks && categoryLinks.some(a => /\/Landing\/(product-design|engineering)-landing\.html(?:[?#]|$)/i.test(a.href))) {
      const existingWork = Array.from(navLinks.querySelectorAll(":scope > li > a")).find(a => /^(my\s+)?work$/i.test(a.textContent.trim()));
      if (existingWork) {
        existingWork.href = "/work/";
        oldMenu.remove();
      } else {
        const link = document.createElement("a");
        link.href = "/work/";
        link.textContent = "Work";
        oldMenu.classList.remove("nav-projects-dropdown", "is-open");
        oldMenu.replaceChildren(link);
      }
      // Legacy case-study files may still point at portfolioHome.html.
      for (const link of navLinks.querySelectorAll(":scope > li > a")) {
        const label = link.textContent.trim().toLowerCase();
        if (label === "home") link.href = "/";
        if (label === "about") link.href = "/#about";
        if (label === "connect") link.href = "/#contact";
      }
      const logo = document.querySelector(".header .logo");
      if (logo) logo.href = "/";
    }
  }
  const dropdown = document.querySelector(".nav-projects-dropdown");
  const dropdownButton = document.querySelector(".dropdown-toggle");
  const dropdownMenu = document.querySelector(".dropdown-menu");

  const closeMobile = () => {
    if (!mobileButton || !navLinks) return;
    navLinks.classList.remove("is-open");
    mobileButton.setAttribute("aria-expanded", "false");
    mobileButton.setAttribute("aria-label", "Open navigation menu");
  };
  const closeDropdown = () => {
    if (!dropdown || !dropdownButton) return;
    dropdown.classList.remove("is-open");
    dropdownButton.setAttribute("aria-expanded", "false");
  };

  if (mobileButton && navLinks) {
    mobileButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = navLinks.classList.toggle("is-open");
      mobileButton.setAttribute("aria-expanded", String(open));
      mobileButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
    });
  }

  if (dropdown && dropdownButton && dropdownMenu) {
    dropdownButton.addEventListener("click", (event) => {
      event.stopPropagation();
      const open = dropdown.classList.toggle("is-open");
      dropdownButton.setAttribute("aria-expanded", String(open));
    });
    dropdownMenu.addEventListener("click", (event) => event.stopPropagation());
  }

  document.addEventListener("click", () => { closeDropdown(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { closeDropdown(); closeMobile(); }
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 768) closeMobile();
  }, { passive: true });

  document.querySelectorAll("#current-year").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
})();
