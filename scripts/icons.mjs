// Inline SVG icon set (24×24, stroke-based, original artwork).
// Usage in page sources: {{icon:name}}

const P = {
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  phone: '<path d="M21 16.5v3a1.9 1.9 0 0 1-2.1 1.9A18.8 18.8 0 0 1 2.6 5.1 1.9 1.9 0 0 1 4.5 3h3a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.6a1.9 1.9 0 0 1-.4 2L8.4 10.5a15 15 0 0 0 5.1 5.1l1.3-1.3a1.9 1.9 0 0 1 2-.4c.8.3 1.7.6 2.6.7a1.9 1.9 0 0 1 1.6 1.9z"/>',
  pin: '<path d="M12 21.5s7-6.1 7-11.5a7 7 0 0 0-14 0c0 5.4 7 11.5 7 11.5z"/><circle cx="12" cy="10" r="2.6"/>',
  survey: '<circle cx="12" cy="7" r="3.2"/><path d="M12 2v1.8M12 10.2V12M7 7h1.8M15.2 7H17M12 12l-6 9.5M12 12l6 9.5M12 12v9.5"/>',
  flag: '<path d="M5 21.5V3.5M5 4h12l-2.5 4L17 12H5"/>',
  pile: '<path d="M7.5 2.5h9v5h-9zM12 7.5V21M8 21h8M10 11.5h4M10 15.5h4"/>',
  excavator: '<rect x="2.5" y="17" width="11.5" height="4" rx="2"/><path d="M4 17v-4.5h5.5l1.5 4.5M9 12.5V9h-2.5M11 14.5l4.5-9.5 5.5 6.5"/><path d="M21 11l-.5 3.5h-3.5"/>',
  panel: '<path d="M3.5 5.5h17L18.5 14h-13z"/><path d="M9.2 5.5L8.6 14M14.8 5.5l.6 8.5M4.5 9.8h15M12 14v6M8 20.5h8"/>',
  bolt: '<path d="M13.5 2.5L4.5 14h7l-1 7.5 9-11.5h-7z"/>',
  shield: '<path d="M12 2.8l8 3v6.1c0 4.6-3.4 8.4-8 9.3-4.6-.9-8-4.7-8-9.3V5.8z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5"/>',
  award: '<circle cx="12" cy="9" r="6"/><path d="M8.6 13.9L7.2 21.5 12 19l4.8 2.5-1.4-7.6"/><path d="M9.8 9l1.6 1.6 3-3"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20.5c.6-3.6 3.2-5.8 6.5-5.8s5.9 2.2 6.5 5.8"/><path d="M16 4.8a3.4 3.4 0 0 1 0 6.5M18 14.9c2 .8 3.2 2.8 3.5 5.6"/>',
  tools: '<path d="M14.6 6.4a4 4 0 0 0-5.3 5L3.5 17.2a1.9 1.9 0 0 0 2.7 2.7l5.8-5.8a4 4 0 0 0 5-5.3l-2.6 2.6-2.3-.5-.5-2.3z"/>',
  hardhat: '<path d="M3 18.5h18M5 18.5a7 7 0 0 1 14 0"/><path d="M10 12V7.5h4V12"/>',
  helmet: '<path d="M2.5 18.5h19"/><path d="M4.5 18.5v-1.8a7.5 7.5 0 0 1 15 0v1.8"/><path d="M9.6 9.9V6.6a1.1 1.1 0 0 1 1.1-1.1h2.6a1.1 1.1 0 0 1 1.1 1.1v3.3"/><path d="M12 5.5v4.2"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
  leaf: '<path d="M5 19.5c0-8.5 6-14.5 15-14.5 0 9-6 15-14.5 15"/><path d="M5 19.5l7.5-7.5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  building: '<path d="M4 21V5.5L12 3v18M12 9h8v12M2.5 21h19M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  document: '<path d="M6 2.5h8l5 5v14H6z"/><path d="M14 2.5v5h5M9 13h7M9 17h5"/>',
  truck: '<path d="M2.5 6.5h11v9h-11zM13.5 9.5h4l3 3.5v2.5h-7"/><circle cx="6.5" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>',
  scale: '<path d="M12 3v18M7 21h10M5 7h14M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z"/>',
  handshake: '<path d="M2.5 11l4-4 4 2 3-2 4 1 4 3"/><path d="M6.5 7l-4 4 6 6 2-1.5 1.5 1.5 2-1.5 1.5 1 3-3.5"/><path d="M10.5 9l3.5 3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17v.5"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6l8.5 7 8.5-7"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><circle cx="8.5" cy="9.5" r="1.8"/><path d="M21 15.5l-5-5-9 9"/>',
  gauge: '<path d="M4 18a9 9 0 1 1 16 0"/><path d="M12 13l4-4"/><circle cx="12" cy="13" r="1"/>',
  clock: '<path d="M21 16.5v3a1.9 1.9 0 0 1-2.1 1.9A18.8 18.8 0 0 1 2.6 5.1 1.9 1.9 0 0 1 4.5 3h3a1.9 1.9 0 0 1 1.9 1.6c.1.9.4 1.8.7 2.6a1.9 1.9 0 0 1-.4 2L8.4 10.5a15 15 0 0 0 5.1 5.1l1.3-1.3a1.9 1.9 0 0 1 2-.4c.8.3 1.7.6 2.6.7a1.9 1.9 0 0 1 1.6 1.9z"/><path d="M15 3.5a5.5 5.5 0 0 1 5.5 5.5M15 7a2 2 0 0 1 2 2"/>',
  status: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
};

export function icon(name, cls = "") {
  const body = P[name];
  if (!body) throw new Error(`Unknown icon: ${name}`);
  return `<svg${cls ? ` class="${cls}"` : name === "arrow" ? ' class="icon-arrow"' : ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
