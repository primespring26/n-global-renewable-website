# N Global Renewable Ltd — Website

Static corporate website for **N Global Renewable Ltd**, a UK-based renewable energy construction company focused on utility-scale solar PV projects. Motto: *Building the Future of Sustainable Energy*.

The site is plain HTML5, CSS and JavaScript, with no frameworks and no runtime dependencies. It is built for GitHub Pages.

## Pages

| Page | File |
| --- | --- |
| Home | `index.html` |
| About Us | `about.html` |
| Our Services (overview) | `services.html` |
| Solar Farm Surveying, Setting-Out & Flag Staking | `services/surveying-setting-out.html` |
| Solar Piling & Foundation Installation (core service) | `services/solar-piling.html` |
| Civil Engineering & Groundworks | `services/civil-groundworks.html` |
| Solar Mechanical Installation | `services/mechanical-installation.html` |
| LV & MV Electrical Installation | `services/electrical-installation.html` |
| Health, Safety & Quality | `health-safety-quality.html` |
| Industry Partnerships | `partnerships.html` |
| Contact Us (enquiry form) | `contact.html` |
| Privacy & Cookie Policy | `privacy-policy.html` |
| Website Terms of Use | `terms-of-use.html` |
| Not found | `404.html` |

## Project structure

```
├── *.html, services/*.html   Generated pages. Do not edit these directly; edit src/ and rebuild.
├── src/
│   ├── pages/                Page content (HTML bodies with a metadata header)
│   └── data/services.mjs     Content for the five services: pages, cards, menu, footer and workflow
├── scripts/
│   ├── build.mjs             Builds the pages (shared head/SEO, header, CTA, footer), sitemap.xml, robots.txt
│   ├── site.config.mjs       Site URL, form endpoint, company details, social links
│   ├── icons.mjs             Inline SVG icon set
│   ├── check-site.mjs        Automated QA in headless Chrome (layout, links, menu, form)
│   └── generate_illustrations.py  Regenerates the illustrative SVG artwork
├── assets/
│   ├── css/styles.css
│   ├── js/main.js            Navigation, dropdown, scroll reveal, copyright year, projects
│   ├── js/contact-form.js    Enquiry form validation and (future) submission
│   ├── data/projects.json    Project portfolio data (currently empty)
│   ├── fonts/                Self-hosted Manrope (headings) and Inter (body) web fonts, OFL licensed
│   ├── images/               Illustrations and the social sharing image
│   └── logos/                Official logo (master and web sizes) and favicons
├── docs/projects.example.json
└── .github/workflows/deploy.yml
```

## Local development

