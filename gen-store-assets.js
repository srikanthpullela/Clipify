// Generates Chrome Web Store assets (store icon + promo tiles) using the
// same emerald brand + Lucide "clipboard-list" glyph (ISC License).
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

const BG1 = '#10b981', BG2 = '#059669';
const glyph = `
  <g fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>
  </g>`;

function logoTile(size, r) {
  const inset = size * 0.22, g = size - inset * 2, scale = g / 24;
  return `<rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="url(#bg)"/>
    <g transform="translate(${inset} ${inset}) scale(${scale})">${glyph}</g>`;
}

function render(name, svg, w, h) {
  const out = new Resvg(svg, { fitTo: { mode: 'width', value: w } }).render().asPng();
  fs.writeFileSync(`store-assets/${name}`, out);
  console.log(`store-assets/${name} (${w}x${h}, ${out.length} bytes)`);
}

const defs = `<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BG1}"/><stop offset="1" stop-color="${BG2}"/></linearGradient>
  <linearGradient id="page" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f1f1b"/><stop offset="1" stop-color="#0a1714"/></linearGradient>
</defs>`;

// 1) Store icon 128 (same as extension icon, provided again for the listing)
render('store-icon-128.png',
  `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">${defs}${logoTile(128, 29)}</svg>`,
  128, 128);

// 2) Large logo 512 (for marketing / source)
render('logo-512.png',
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">${defs}${logoTile(512, 115)}</svg>`,
  512, 512);

// 3) Small promo tile 440x280
render('promo-small-440x280.png',
  `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="280" viewBox="0 0 440 280">${defs}
    <rect width="440" height="280" fill="url(#page)"/>
    <g transform="translate(40 92)">${logoTile(96, 22)}</g>
    <text x="156" y="132" font-family="Segoe UI, Arial, sans-serif" font-size="44" font-weight="700" fill="#ffffff">Clipify</text>
    <text x="158" y="168" font-family="Segoe UI, Arial, sans-serif" font-size="19" fill="#9fe8cf">Clipboard history, remembered.</text>
  </svg>`, 440, 280);

// 4) Marquee promo 1400x560
render('promo-marquee-1400x560.png',
  `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="560" viewBox="0 0 1400 560">${defs}
    <rect width="1400" height="560" fill="url(#page)"/>
    <g transform="translate(140 168)">${logoTile(224, 50)}</g>
    <text x="430" y="270" font-family="Segoe UI, Arial, sans-serif" font-size="104" font-weight="700" fill="#ffffff">Clipify</text>
    <text x="436" y="340" font-family="Segoe UI, Arial, sans-serif" font-size="40" fill="#9fe8cf">Your clipboard, remembered — beautifully.</text>
    <text x="436" y="396" font-family="Segoe UI, Arial, sans-serif" font-size="26" fill="#6fcfb0">Auto-saves what you copy · Search · Pin · 100% local &amp; private</text>
  </svg>`, 1400, 560);
