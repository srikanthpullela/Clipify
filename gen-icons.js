// Generates the extension icons from an open-source Lucide glyph (ISC license).
// Glyph: "clipboard-list" from https://lucide.dev (ISC License).
// Requires @resvg/resvg-js to rasterize:  npm i -D @resvg/resvg-js
// Run:  node gen-icons.js
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

// Background color (emerald) — no blue/purple.
const BG1 = '#10b981';
const BG2 = '#059669';

// Lucide "clipboard-list" paths (24x24 viewBox, stroke style), ISC License.
const glyph = `
  <g fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <rect width="8" height="4" x="8" y="2" rx="1" ry="1"/>
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <path d="M12 11h4"/>
    <path d="M12 16h4"/>
    <path d="M8 11h.01"/>
    <path d="M8 16h.01"/>
  </g>`;

function svg(size) {
  const r = size * 0.225;           // rounded-square radius
  const inset = size * 0.22;        // padding around the glyph
  const g = size - inset * 2;       // glyph draw size
  const scale = g / 24;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${BG1}"/>
        <stop offset="1" stop-color="${BG2}"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="${size}" height="${size}" rx="${r}" ry="${r}" fill="url(#bg)"/>
    <g transform="translate(${inset} ${inset}) scale(${scale})">${glyph}</g>
  </svg>`;
}

[16, 48, 128].forEach((size) => {
  const resvg = new Resvg(svg(size), { fitTo: { mode: 'width', value: size } });
  const png = resvg.render().asPng();
  fs.writeFileSync(`icons/icon${size}.png`, png);
  console.log(`icons/icon${size}.png (${png.length} bytes)`);
});