Requirements: [Node.js](https://nodejs.org/) 18 or later. Python 3 is only needed for the local web server and for regenerating illustrations.

```bash
# 1. Build the pages after changing anything in src/ or scripts/
node scripts/build.mjs

# 2. Serve the site locally, then open http://127.0.0.1:8765/
python -m http.server 8765 --bind 127.0.0.1

# 3. Optional: run automated QA (needs Chrome or Edge installed).
#    Build with the local URL first so that 404.html resolves locally:
SITE_URL=http://127.0.0.1:8765/ node scripts/build.mjs
node scripts/check-site.mjs http://127.0.0.1:8765/
node scripts/build.mjs   # rebuild with the production URL before committing
```

The built HTML is committed, so the site can also be previewed by opening `index.html` directly. The 404 page needs a web server.

## Deployment (GitHub Pages)

Deployment is automated by `.github/workflows/deploy.yml` on every push to `main`. The workflow:

1. reads the Pages URL from the repository's Pages configuration,
2. rebuilds the site with that URL (canonical links, Open Graph tags, sitemap and 404 page), and
3. publishes only the public website files. `src/`, `scripts/` and the README are not published.

**One-time setup:** in the repository, open **Settings → Pages → Build and deployment** and set **Source** to **GitHub Actions**.

All asset paths are relative, so the site works at a project URL (`https://<user>.github.io/<repo>/`) or on a custom domain.

## Custom domain and Cloudflare (future)

No domain has been configured. When a domain has been confirmed:

1. Add a `CNAME` file to the repository root containing the domain (e.g. `www.example.co.uk`). The workflow publishes it automatically.
2. In **Settings → Pages**, enter the custom domain and enable **Enforce HTTPS** once the certificate has been issued.
3. At Cloudflare (DNS): for `www`, add a `CNAME` record pointing to `<user>.github.io`. For the apex domain, add GitHub Pages' published `A`/`AAAA` records. Start with the records set to **DNS only** (grey cloud) until GitHub has issued the certificate. If you then enable the proxy, use SSL/TLS mode **Full (strict)**.
4. Optionally set `siteUrl` in `scripts/site.config.mjs` to the new domain for local builds. CI uses the Pages URL automatically.

## Connecting the enquiry form

Public enquiry and callback forms stay disabled until an approved HTTPS endpoint is configured **and explicitly enabled**. Local `file:`, `localhost` and loopback previews allow form validation without an endpoint; submissions in that mode are not sent. Use test data only.

To connect an approved service (e.g. Formspree, Basin or a company API) once it has been approved:

- set the repository variable **`FORM_ENDPOINT`** (Settings → Secrets and variables → Actions → Variables) to an approved HTTPS endpoint;
- both forms (project enquiry and call-back request) post to this endpoint as `multipart/form-data` with `Accept: application/json`, and include a `formType` field (`project-enquiry` or `call-back`);
- project enquiries include an editable `enquiryCategory` (`project`, `partnership`, `epc`, `developer` or `specialist`); partnership categories do not require a project location or service selection;
- service detail links use `?service=<service-slug>#enquiry` to preselect an editable service checkbox; audience links use `?category=<category>#enquiry`. Direct contact links leave the visitor free to choose;
- project enquiry telephone numbers are optional unless telephone is selected as the preferred contact method; callback requests always require a telephone number;
- the build adds the endpoint's origin to the Content Security Policy automatically;
- the endpoint must return a successful HTTP status and JSON containing `"success": true` only after accepting the submission; adapt the integration if the selected Freeform service uses a different response contract;
- test both enquiry types, spam protection, privacy arrangements, failure handling and actual email delivery before launch. Update the Privacy Policy to name the provider. Only after approval and testing, set **`FORM_ENABLED`** to `true` and rebuild/redeploy.

The form endpoint URL is public by nature. Never place API keys or secrets in this repository.

## Adding projects

The former `projects.html` address redirects to Industry Partnerships. A dedicated Projects page can replace that redirect when verified project information is available. The project renderer and `assets/data/projects.json` remain available for that future page; see `docs/projects.example.json` for the data format. Adding data alone does not publish a portfolio. Only publish real, confirmed project information.

## Images

- **Service photos** (`assets/images/solar-surveying-setting-out.webp`, `solar-piling-foundations.webp`, `civil-engineering-groundworks.webp`, `solar-mechanical-installation.webp`, `solar-electrical-installation.webp`): 1536×1024 (3:2) WebP, each with a `-768.webp` version for cards and small screens. They are referenced through the `image` field in `src/data/services.mjs`.
- **Inspection & Handover** (`assets/images/inspection-handover-768.webp`, 768×512): used in the homepage delivery timeline. It is currently a crop of the electrical photo; replace it with a dedicated photo saved under the same name.
- **Homepage and services photos**: `hero-solar-construction-team-*.webp` (homepage hero), `home-about-solar-piling-sunset-*.webp` (homepage About preview), `services-hero-solar-piling-*.webp` (Services hero) and `services-core-piling-inspection-*.webp` (Services core specialism), generated with `scripts/optimise_hero_photo.py`.
- **HSEQ photos**: `hseq-hero-*.webp`, `hseq-safety-briefing-*.webp`, `hseq-environment-*.webp` and `hseq-quality-assurance-*.webp` are responsive WebP versions generated with `scripts/optimise_hero_photo.py`.
- **Contact hero**: `contact-hero-consultation-*.webp` is a responsive illustrative image generated with `scripts/optimise_hero_photo.py`.
- **Industry Partnerships photos**: `partnerships-hero-*.webp`, `epc-principal-contractors-*.webp`, `renewable-energy-developers-*.webp`, `specialist-construction-partners-*.webp` and `collaboration-opportunities-*.webp` are responsive illustrative images generated with `scripts/optimise_hero_photo.py`.
- **Mobile editorial heroes**: `hseq-hero-mobile*.webp`, `partnerships-hero-mobile*.webp` and `contact-hero-mobile*.webp` are generated 4:5 images, served at 600 or 1200 px wide. The 1200 px versions were resized from 1122 × 1402 px originals.
- **Remaining illustrations** (`*.svg`) are generated by `scripts/generate_illustrations.py`.

All imagery is generated or illustrative and must not be presented as completed company projects. The site-wide footer provides this disclosure. To replace an image, add a web-optimised WebP with the same file name (or update the reference in `src/`), give it descriptive `alt` text, and rebuild.

The official logo (`assets/logos/n-global-renewable-logo-master.png`) is used unaltered. Web sizes are resized copies.

## Content still to be supplied

The site deliberately does not include any of the following, which will be supplied separately:

- company registration number and registered office details (for the legal pages)
- certifications and accreditations (Health, Safety & Quality page)
- completed projects, client names and testimonials
- verified social media profiles (add them to `company.social` in `scripts/site.config.mjs`, and they appear in the footer and structured data)

The Privacy Policy and Terms of Use are drafts and should be reviewed before publication.
