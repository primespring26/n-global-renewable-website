/* N Global Renewable Ltd — site behaviour (no dependencies) */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.remove("no-js");
  root.classList.add("js");

  /* ---------- Dynamic copyright year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Sticky header shadow ---------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* ---------- Mobile navigation ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("primary-nav");
  var mobileQuery = window.matchMedia("(max-width: 767px)");

  function setNav(open) {
    if (!navToggle || !nav) return;
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("nav-open", open);
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      setNav(navToggle.getAttribute("aria-expanded") !== "true");
    });
    mobileQuery.addEventListener("change", function (e) { if (!e.matches) setNav(false); });
  }

  /* ---------- Services dropdown (click + keyboard; hover handled in CSS) ---------- */
  var dropdowns = Array.prototype.slice.call(document.querySelectorAll(".has-dropdown"));

  function closeDropdown(item, returnFocus) {
    var btn = item.querySelector(".nav-dropdown-toggle");
    item.classList.remove("is-open");
    btn.setAttribute("aria-expanded", "false");
    if (returnFocus) btn.focus();
  }

  dropdowns.forEach(function (item) {
    var btn = item.querySelector(".nav-dropdown-toggle");
    var menu = item.querySelector(".dropdown");
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      item.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", String(open));
      if (open && !mobileQuery.matches) {
        var first = menu.querySelector("a");
        if (first && btn.dataset.keyboard === "1") first.focus();
      }
    });
    btn.addEventListener("keydown", function (e) {
      btn.dataset.keyboard = (e.key === "Enter" || e.key === " ") ? "1" : "0";
      if (e.key === "ArrowDown") {
        e.preventDefault();
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
        var first = menu.querySelector("a");
        if (first) first.focus();
      }
    });
    btn.addEventListener("mousedown", function () { btn.dataset.keyboard = "0"; });
    menu.addEventListener("keydown", function (e) {
      var links = Array.prototype.slice.call(menu.querySelectorAll("a"));
      var i = links.indexOf(document.activeElement);
      if (e.key === "ArrowDown") { e.preventDefault(); links[(i + 1) % links.length].focus(); }
      if (e.key === "ArrowUp") { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
      if (e.key === "Home") { e.preventDefault(); links[0].focus(); }
      if (e.key === "End") { e.preventDefault(); links[links.length - 1].focus(); }
    });
    item.addEventListener("focusout", function (e) {
      if (!mobileQuery.matches && !item.contains(e.relatedTarget)) closeDropdown(item, false);
    });
  });

  document.addEventListener("click", function (e) {
    dropdowns.forEach(function (item) {
      if (!item.contains(e.target) && !mobileQuery.matches) closeDropdown(item, false);
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var openItem = dropdowns.filter(function (d) { return d.classList.contains("is-open"); })[0];
    if (openItem) { closeDropdown(openItem, true); return; }
    if (nav && nav.classList.contains("is-open")) { setNav(false); navToggle.focus(); }
  });

  /* ---------- Scroll reveal ---------- */
  var revealEls = document.querySelectorAll(".reveal, .reveal-stagger");
  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Projects (rendered from assets/data/projects.json when populated) ---------- */
  var projectList = document.querySelector("[data-projects]");
  if (projectList && window.fetch) {
    var base = projectList.getAttribute("data-projects");
    fetch(base, { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (projects) {
        if (!Array.isArray(projects) || !projects.length) return;
        var empty = document.querySelector("[data-projects-empty]");
        var frag = document.createDocumentFragment();
        projects.forEach(function (p) { frag.appendChild(renderProject(p)); });
        projectList.appendChild(frag);
        projectList.hidden = false;
        if (empty) empty.hidden = true;
      })
      .catch(function () { /* keep the default message */ });
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function renderProject(p) {
    var card = el("article", "project-card");
    if (p.image) {
      var img = el("img");
      img.src = p.image;
      img.alt = p.imageAlt || "";
      img.loading = "lazy";
      img.decoding = "async";
      img.width = 800; img.height = 500;
      card.appendChild(img);
    }
    var body = el("div", "pc-body");
    if (p.status) body.appendChild(el("span", "pc-status", p.status));
    body.appendChild(el("h3", null, p.name || "Project"));
    var dl = el("dl");
    [["Location", p.location], ["Capacity", p.capacity], ["Scope", p.scope]].forEach(function (row) {
      if (!row[1]) return;
      dl.appendChild(el("dt", null, row[0]));
      dl.appendChild(el("dd", null, row[1]));
    });
    body.appendChild(dl);
    if (Array.isArray(p.services) && p.services.length) {
      var ul = el("ul", "pc-services");
      ul.setAttribute("aria-label", "Services provided");
      p.services.forEach(function (s) { ul.appendChild(el("li", null, s)); });
      body.appendChild(ul);
    }
    card.appendChild(body);
    return card;
  }
})();
