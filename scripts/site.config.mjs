// Site-wide settings used by scripts/build.mjs.
// Environment variables override these values (the GitHub Actions workflow sets
// SITE_URL automatically from the GitHub Pages configuration).

export const config = {
  // Public base URL of the site, with trailing slash. Used for canonical links,
  // Open Graph tags, structured data and sitemap.xml.
  // When a custom domain is configured, set this to e.g. "https://www.example.co.uk/".
  siteUrl: process.env.SITE_URL || "https://primespring26.github.io/n-global-renewable-website/",

  // Approved form service / backend API endpoint for the project enquiry form.
  // Leave empty until an HTTPS service has been approved and configured.
  formEndpoint: process.env.FORM_ENDPOINT || "https://formspree.io/f/xkjbkwog",
  // Explicitly enable public submissions only after integration testing.
  formEnabled: process.env.FORM_ENABLED === "true",

  company: {
    name: "N Global Renewable Ltd",
    motto: "Building the Future of Sustainable Energy",
    phoneDisplay: "07708 548590",
    phoneHref: "tel:+447708548590",
    phoneE164: "+447708548590",
    email: "info@nglobalrenewableltd.co.uk",
    address: {
      lines: ["AACSL Accountants House", "Unit 9, Astra Centre", "Edinburgh Way", "Harlow, Essex", "CM20 2BN"],
      street: "AACSL Accountants House, Unit 9, Astra Centre, Edinburgh Way",
      locality: "Harlow",
      region: "Essex",
      postcode: "CM20 2BN",
      country: "GB",
      countryName: "United Kingdom",
    },
    // Add verified social profile URLs here when available (e.g. LinkedIn).
    // Leave empty: no placeholder or dummy links are rendered.
    social: [],
  },
};
