#!/usr/bin/env node
// Static site builder for N Global Renewable Ltd (no dependencies).
//
//   node scripts/build.mjs
//
// Reads page bodies from src/pages/**.html and service data from
// src/data/services.mjs, wraps them in the shared layout (head, header, CTA,
// footer) and writes the finished HTML pages to the repository root, plus
// sitemap.xml, robots.txt and site.webmanifest.
//
// Page sources start with a metadata comment, e.g.
//   <!--meta {"title": "...", "description": "...", "nav": "about"} -->

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "./site.config.mjs";
import { services } from "../src/data/services.mjs";
import { icon } from "./icons.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, "src", "pages");
const SITE_URL = config.siteUrl.endsWith("/") ? config.siteUrl : config.siteUrl + "/";
const BASE_PATH = new URL(SITE_URL).pathname; // e.g. "/repo-name/" or "/"
const C = config.company;
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ------------------------------------------------------------------ helpers

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : [];
  });
}

function parse(file) {
  const raw = readFileSync(file, "utf8");
  const m = raw.match(/^<!--meta\s+([\s\S]*?)-->\s*/);
  if (!m) throw new Error(`Missing <!--meta {...}--> header in ${file}`);
  return { meta: JSON.parse(m[1]), body: raw.slice(m[0].length) };
}

const pageUrl = (path) => SITE_URL + (path === "index.html" ? "" : path);
const imgUrl = (name) => SITE_URL + "assets/images/" + name;

function formOrigin() {
  try { return config.formEndpoint ? new URL(config.formEndpoint).origin : ""; } catch { return ""; }
}

// ------------------------------------------------------------------ partials

function logo(r, cls, sizes) {
  const set = (ext) => [320, 480, 640, 960].map((w) => `${r}assets/logos/n-global-renewable-logo-${w}.${ext} ${w}w`).join(", ");
  return `<picture>
          <source type="image/webp" srcset="${set("webp")}" sizes="${sizes}">
          <img class="${cls}" src="${r}assets/logos/n-global-renewable-logo-480.png" srcset="${set("png")}" sizes="${sizes}" width="1945" height="481" alt="N Global Renewable Ltd — Building the Future of Sustainable Energy">
        </picture>`;
}

function header(r, meta) {
  const cur = (key) => (meta.nav === key ? ' aria-current="page"' : "");
  const svcCurrent = meta.nav === "services" ? " is-current" : "";
  const homeHref = BASE_PATH === "/" ? "/" : r + "index.html";
  const items = services.map((s) => `
              <li><a href="${r}services/${s.slug}.html"${meta.slug === s.slug ? ' aria-current="page"' : ""}><span class="dd-icon">${icon(s.icon)}</span><span>${esc(s.title)}<small>${esc(s.dropdown)}</small></span></a></li>`).join("");
  return `<a class="skip-link" href="#main">Skip to main content</a>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand" href="${homeHref}" aria-label="N Global Renewable Ltd — home">
        ${logo(r, "brand-logo", "(max-width: 480px) 180px, (max-width: 1240px) 230px, 275px")}
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="primary-nav" aria-label="Open menu">
        ${icon("menu", "icon-menu")}${icon("close", "icon-close")}
      </button>
      <nav class="primary-nav" id="primary-nav" aria-label="Main">
        <ul class="nav-list">
          <li><a class="nav-link" href="${homeHref}"${cur("home")}>Home</a></li>
          <li><a class="nav-link" href="${r}about.html"${cur("about")}>About Us</a></li>
          <li class="has-dropdown">
            <button class="nav-dropdown-toggle${svcCurrent}" type="button" aria-expanded="false" aria-controls="services-menu">Our Services ${icon("chevron")}</button>
            <ul class="dropdown" id="services-menu">${items}
              <li class="dd-all"><a href="${r}services.html"${meta.slug === "services" ? ' aria-current="page"' : ""}>View all services ${icon("arrow")}</a></li>
            </ul>
          </li>
          <li><a class="nav-link" href="${r}health-safety-quality.html"${cur("hsq")}>Health, Safety &amp; Quality</a></li>
          <li><a class="nav-link" href="${r}partnerships.html"${cur("partnerships")}>Industry Partnerships</a></li>
          <li><a class="nav-link" href="${r}contact.html"${cur("contact")}>Contact Us</a></li>
        </ul>
        <a class="btn btn--primary btn--sm header-cta" href="${r}contact.html#callback">${icon("clock")} Request a Callback</a>
      </nav>
    </div>
  </header>`;
}

