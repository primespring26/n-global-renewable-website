#!/usr/bin/env node
// Automated QA for the built site using headless Chrome via the DevTools protocol
// (no npm dependencies). Serve the site first, e.g.:
//   python -m http.server 8765 --bind 127.0.0.1
//   node scripts/check-site.mjs [baseUrl] [screenshotDir]
//
// Checks every page at mobile / tablet / desktop widths for horizontal overflow,
// broken internal links and assets, missing alt text and title/description,
// and tests the mobile menu, services dropdown and enquiry form behaviour.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { tmpdir } from "node:os";

const BASE = (process.argv[2] || "http://127.0.0.1:8765/").replace(/\/?$/, "/");
const SHOTS = process.argv[3] || "";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].find((p) => p && existsSync(p));
if (!CHROME) { console.error("Chrome/Edge not found; set CHROME_PATH"); process.exit(2); }

const pages = [
  ...readdirSync(ROOT).filter((f) => f.endsWith(".html")),
  ...readdirSync(join(ROOT, "services")).filter((f) => f.endsWith(".html")).map((f) => "services/" + f),
];
const widths = [
  { name: "mobile-narrow", w: 320, h: 812, mobile: true },
  { name: "mobile", w: 375, h: 812, mobile: true },
  { name: "mobile-390", w: 390, h: 844, mobile: true },
  { name: "mobile-430", w: 430, h: 932, mobile: true },
  { name: "breakpoint-599", w: 599, h: 900, mobile: true },
  { name: "breakpoint-600", w: 600, h: 900, mobile: true },
  { name: "breakpoint-601", w: 601, h: 900, mobile: true },
  { name: "tablet", w: 768, h: 1024, mobile: true },
  { name: "laptop", w: 1024, h: 768, mobile: false },
  { name: "desktop", w: 1440, h: 900, mobile: false },
  { name: "wide", w: 1920, h: 1080, mobile: false },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profile = join(tmpdir(), "ngr-chrome-" + Date.now());
const chrome = spawn(CHROME, ["--headless=new", "--disable-gpu", "--remote-debugging-port=9333", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });

let ws, id = 0;
const pending = new Map();
const events = [];
function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const i = ++id;
    pending.set(i, { resolve, reject });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
}
async function evaluate(expr) {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
}
async function load(url) {
  events.length = 0;
  await send("Page.navigate", { url });
  for (let t = 0; t < 100; t++) {
    await sleep(100);
    if (await evaluate("document.readyState").catch(() => "") === "complete") break;
  }
  await sleep(250);
}

const problems = [];
const fail = (msg) => { problems.push(msg); console.log("  ✗ " + msg); };

