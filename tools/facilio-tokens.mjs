// Copies the light-theme tokens of Facilio's design system (@facilio/dsm-core, MIT) into src/facilio-tokens.css, so the Studio's --ds-* tokens read
// Facilio's own values. Run it again when a newer dsm-core is downloaded: node tools/facilio-tokens.mjs [path to dsm-core.css]
import fs from 'node:fs';
const src = process.argv[2] || 'C:/Users/Dell/Documents/facilio-vendor/_facilio_dsm-core/package/dist/dsm-core/dsm-core.css';
const css = fs.readFileSync(src, 'utf8');
const pkg = (() => { try { return JSON.parse(fs.readFileSync(src.replace(/dist[\\/].*$/, 'package.json'), 'utf8')).version; } catch (e) { return '?'; } })();
const decl = new Map();
for (const [, sel, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
  if (sel.trim() !== ':root') continue;   // light theme only; the [data-theme='dark'] block and the component rules are left out
  for (const [, k, v] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+)/g)) if (!decl.has(k)) decl.set(k, v.trim());
}
if (decl.size < 300) throw new Error(`only ${decl.size} tokens found in ${src}`);
// none of these names may already be used by the Studio's own styles or scripts
const own = new Set(fs.readdirSync('src').filter(f => /\.(css|js)$/.test(f) && f !== 'facilio-tokens.css').flatMap(f => [...fs.readFileSync('src/' + f, 'utf8').matchAll(/(--[\w-]+)\s*:/g)].map(m => m[1])));
const clash = [...decl.keys()].filter(k => own.has(k));
if (clash.length) throw new Error('token names already used in src: ' + clash.join(', '));
const out = `/* Facilio design system tokens, light theme: @facilio/dsm-core ${pkg} (MIT License, Copyright (c) 2024). Made by tools/facilio-tokens.mjs; do not edit by hand.
   src/masterds.css maps the Studio's --ds-* tokens onto these names. */
:root {
${[...decl].map(([k, v]) => `  ${k}: ${v};`).join('\n')}
}
`;
fs.writeFileSync('src/facilio-tokens.css', out);
console.log(`src/facilio-tokens.css: ${decl.size} tokens from dsm-core ${pkg}`);