function cta(r) {
  return `<section class="cta-band" aria-labelledby="cta-heading">
      <div class="container cta-inner reveal">
        <div>
          <p class="eyebrow">Discuss your project</p>
          <h2 id="cta-heading">Let's Build Your Solar Project Together.</h2>
          <p>Discuss your solar construction requirements with our team.</p>
        </div>
        <div class="cta-actions">
          <a class="btn btn--primary" href="${r}contact.html#enquiry">Discuss Your Project ${icon("arrow")}</a>
          <a class="btn btn--ghost-light" href="${C.phoneHref}">${icon("phone")} Call Us Today</a>
        </div>
      </div>
    </section>`;
}

function footer(r) {
  const svc = services.map((s) => `<li><a href="${r}services/${s.slug}.html">${esc(s.short)}</a></li>`).join("\n            ");
  const homeHref = BASE_PATH === "/" ? "/" : r + "index.html";
  const social = C.social.length
    ? `<ul class="footer-social" aria-label="Social media">${C.social.map((s) => `<li><a href="${esc(s.url)}" rel="noopener" target="_blank">${esc(s.name)}</a></li>`).join("")}</ul>`
    : "<!-- Verified social media links (e.g. LinkedIn) can be added in scripts/site.config.mjs -->";
  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-top">
        <div>
          <a class="footer-logo" href="${homeHref}" aria-label="N Global Renewable Ltd — home">
            ${logo(r, "", "260px")}
          </a>
          <p class="footer-motto">Building the Future of <span>Sustainable Energy</span></p>
          <p>A UK-based renewable energy construction company focused on utility-scale solar PV projects, with solar piling and foundation installation at the heart of our operations.</p>
          ${social}
        </div>
        <nav aria-label="Quick links">
          <h2>Quick Links</h2>
          <ul>
            <li><a href="${homeHref}">Home</a></li>
            <li><a href="${r}about.html">About Us</a></li>
            <li><a href="${r}services.html">Our Services</a></li>
            <li><a href="${r}health-safety-quality.html">Health, Safety &amp; Quality</a></li>
            <li><a href="${r}partnerships.html">Industry Partnerships</a></li>
            <li><a href="${r}contact.html">Contact Us</a></li>
          </ul>
        </nav>
        <nav aria-label="Our services">
          <h2>Our Services</h2>
          <ul>
            ${svc}
          </ul>
        </nav>
        <div>
          <h2>Contact</h2>
          <address>
            ${C.name}<br>
            ${C.address.lines.join("<br>\n            ")}<br>
            ${C.address.countryName}
          </address>
          <a class="footer-phone" href="${C.phoneHref}">${icon("phone")} ${C.phoneDisplay}</a>
          <a class="footer-email" href="mailto:${C.email}">${icon("mail")} ${C.email}</a>
        </div>
      </div>
      <div class="footer-bottom">
        <p>&copy; <span data-year>${new Date().getFullYear()}</span> ${C.name}. All Rights Reserved.</p>
        <ul aria-label="Legal">
          <li><a href="${r}privacy-policy.html">Privacy Policy</a></li>
          <li><a href="${r}privacy-policy.html#cookies">Cookie Policy</a></li>
          <li><a href="${r}terms-of-use.html">Website Terms of Use</a></li>
        </ul>
      </div>
      <p class="footer-note">Images on this website are illustrative and do not depict completed N Global Renewable Ltd projects.</p>
    </div>
  </footer>`;
}

function orgSchema() {
  return {
    "@context": "https://schema.org",
    "@type": "GeneralContractor",
    "@id": SITE_URL + "#organization",
    name: C.name,
    slogan: C.motto,
    url: SITE_URL,
    logo: SITE_URL + "assets/logos/n-global-renewable-logo-640.png",
    image: imgUrl("og-n-global-renewable.jpg"),
    telephone: C.phoneE164,
    email: C.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: C.address.street,
      addressLocality: C.address.locality,
      addressRegion: C.address.region,
      postalCode: C.address.postcode,
      addressCountry: C.address.country,
    },
    areaServed: { "@type": "Country", name: "United Kingdom" },
    knowsAbout: [
      "Solar piling", "Solar farm foundation installation", "Solar farm surveying and setting-out",
      "Utility-scale solar construction", "Solar farm civil engineering", "Solar mechanical installation",
      "Solar farm electrical installation support",
    ],
    ...(C.social.length ? { sameAs: C.social.map((s) => s.url) } : {}),
  };
}

function head(r, meta, path) {
  const title = esc(meta.title);
  const desc = esc(meta.description);
  const url = pageUrl(meta.redirect || path);
  const ogImage = imgUrl("og-n-global-renewable.jpg");
  const fo = formOrigin();
  const csp = [
    "default-src 'self'",
    "img-src 'self' data:",
    "style-src 'self'",
    "script-src 'self'",
    "font-src 'self'",
    `connect-src 'self'${fo ? " " + fo : ""}`,
    `form-action 'self'${fo ? " " + fo : ""}`,
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
  const schemas = [];
  if (meta.orgSchema) schemas.push(orgSchema());
  if (meta.serviceSchema) schemas.push(meta.serviceSchema);
  const ld = schemas.map((s) => `\n  <script type="application/ld+json">${JSON.stringify(s)}</script>`).join("");
  // Responsive preload (imagesrcset paths are relative to the site root)
  const preloadSet = meta.preloadSrcset
    ? ` type="image/webp" imagesrcset="${meta.preloadSrcset.split(", ").map((x) => r + x).join(", ")}" imagesizes="${meta.preloadSizes || "100vw"}"`
    : "";
  const preload = meta.preloadImage ? `\n  <link rel="preload" as="image" href="${r}assets/images/${meta.preloadImage}"${preloadSet}${meta.preloadMobileImage ? ' media="(min-width: 601px)"' : ""}>` : "";
  const mobilePreload = meta.preloadMobileImage
    ? `\n  <link rel="preload" as="image" href="${r}assets/images/${meta.preloadMobileImage}" type="image/webp" imagesrcset="${meta.preloadMobileSrcset.split(", ").map((x) => r + x).join(", ")}" imagesizes="100vw" media="(max-width: 600px)">`
    : "";
  const scripts = (meta.scripts || []).map((s) => `\n  <script src="${r}assets/js/${s}" defer></script>`).join("");
  return `<!doctype html>
<html lang="en-GB" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="theme-color" content="#0B254B">
  <meta name="format-detection" content="telephone=no">${meta.noindex ? '\n  <meta name="robots" content="noindex, follow">' : ""}${meta.redirect ? `\n  <meta http-equiv="refresh" content="0; url=${esc(r + meta.redirect)}">` : ""}
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${C.name}">
  <meta property="og:locale" content="en_GB">
  <meta property="og:title" content="${esc(meta.ogTitle || meta.title)}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${ogImage}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="N Global Renewable Ltd logo — Building the Future of Sustainable Energy">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(meta.ogTitle || meta.title)}">
  <meta name="twitter:description" content="${desc}">
  <meta name="twitter:image" content="${ogImage}">
  <link rel="icon" href="${r}favicon.ico" sizes="any">
  <link rel="icon" type="image/png" sizes="32x32" href="${r}assets/logos/favicon-32.png">
  <link rel="apple-touch-icon" href="${r}assets/logos/favicon-180.png">
  <link rel="manifest" href="${r}site.webmanifest">
  <link rel="preload" href="${r}assets/fonts/manrope-latin-variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="preload" href="${r}assets/fonts/inter-latin-variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${r}assets/css/styles.css">${preload}${mobilePreload}
  <script src="${r}assets/js/main.js" defer></script>${scripts}${ld}
</head>`;
}

// ------------------------------------------------------------------ components shared by pages

// Responsive photo for a service (3:2 WebP, with a 768px version for cards / small screens)
function servicePhoto(r, s, { alt = s.imageAlt, sizes = "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px", lazy = true, cls = "" } = {}) {
  const base = `${r}assets/images/${s.image}`;
  return `<img${cls ? ` class="${cls}"` : ""} src="${base}-768.webp" srcset="${base}-768.webp 768w, ${base}.webp 1536w" sizes="${sizes}" alt="${esc(alt)}" width="1536" height="1024"${lazy ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;
}

function serviceCards(r, list = services, headingLevel = "h3", homepage = false) {
  return list.map((s) => `
        <article class="service-card${s.core ? " service-card--core" : ""}">
          <div class="card-media">
            ${s.core ? `<span class="badge-core">${icon("star")} Core Service</span>` : ""}
            <div class="card-img">${servicePhoto(r, s, { cls: s.imageFocus || "" })}</div>
            <span class="card-icon">${icon(s.icon)}</span>
          </div>
          <div class="card-body">
            <p class="card-category">${esc(s.category)}</p>
            <${headingLevel}><a href="${r}services/${s.slug}.html">${esc(s.title)}</a></${headingLevel}>
            <p>${esc(homepage && s.slug === "solar-piling" ? "We plan solar piling and foundation installation around the project programme, with precise pile positioning, alignment and verticality checks to support a timely handover to the next construction stage." : s.card)}</p>
            <span class="link-arrow" aria-hidden="true">Learn More ${icon("arrow")}</span>
          </div>
        </article>`).join("");
}

function servicesCta(r, service = null) {
  const href = service ? `${r}contact.html?service=${encodeURIComponent(service.slug)}#enquiry` : `${r}contact.html#enquiry`;
  const label = service?.core ? "Discuss piling and foundations" : "Discuss Your Project";
  return `<div class="services-cta reveal">
        <div class="services-cta-text">
          <h3>Let's Build Your Next Solar Project Together</h3>
          <p>From the first survey marker to the final installation, explore how N Global Renewable Ltd can support your utility-scale solar construction requirements.</p>
        </div>
        <div class="services-cta-actions">
          <a class="btn btn--primary" href="${href}">${label} ${icon("arrow")}</a>
          <a class="btn btn--ghost-light" href="${C.phoneHref}">${icon("phone")} Call ${C.phoneDisplay}</a>
        </div>
      </div>`;
}

function workflow(r) {
  const steps = services.map((s) => `
          <li>
            <span class="wf-node">${icon(s.icon)}<span class="wf-num">${s.num}</span></span>
            <div>
              <h3><a href="${r}services/${s.slug}.html">${esc(s.short === "LV & MV Electrical Installation" ? "Electrical Installation" : s.short)}</a></h3>
              <p>${esc(s.workflow)}</p>
            </div>
          </li>`).join("");
  return `<ol class="workflow reveal-stagger" aria-label="Illustrative construction workflow">${steps}
          <li class="wf-final">
            <span class="wf-node">${icon("clipboard")}<span class="wf-num">${icon("check")}</span></span>
            <div>
              <h3>Inspection &amp; Handover</h3>
              <p>Inspection records, documentation and handover support.</p>
            </div>
          </li>
        </ol>`;
}

// Homepage construction journey: six stages, each a numbered circle, a 3:2 photo and a short title
function deliveryTimeline(r) {
  const stages = services.map((s) => ({
    title: s.short === "LV & MV Electrical Installation" ? "Electrical Installation" : s.short,
    href: `${r}services/${s.slug}.html`,
    img: `${r}assets/images/${s.image}-768.webp`,
    alt: s.imageAlt,
    focus: s.imageFocus || "",
    core: s.core,
  }));
  stages.push({
    title: "Inspection & Handover",
    img: `${r}assets/images/inspection-handover-768.webp`,
    alt: "Two site personnel in hard hats and high-visibility clothing reviewing inspection documentation beside solar farm electrical equipment",
  });
  const items = stages.map((st, i) => {
    const inner = `
              <span class="timeline-media">
                <img${st.focus ? ` class="${st.focus}"` : ""} src="${st.img}" alt="${esc(st.alt)}" width="768" height="512" loading="lazy" decoding="async">
                ${st.core ? '<span class="timeline-badge">Core specialism</span>' : ""}
              </span>
              <h3 class="timeline-title">${esc(st.title)}</h3>`;
    return `
          <li class="timeline-step">
            <span class="timeline-num" aria-hidden="true">${String(i + 1).padStart(2, "0")}</span>
            ${st.href ? `<a class="timeline-card" href="${st.href}">${inner}
            </a>` : `<div class="timeline-card">${inner}
            </div>`}
          </li>`;
  }).join("");
  return `<ol class="timeline reveal-stagger" aria-label="Illustrative construction workflow">${items}
        </ol>`;
}

function servicePage(s, i) {
  const r = BASE_PATH === "/" ? "/" : "../";
  const homeHref = BASE_PATH === "/" ? "/" : r + "index.html";
  const prev = services[(i - 1 + services.length) % services.length];
  const next = services[(i + 1) % services.length];
  const meta = {
    title: s.seoTitle,
    description: s.description,
    nav: "services",
    slug: s.slug,
    cta: false, // the related-services section ends with its own call-to-action panel
    serviceSchema: {
      "@context": "https://schema.org",
      "@type": "Service",
      name: s.title,
      serviceType: s.title,
      description: s.description,
      areaServed: { "@type": "Country", name: "United Kingdom" },
      provider: { "@type": "GeneralContractor", "@id": SITE_URL + "#organization", name: C.name, telephone: C.phoneE164, url: SITE_URL },
      url: pageUrl(`services/${s.slug}.html`),
    },
  };
  const scopeList = (items) => `<ul class="scope-list reveal-stagger">${items.map((x) => `<li>${icon("check")}<span>${esc(x)}</span></li>`).join("")}</ul>`;
  const scope = s.slug === "civil-groundworks"
    ? [["Route Preparation", [s.scope[1], s.scope[5]]], ["Trenching", [s.scope[0], s.scope[2]]], ["Reinstatement", [s.scope[3], s.scope[4]]]]
      .map(([heading, items]) => `<h3>${heading}</h3>${scopeList(items)}`).join("")
    : scopeList(s.scope);
  const quality = s.quality.map((x) => `<li>${icon("check")}<span>${esc(x)}</span></li>`).join("\n            ");
  const related = s.related.map((slug) => services.find((o) => o.slug === slug));
  const side = services.map((o) => `<li><a href="${r}services/${o.slug}.html"${o.slug === s.slug ? ' aria-current="page"' : ""}>${esc(o.title)} ${icon("arrow")}</a></li>`).join("\n                ");
  const enquiryHref = `${r}contact.html?service=${encodeURIComponent(s.slug)}#enquiry`;
  const enquiryLabel = s.core ? "Discuss piling and foundations" : "Discuss this service";
  const body = `
  <section class="page-hero service-detail-hero service-detail-hero--${esc(s.slug)}">
    <div class="hero-media">${servicePhoto(r, s, { sizes: "100vw", lazy: false, cls: s.imageFocus || "" })}</div>
    <div class="container">
      <div class="page-hero-inner">
        <nav class="breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li><a href="${homeHref}">Home</a></li>
            <li><a href="${r}services.html">Our Services</a></li>
            <li><span aria-current="page">${esc(s.short)}</span></li>
          </ol>
        </nav>
        <p class="eyebrow">${esc(s.category)}${s.core ? " · Core Service" : ""}</p>
        <h1>${esc(s.title)}</h1>
        <p class="tagline">${esc(s.tagline)}</p>
        <p>${esc(s.intro)}</p>
        <a class="btn btn--primary service-hero-enquiry" href="${enquiryHref}">${enquiryLabel} ${icon("arrow")}</a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container service-layout">
      <div class="service-main">
        <figure class="service-figure reveal">
          ${servicePhoto(r, s, { sizes: "(max-width: 960px) 100vw, 800px" })}
        </figure>

        <div class="service-block reveal">
          <h2>What the work includes</h2>
          <p>${esc(s.why)}</p>
        </div>

        <div class="service-block">
          <h2 class="reveal">Planned Scope of Works</h2>
          <p class="reveal">${esc(s.listHeading)}</p>
          ${scope}
        </div>

        <div class="service-block reveal">
          <h2>Construction Quality &amp; Safety Commitments</h2>
          <ul class="check-list">
            ${quality}
          </ul>
        </div>

        <div class="service-block reveal">
          <h2>Delivery &amp; Subcontractor Arrangements</h2>
          <div class="callout${s.core ? "" : " callout--navy"}">${icon(s.core ? "star" : "layers")}<p>${esc(s.delivery)}</p></div>
        </div>

        <nav class="pager" aria-label="More services">
          <a href="${r}services/${prev.slug}.html"><small>Previous service</small>${esc(prev.title)}</a>
          <a class="next" href="${r}services/${next.slug}.html"><small>Next service</small>${esc(next.title)}</a>
        </nav>
      </div>
      <aside class="side-card" aria-label="Service enquiries">
        <div class="side-box">
          <h2>Discuss this service</h2>
          <p>Planning a utility-scale solar project? Talk to us about how we can support your programme.</p>
          <a class="btn btn--primary" href="${enquiryHref}">${enquiryLabel} ${icon("arrow")}</a>
          <a class="btn btn--ghost-light" href="${C.phoneHref}">${icon("phone")} ${C.phoneDisplay}</a>
        </div>
        <div class="side-box side-box--light">
          <h2>Our Services</h2>
          <ul class="side-nav">
                ${side}
          </ul>
        </div>
      </aside>
    </div>
  </section>

  <section class="section section--alt related-services" aria-labelledby="related-heading">
    <div class="container">
      <div class="section-head reveal">
        <p class="eyebrow">Related Services</p>
        <h2 id="related-heading">Coordinated Across Construction Disciplines</h2>
        <p>Explore related services for utility-scale solar projects.</p>
      </div>
      <div class="service-grid service-grid--related reveal-stagger">${serviceCards(r, related)}
      </div>
      ${servicesCta(r, s)}
    </div>
  </section>
`;
  return { meta, body, path: `services/${s.slug}.html` };
}

// ------------------------------------------------------------------ build

function render({ meta, body, path }) {
  const depth = path.split("/").length - 1;
  // 404.html is served from arbitrary URLs, so it uses absolute paths.
  const r = BASE_PATH === "/" ? "/" : (meta.absolutePaths ? BASE_PATH : "../".repeat(depth));
  const homeHref = BASE_PATH === "/" ? "/" : r + "index.html";
  let html = body
    .replaceAll("{{root}}", r)
    .replaceAll("{{homeHref}}", homeHref)
    .replaceAll("{{phone}}", C.phoneDisplay)
    .replaceAll("{{phoneHref}}", C.phoneHref)
    .replaceAll("{{email}}", C.email)
    .replaceAll("{{emailHref}}", `mailto:${C.email}`)
    .replaceAll("{{formEndpoint}}", esc(config.formEndpoint))
    .replaceAll("{{formEnabled}}", String(config.formEnabled))
    .replaceAll("{{serviceCards}}", path === "index.html"
      ? serviceCards(r, [services.find((s) => s.slug === "solar-piling"), ...services.filter((s) => s.slug !== "solar-piling")], "h3", true)
      : path === "services.html"
        ? serviceCards(r, [services.find((s) => s.slug === "solar-piling"), ...services.filter((s) => s.slug !== "solar-piling")])
        : serviceCards(r))
    .replaceAll("{{servicesCta}}", servicesCta(r))
    .replaceAll("{{workflow}}", workflow(r))
    .replaceAll("{{deliveryTimeline}}", deliveryTimeline(r))
    .replaceAll("{{address}}", C.address.lines.join("<br>"))
    .replace(/\{\{icon:([a-z0-9-]+)\}\}/g, (_, n) => icon(n));
  const left = html.match(/\{\{[^}]+\}\}/);
  if (left) throw new Error(`Unresolved token ${left[0]} in ${path}`);
  const out = `${head(r, meta, path)}
<body>
  ${header(r, meta)}
  <main id="main">
${html}
  ${meta.cta === false ? "" : cta(r)}
  </main>
  ${footer(r)}
</body>
</html>
`;
  const dest = join(ROOT, path);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, out);
  return path;
}

const pages = walk(SRC).map((file) => {
  const { meta, body } = parse(file);
  return { meta, body, path: relative(SRC, file).split("\\").join(posix.sep) };
});
services.forEach((s, i) => pages.push(servicePage(s, i)));

const built = pages.map(render);

// sitemap.xml
const today = new Date().toISOString().slice(0, 10);
const urls = pages
  .filter((p) => !p.meta.noindex)
  .map((p) => `  <url><loc>${pageUrl(p.path)}</loc><lastmod>${today}</lastmod></url>`)
  .join("\n");
writeFileSync(join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);

// robots.txt
writeFileSync(join(ROOT, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);

// web manifest
writeFileSync(join(ROOT, "site.webmanifest"), JSON.stringify({
  name: C.name,
  short_name: "N Global Renewable",
  start_url: "./index.html",
  display: "browser",
  background_color: "#ffffff",
  theme_color: "#0B254B",
  icons: [
    { src: "assets/logos/favicon-192.png", sizes: "192x192", type: "image/png" },
    { src: "assets/logos/favicon-512.png", sizes: "512x512", type: "image/png" },
  ],
}, null, 2) + "\n");

console.log(`Built ${built.length} pages for ${SITE_URL}\n  ` + built.join("\n  "));