async function main() {
  let target;
  for (let t = 0; t < 50 && !target; t++) {
    await sleep(200);
    try { target = (await (await fetch("http://127.0.0.1:9333/json")).json()).find((x) => x.type === "page"); } catch {}
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r));
  ws.addEventListener("message", (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.reject(new Error(d.error.message)) : p.resolve(d.result); }
    else if (d.method) events.push(d);
  });
  await send("Page.enable"); await send("Runtime.enable"); await send("Network.enable"); await send("Log.enable");
  if (SHOTS) mkdirSync(SHOTS, { recursive: true });

  const checkedLinks = new Map();
  for (const page of pages) {
    console.log(page);
    for (const v of widths) {
      await send("Emulation.setDeviceMetricsOverride", { width: v.w, height: v.h, deviceScaleFactor: 1, mobile: v.mobile });
      await load(BASE + page);
      // Console errors / failed requests (404 page itself is expected to be a 404 only when routed)
      for (const e of events) {
        if (e.method === "Runtime.exceptionThrown") fail(`${page} [${v.name}] JS error: ${e.params.exceptionDetails.exception?.description}`);
        if (e.method === "Log.entryAdded" && e.params.entry.level === "error" && !/favicon/.test(e.params.entry.text)) fail(`${page} [${v.name}] console: ${e.params.entry.text} ${e.params.entry.url || ""}`);
        if (e.method === "Network.responseReceived" && e.params.response.status >= 400) fail(`${page} [${v.name}] HTTP ${e.params.response.status}: ${e.params.response.url}`);
      }
      const over = await evaluate(`(() => {
        const W = document.documentElement.clientWidth; const bad = [];
        document.querySelectorAll('body *').forEach(el => {
          const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
          if (r.width && r.right > W + 1 && cs.position !== 'fixed' && !(el instanceof SVGElement && el.ownerSVGElement) && !el.closest('.hero-media,.primary-nav,.cta-band,.visually-hidden,.dropdown,.card-img') && cs.visibility !== 'hidden') bad.push(el.tagName + '.' + el.className + ' ' + Math.round(r.right));
        });
        return { sw: document.documentElement.scrollWidth, W, bad: bad.slice(0, 5) };
      })()`);
      if (over.sw > over.W || over.bad.length) fail(`${page} [${v.name}] horizontal overflow: scrollWidth ${over.sw} > ${over.W} ${over.bad.join(" | ")}`);
      if (SHOTS) {
        await evaluate("document.querySelectorAll('.reveal,.reveal-stagger').forEach(e=>e.classList.add('is-visible'))");
        await sleep(900);
        const h = await evaluate("document.documentElement.scrollHeight");
        await send("Emulation.setDeviceMetricsOverride", { width: v.w, height: Math.min(h, 16000), deviceScaleFactor: 1, mobile: v.mobile });
        await sleep(300);
        const shot = await send("Page.captureScreenshot", { format: "png" });
        writeFileSync(join(SHOTS, `${page.replace(/\//g, "_").replace(".html", "")}-${v.name}.png`), Buffer.from(shot.data, "base64"));
      }
    }
    // Static checks (desktop)
    const info = await evaluate(`(() => ({
      title: document.title, desc: document.querySelector('meta[name=description]')?.content || '',
      h1: document.querySelectorAll('h1').length,
      noAlt: [...document.images].filter(i => !i.hasAttribute('alt')).map(i => i.src),
      brokenImgs: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
      links: [...document.querySelectorAll('a[href]')].map(a => a.href),
      tel: [...document.querySelectorAll('a[href^="tel:"]')].map(a => a.getAttribute('href')),
      year: document.querySelector('[data-year]')?.textContent,
      imageLabels: document.querySelectorAll('.image-note, .media-caption, .card-caption, .service-figure figcaption, .hseq-mobile-image-note').length,
      ids: (() => { const s = new Set(), d = []; document.querySelectorAll('[id]').forEach(e => s.has(e.id) ? d.push(e.id) : s.add(e.id)); return d; })(),
    }))()`);
    if (!info.title || !info.desc) fail(`${page}: missing title/description`);
    if (info.h1 !== 1) fail(`${page}: ${info.h1} <h1> elements`);
    info.noAlt.forEach((s) => fail(`${page}: image without alt ${s}`));
    info.brokenImgs.forEach((s) => fail(`${page}: broken image ${s}`));
    info.ids.forEach((s) => fail(`${page}: duplicate id ${s}`));
    if (info.imageLabels) fail(`${page}: ${info.imageLabels} image labels remain`);
    info.tel.forEach((t) => t !== "tel:+447708548590" && fail(`${page}: unexpected tel link ${t}`));
    if (info.year !== String(new Date().getFullYear())) fail(`${page}: copyright year ${info.year}`);
    for (const href of info.links) {
      const u = new URL(href);
      if (!href.startsWith(BASE) || checkedLinks.has(u.origin + u.pathname)) continue;
      let status = 0, html = "";
      try { const res = await fetch(u.origin + u.pathname); status = res.status; html = await res.text(); } catch {}
      checkedLinks.set(u.origin + u.pathname, status);
      if (status !== 200) fail(`${page}: broken link ${href} (${status})`);
      if (u.hash.length > 1 && status === 200 && !html.includes(`id="${u.hash.slice(1)}"`)) fail(`${page}: missing anchor ${href}`);
    }
  }

  // ---- Interaction tests
  console.log("interaction tests");
  const projectsMarkup = await (await fetch(BASE + "projects.html")).text();
  if (!/<meta name="robots" content="noindex, follow">/.test(projectsMarkup) ||
      !/<meta http-equiv="refresh" content="0; url=partnerships\.html">/.test(projectsMarkup))
    fail("legacy Projects page must remain noindex and redirect to Industry Partnerships");
  else console.log("  ✓ legacy Projects redirect remains noindex");

  let enlargedTextPassed = true;
  for (const width of [320, 768, 1440]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
    for (const page of pages) {
      await load(BASE + page);
      const layout = await evaluate(`(() => {
        document.documentElement.style.fontSize = '200%';
        document.querySelectorAll('.reveal,.reveal-stagger').forEach(e => e.classList.add('is-visible'));
        const root = document.documentElement;
        return { width: root.clientWidth, scrollWidth: root.scrollWidth };
      })()`);
      if (layout.scrollWidth > layout.width) {
        enlargedTextPassed = false;
        fail(`${page} [${width}, 200% text] horizontal overflow: ` + JSON.stringify(layout));
      }
    }
  }
  if (enlargedTextPassed) console.log("  ✓ all pages reflow at 200% text across mobile, tablet and desktop");

  let heroPassed = true;
  for (const width of [320, 375, 390, 430]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 812, deviceScaleFactor: 1, mobile: true });
    await load(BASE + "index.html");
    await sleep(900);
    const hero = await evaluate(`(() => {
      const hero = document.querySelector('.hero'), image = hero.querySelector('.hero-media');
      const content = hero.querySelector('.hero-content'), buttons = [...content.querySelectorAll('.btn')];
      const strip = document.querySelector('.feature-strip'), items = [...strip.querySelectorAll('li')];
      const rect = e => e.getBoundingClientRect();
      const photo = rect(image), first = rect(buttons[0]), second = rect(buttons[1]);
      return {
        label: content.querySelector('.eyebrow').innerText.trim(),
        description: content.querySelector('.hero-desc-mobile').innerText.trim(),
        imageLoaded: image.querySelector('img').naturalWidth > 0,
        aspect: photo.width / photo.height,
        imageAfterContent: photo.top >= rect(content).bottom,
        imageInViewport: photo.top < innerHeight,
        stripAfterImage: rect(strip).top >= photo.bottom - 1,
        columns: items.filter(item => Math.abs(rect(item).top - rect(items[0]).top) < 1).length,
        buttons: buttons.map(b => ({ href: b.getAttribute('href'), height: rect(b).height })),
        stacked: second.top > first.bottom && Math.abs(first.width - second.width) < 1,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    })()`);
    if (hero.label !== "UK SOLAR CONSTRUCTION" ||
        hero.description !== "Solar piling, foundations and coordinated construction support for utility-scale solar projects across the UK." ||
        !hero.imageLoaded || Math.abs(hero.aspect - 16 / 9) > .01 || !hero.imageAfterContent || !hero.imageInViewport ||
        !hero.stripAfterImage || hero.columns !== (width < 350 ? 1 : 2) ||
        hero.buttons.length !== 2 || hero.buttons[0].href !== "contact.html#enquiry" ||
        hero.buttons[1].href !== "services.html" || hero.buttons.some(b => b.height < 44) ||
        !hero.stacked || hero.overflow) {
      heroPassed = false;
      fail(`mobile homepage hero [${width}]: ` + JSON.stringify(hero));
    }
  }
  if (heroPassed) console.log("  ✓ mobile homepage hero: copy, image, buttons and strengths at 320–430px");

  const editorialHeroes = [
    { page: "health-safety-quality.html", name: "hseq", breadcrumb: "Health, Safety & Quality", label: "OUR HSEQ COMMITMENT", heading: "Built on Safety. Driven by Quality.", copy: "We aim to protect people, safeguard the environment and uphold quality across solar construction.", desktopImage: "hseq-hero-" },
    { page: "partnerships.html", name: "partnerships", breadcrumb: "Industry Partnerships", label: "INDUSTRY PARTNERSHIPS", heading: "Building Partnerships. Powering the Future.", copy: "We welcome conversations with EPC contractors, developers and specialists working on UK solar projects.", desktopImage: "partnerships-hero-" },
    { page: "contact.html", name: "contact", breadcrumb: "Contact Us", label: "LET'S CONNECT", heading: "Your Project. Our Shared Ambition.", copy: "Talk to us about your next utility-scale solar construction project.", desktopImage: "contact-hero-consultation-" },
  ];
  let editorialHeroesPassed = true;
  for (const spec of editorialHeroes) {
    for (const width of [320, 375, 390, 430, 599, 600, 601, 768, 1440]) {
      await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 600 });
      await load(BASE + spec.page);
      const hero = await evaluate(`(() => {
        const hero = document.querySelector('.${spec.name}-hero'), media = hero.querySelector('.hero-media'), img = media.querySelector('img');
        const photo = img.getBoundingClientRect(), description = [...hero.querySelectorAll('.page-hero-inner > p')].filter(p => getComputedStyle(p).display !== 'none').pop();
        const copy = description.getBoundingClientRect();
        return {
          breadcrumb: hero.querySelector('.breadcrumb').innerText.trim().replace(/\\s+/g, ' '),
          label: hero.querySelector('.eyebrow').innerText.trim(),
          heading: hero.querySelector('h1').innerText.trim().replace(/\\s+/g, ' '),
          description: description.innerText.trim(),
          photoLoaded: img.naturalWidth > 0,
          src: new URL(img.currentSrc).pathname.split('/').pop(),
          aspect: photo.width / photo.height,
          photoGap: photo.top - copy.bottom,
          split: getComputedStyle(media).position === 'relative' && getComputedStyle(hero, '::before').display === 'none',
          photoCount: media.querySelectorAll('img').length,
          imageLabel: !!hero.querySelector('.hseq-mobile-image-note, .image-note'),
          contactNext: hero.nextElementSibling?.classList.contains('contact-quick'),
          contactLinks: [...(hero.nextElementSibling?.querySelectorAll('a') || [])].map(a => a.getAttribute('href')),
          overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
        };
      })()`);
      const isMobile = width <= 600;
      if (!hero.breadcrumb.includes("Home") || !hero.breadcrumb.includes(spec.breadcrumb) || hero.heading !== spec.heading ||
          !hero.photoLoaded || hero.photoCount !== 1 || hero.imageLabel || hero.overflow ||
          (isMobile && (hero.label !== spec.label || hero.description !== spec.copy ||
            !hero.src.startsWith(spec.name + "-hero-mobile") || Math.abs(hero.aspect - (spec.name === "contact" ? 4 / 3 : 16 / 10)) > .01 ||
            hero.photoGap < 0 || hero.photoGap > 35 || !hero.split)) ||
          (!isMobile && (!hero.src.startsWith(spec.desktopImage) || hero.src.includes("-mobile"))) ||
          (spec.name === "contact" && (!hero.contactNext || !hero.contactLinks.includes("tel:+447708548590") ||
            !hero.contactLinks.includes("mailto:info@nglobalrenewableltd.co.uk") || !hero.contactLinks.includes("#enquiry")))) {
        editorialHeroesPassed = false;
        fail(`${spec.name} hero [${width}]: ` + JSON.stringify(hero));
      }
    }
  }
  if (editorialHeroesPassed) console.log("  ✓ three editorial heroes: compact mobile split, breakpoint and tablet/desktop sources");

  await send("Emulation.setDeviceMetricsOverride", { width: 375, height: 812, deviceScaleFactor: 1, mobile: true });
  await load(BASE + "index.html");
  const menu = await evaluate(`(async () => {
    const t = document.querySelector('.nav-toggle'); const nav = document.getElementById('primary-nav');
    const before = getComputedStyle(nav).visibility; t.click(); await new Promise(r => setTimeout(r, 400));
    const after = getComputedStyle(nav).visibility; const exp = t.getAttribute('aria-expanded');
    const dd = document.querySelector('.nav-dropdown-toggle'); dd.click(); await new Promise(r => setTimeout(r, 100));
    const ddShown = getComputedStyle(document.getElementById('services-menu')).display !== 'none';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    return { before, after, exp, ddShown, closed: !nav.classList.contains('is-open') };
  })()`);
  if (!(menu.before === "hidden" && menu.after === "visible" && menu.exp === "true" && menu.ddShown && menu.closed)) fail("mobile menu: " + JSON.stringify(menu));
  else console.log("  ✓ mobile menu opens, services submenu expands, Escape closes");

  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await load(BASE + "index.html");
  const dd = await evaluate(`(async () => {
    const b = document.querySelector('.nav-dropdown-toggle'); b.focus();
    b.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await new Promise(r => setTimeout(r, 250));
    const vis = getComputedStyle(document.getElementById('services-menu')).visibility;
    const focused = document.activeElement.closest('#services-menu') !== null;
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await new Promise(r => setTimeout(r, 250));
    return { vis, focused, exp: b.getAttribute('aria-expanded'), back: document.activeElement === b, links: document.querySelectorAll('#services-menu a').length };
  })()`);
  if (!(dd.vis === "visible" && dd.focused && dd.exp === "false" && dd.back && dd.links === 6)) fail("desktop dropdown keyboard: " + JSON.stringify(dd));
  else console.log("  ✓ desktop services dropdown: keyboard open, focus, Escape returns focus, 6 links");

  await load(BASE + "health-safety-quality.html");
  let hseqPassed = true;
  for (const [width, columns] of [[1440, 3], [768, 2], [375, 1]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 1, mobile: width < 900 });
    const hseq = await evaluate(`(() => {
      const grids = [...document.querySelectorAll('.hseq-practice-grid')], grid = grids[0];
      const titles = grids.flatMap(g => [...g.querySelectorAll('article h3')].map(h => h.textContent.trim()));
      const rect = grid.querySelector('article').getBoundingClientRect();
      const firstRow = [...grid.querySelectorAll('article')].filter(a => Math.abs(a.getBoundingClientRect().top - rect.top) < 1).length;
      return { count: titles.length, firstRow, groups: grids.map(g => g.previousElementSibling.textContent.trim()), reporting: titles.filter(t => t === 'Incident & Near-Miss Reporting').length,
        traffic: titles.includes('Safe Site Access & Traffic Management'),
        oldReporting: titles.some(t => t === 'Hazard & Near-Miss Reporting' || t === 'Incident Reporting & Learning') };
    })()`);
    if (hseq.count !== 12 || hseq.firstRow !== columns || hseq.groups.join(",") !== "Planning,On-site controls,Reporting" || hseq.reporting !== 1 || !hseq.traffic || hseq.oldReporting) {
      hseqPassed = false;
      fail(`HSEQ practices [${width}]: ` + JSON.stringify(hseq));
    }
  }
  if (hseqPassed) console.log("  ✓ HSEQ practices: 12 distinct features in responsive 3-, 2- and 1-column grids");

  await send("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await load(BASE + "partnerships.html");
  const partnershipLinks = await evaluate(`Array.from(document.querySelectorAll('.partnership-card .link-arrow, .partnerships-closing .btn'), a => a.getAttribute('href'))`);
  const expectedCategories = ["epc", "developer", "specialist", "partnership", "project"];
  let partnershipLinksPassed = partnershipLinks.length === expectedCategories.length;
  if (!partnershipLinksPassed) fail("partnership links: " + JSON.stringify(partnershipLinks));
  for (let i = 0; i < Math.min(partnershipLinks.length, expectedCategories.length); i++) {
    await load(BASE + partnershipLinks[i]);
    const category = await evaluate(`(() => {
      const f = document.getElementById('enquiry-form');
      return { value: f.elements.enquiryCategory.value, required: f.elements.projectLocation.required,
        projectVisible: !document.getElementById('project-panel').hidden };
    })()`);
    if (category.value !== expectedCategories[i] || category.required !== (expectedCategories[i] === "project") || !category.projectVisible) {
      partnershipLinksPassed = false;
      fail("partnership category: " + JSON.stringify({ href: partnershipLinks[i], category }));
    }
  }
  await load(BASE + "contact.html?category=specialist#enquiry");
  const partnershipForm = await evaluate(`(() => {
    const f = document.getElementById('enquiry-form');
    f.elements.fullName.value = 'Test Person'; f.elements.company.value = 'Test Co';
    f.elements.email.value = 'test@example.co.uk'; f.elements.phone.value = '07700 900123';
    f.querySelector('[data-step="0"] [data-next]').click();
    f.querySelector('[data-step="1"] [data-next]').click();
    const review = f.querySelector('[data-review-details]').textContent;
    const payload = new FormData(f).get('enquiryCategory');
    const reachedReview = !f.querySelector('[data-step="2"]').hidden;
    f.querySelector('[data-edit="0"]').click();
    f.elements.enquiryCategory.value = 'project';
    f.elements.enquiryCategory.dispatchEvent(new Event('change'));
    f.querySelector('[data-step="0"] [data-next]').click();
    f.querySelector('[data-step="1"] [data-next]').click();
    return { review, payload, reachedReview, projectBlocked: !f.querySelector('[data-step="1"]').hidden,
      locationInvalid: f.elements.projectLocation.getAttribute('aria-invalid'),
      servicesInvalid: f.querySelector('[data-services-field] fieldset').getAttribute('aria-invalid') };
  })()`);
  if (!partnershipForm.reachedReview || !partnershipForm.review.includes("Specialist Construction Partners") || partnershipForm.payload !== "specialist" ||
      !partnershipForm.projectBlocked || partnershipForm.locationInvalid !== "true" || partnershipForm.servicesInvalid !== "true")
    fail("partnership form: " + JSON.stringify(partnershipForm));
  else if (partnershipLinksPassed) console.log("  ✓ partnership links preselect categories; optional project details and project validation work");

  let serviceRoutesPassed = true;
  for (const slug of ["surveying-setting-out", "solar-piling", "civil-groundworks", "mechanical-installation", "electrical-installation"]) {
    await load(BASE + "services/" + slug + ".html");
    const route = await evaluate(`(() => {
      const links = [...document.querySelectorAll('.service-hero-enquiry, .side-box .btn--primary, .related-services .services-cta .btn--primary')];
      return links.map(a => ({ href: a.href, text: a.innerText.trim() }));
    })()`);
    if (route.length !== 3 || route.some(a => !a.href.includes("service=" + slug)) ||
        (slug === "solar-piling" && route.some(a => !a.text.includes("Discuss piling and foundations")))) {
      serviceRoutesPassed = false;
      fail(`service enquiry links [${slug}]: ` + JSON.stringify(route));
      continue;
    }
    await load(route[0].href);
    const selection = await evaluate(`(() => {
      const form = document.getElementById('enquiry-form');
      return { selected: [...form.querySelectorAll('input[name="services"]:checked')].map(i => i.dataset.service),
        category: form.elements.enquiryCategory.value, projectVisible: !document.getElementById('project-panel').hidden };
    })()`);
    if (selection.selected.join() !== slug || selection.category !== "project" || !selection.projectVisible) {
      serviceRoutesPassed = false;
      fail(`service enquiry selection [${slug}]: ` + JSON.stringify(selection));
    }
  }
  await load(BASE + "contact.html?service=not-a-service#enquiry");
  const phoneRequirements = await evaluate(`(() => {
    const f = document.getElementById('enquiry-form'), method = f.elements.contactMethod, phone = f.elements.phone;
    const initiallyOptional = !phone.required && !f.querySelector('input[name="services"]:checked');
    f.elements.fullName.value = 'Test Person'; f.elements.company.value = 'Test Co'; f.elements.email.value = 'test@example.co.uk';
    method.value = 'Email'; method.dispatchEvent(new Event('change'));
    f.querySelector('[data-step="0"] [data-next]').click();
    const emailContinues = !f.querySelector('[data-step="1"]').hidden;
    f.querySelector('[data-step="1"] [data-back]').click();
    method.value = 'Telephone'; method.dispatchEvent(new Event('change'));
    f.querySelector('[data-step="0"] [data-next]').click();
    return { initiallyOptional, emailContinues, phoneRequired: phone.required, phoneInvalid: phone.getAttribute('aria-invalid'),
      blocked: !f.querySelector('[data-step="0"]').hidden };
  })()`);
  if (!phoneRequirements.initiallyOptional || !phoneRequirements.emailContinues || !phoneRequirements.phoneRequired ||
      phoneRequirements.phoneInvalid !== "true" || !phoneRequirements.blocked) {
    serviceRoutesPassed = false;
    fail("project contact preference: " + JSON.stringify(phoneRequirements));
  }
  await load(BASE + "contact.html#callback");
  const callbackRoute = await evaluate(`(() => ({
    selected: document.getElementById('tab-callback').getAttribute('aria-selected'),
    visible: !document.getElementById('callback-panel').hidden,
    required: document.getElementById('cb-phone').required,
    inView: document.getElementById('enquiry').getBoundingClientRect().top < innerHeight
  }))()`);
  if (callbackRoute.selected !== "true" || !callbackRoute.visible || !callbackRoute.required || !callbackRoute.inView) {
    serviceRoutesPassed = false;
    fail("callback route: " + JSON.stringify(callbackRoute));
  }
  if (serviceRoutesPassed) console.log("  ✓ service preselection, contact preferences and callback route");

  await load(BASE + "contact.html");
  const form = await evaluate(`(async () => {
    const f = document.getElementById('enquiry-form'); const res = f.querySelector('.form-result');
    const wait = () => new Promise(r => setTimeout(r, 100));
    const next = i => f.querySelector('[data-step="' + i + '"] [data-next]').click();
    next(0);
    const emptyErrors = f.querySelectorAll('.has-error').length;
    const set = (n, v) => { f.elements[n].value = v; };
    set('fullName', 'Test Person'); set('company', 'Test Co'); set('email', 'bad-email'); set('phone', '123');
    next(0);
    const badErrors = [...f.querySelectorAll('.has-error')].map(e => e.querySelector('input,textarea')?.name);
    set('email', 'test@example.co.uk'); set('phone', '07700 900123');
    next(0);
    set('projectLocation', 'Essex');
    f.querySelectorAll('input[name=services]')[0].click(); f.querySelectorAll('input[name=services]')[1].click();
    next(1);
    const review = f.querySelector('[data-review-details]').textContent;
    set('description', 'Piling for a 30 MW solar farm, programme to be confirmed.');
    f.elements.privacy.click();
    f.requestSubmit(); await wait();
    return { emptyErrors, badErrors, review, finalErrors: f.querySelectorAll('.has-error').length, finalType: res.className,
      finalText: res.textContent.trim(), endpoint: f.dataset.endpoint, enabled: f.dataset.enabled, kept: f.elements.fullName.value };
  })()`);
  const expectBad = JSON.stringify(form.badErrors) === JSON.stringify(["email", "phone"]);
  if (form.emptyErrors !== 3 || !expectBad || !form.review.includes("Test Person") || form.finalErrors !== 0 || !/error/.test(form.finalType) || !/not been sent/.test(form.finalText) || form.endpoint !== "" || form.enabled !== "false" || form.kept !== "Test Person")
    fail("contact form: " + JSON.stringify(form));
  else console.log("  ✓ project form: step validation, review and unsent local preview preserve data");

  await load(BASE + "contact.html");
  const cb = await evaluate(`(async () => {
    document.getElementById('tab-callback').click();
    const f = document.getElementById('callback-form'); const res = f.querySelector('.form-result');
    const wait = () => new Promise(r => setTimeout(r, 100));
    f.requestSubmit(); await wait();
    const empty = [...f.querySelectorAll('.has-error')].length;
    f.elements.fullName.value = 'Test Person'; f.elements.company.value = 'Test Co'; f.elements.phone.value = '07700 900123';
    f.elements.bestTime.value = 'Any convenient time'; f.elements.privacy.click();
    f.requestSubmit(); await wait();
    return { empty, errors: f.querySelectorAll('.has-error').length, type: res.className, text: res.textContent.trim(),
      kept: f.elements.fullName.value, enquiryUntouched: !document.querySelector('#enquiry-form .form-result').classList.contains('is-visible') };
  })()`);
  if (cb.empty !== 4 || cb.errors !== 0 || !/error/.test(cb.type) || !/not been sent/.test(cb.text) || cb.kept !== "Test Person" || !cb.enquiryUntouched) fail("call-back form: " + JSON.stringify(cb));
  else console.log("  ✓ callback form: required-field validation and unsent local preview preserve data");

  // Header button links to the call-back form (desktop and inside the mobile menu)
  await load(BASE + "services/solar-piling.html");
  const hb = await evaluate(`(() => { const a = document.querySelector('.header-cta'); return { text: a.textContent.trim(), href: a.getAttribute('href') }; })()`);
  if (!(hb.text === "Request a Callback" && hb.href === "../contact.html#callback")) fail("header button: " + JSON.stringify(hb));
  else console.log("  ✓ header button reads 'Request a Callback' and links to the call-back form");

  console.log(problems.length ? `\n${problems.length} problem(s) found` : `\nAll checks passed (${pages.length} pages × ${widths.length} viewports)`);
}

main().catch((e) => { console.error(e); problems.push(String(e)); })
  .finally(() => { try { ws?.close(); } catch {} chrome.kill(); process.exit(problems.length ? 1 : 0); });
