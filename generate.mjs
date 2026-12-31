// Generates cochlea.svg and README.md from projects.json. No dependencies.
// Usage: node generate.mjs   (run from this folder)
// Output is written to a temp name and renamed, so a failure never leaves a truncated file.
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(dir, 'projects.json'), 'utf8'));
const fam = Object.fromEntries(data.families.map(f => [f.id, f]));

// Validate shape and meaning at the input boundary.
const NAME = /^[A-Za-z0-9._-]{1,64}$/;
if (data.projects.length < 1 || data.projects.length > 60) throw new Error('project count out of range (1-60)');
for (const p of data.projects) {
  if (!fam[p.family]) throw new Error(`unknown family for ${p.name}`);
  if (!data.owners[p.owner]) throw new Error(`unknown owner for ${p.name}`);
  if (!NAME.test(p.repo) || (p.nuget && !NAME.test(p.nuget))) throw new Error(`bad repo/nuget name for ${p.name}`);
  if (p.link && !/^https:\/\//.test(p.link.url)) throw new Error(`link must be https for ${p.name}`);
}
// Families must be listed inner (apex) to outer (base), and projects grouped the same way.
const order = data.families.map(f => f.id);
const idx = data.projects.map(p => order.indexOf(p.family));
if (idx.some((v, i) => i && v < idx[i - 1])) throw new Error('projects must follow family order');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const f1 = n => n.toFixed(1);
const repoUrl = p => `https://github.com/${data.owners[p.owner]}/${p.repo}`;

// ---- poster v2: equalizer spiral, dots on the line, live-caption centre that cycles through projects. ----
// Sizes, colours and timings are design choices (estimates). One caption slot = SLOT seconds; the loop is SLOT x project count.
const VW = 1000, VH = 1180, cx = 500, cy = 690;
const Ra = 150, RB = 365, STEP = 0.68, SLOT = 3.2;      // 150 px of free centre for the caption card
let th = 0.4;
const items = data.projects.map((p, i) => { if (i) th += STEP; return { ...p, t: th }; });
const baseT = th + 0.6, B = (RB - Ra) / baseT, LOOP = +(SLOT * items.length).toFixed(1);
const R = t => Ra + B * t;
const P = (t, o = 0) => { const r = R(t) + o, a = t - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a), a]; };
const pt = q => `${f1(q[0])},${f1(q[1])}`;
const pts = (t0, t1) => { const a = []; for (let t = t0; t <= t1 + 0.001; t += 0.04) a.push(pt(P(t))); return a; };
const SANS = `Inter,"SF Pro Display",system-ui,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif`;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;   // fixed seed: the same picture every run
const wrap = (text, n) => { const lines = []; let cur = ''; for (const w of text.split(' ')) { if ((cur + ' ' + w).trim().length > n) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); } if (cur) lines.push(cur); return lines.slice(0, 4); };
const famAt = t => { let best = items[0]; for (const it of items) if (Math.abs(it.t - t) < Math.abs(best.t - t)) best = it; return best.family; };

const out = [];
const add = s => out.push(s);
add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" role="img" aria-labelledby="t d">`);
add(`<title id="t">hear me out: ${items.length} open-source projects on a spiral</title>`);
add(`<desc id="d">A spiral of glowing equalizer bars, shaped like the coil of a cochlea. Each project is a dot on the spiral and lights up in turn while its name and description appear in the centre, like live captions. Accessibility is at the centre and security on the outer turn. The full list is in the tables below this image.</desc>`);
add(`<style>
.h{font:800 104px ${SANS};letter-spacing:-5px}
.s{font:500 22px ${SANS};fill:#a9a9bd}
.k{font:600 13px ${SANS};fill:#c9c9d8}
.cn{font:800 30px ${SANS};letter-spacing:-1px;fill:#fff;text-anchor:middle}
.cf{font:700 11px ${SANS};letter-spacing:2px;text-anchor:middle}
.cd{font:500 14px ${SANS};fill:#c4c4d6;text-anchor:middle}
.idle{font:700 26px ${SANS};fill:#fff;text-anchor:middle;opacity:0}
.cap,.hit,.sig{opacity:0}
.cap{animation:cap ${LOOP}s linear infinite}
@keyframes cap{0%{opacity:0;transform:translateY(8px)}.6%{opacity:1;transform:none}${(SLOT / LOOP * 100 - 0.8).toFixed(2)}%{opacity:1}${(SLOT / LOOP * 100).toFixed(2)}%{opacity:0}100%{opacity:0}}
.sig{animation:sig ${LOOP}s linear infinite}
@keyframes sig{0%{opacity:0}.6%{opacity:.55}${(SLOT / LOOP * 100 - 0.8).toFixed(2)}%{opacity:.55}${(SLOT / LOOP * 100).toFixed(2)}%{opacity:0}100%{opacity:0}}
.hit{transform-box:fill-box;transform-origin:center;animation:hit ${LOOP}s ease-out infinite}
@keyframes hit{0%{opacity:.95;transform:scale(.5)}${(SLOT / LOOP * 100).toFixed(2)}%{opacity:0;transform:scale(3.6)}100%{opacity:0}}
.bar{transform-box:fill-box;transform-origin:center;animation:eq 2.6s ease-in-out infinite}@keyframes eq{0%,100%{transform:scaleY(.4)}50%{transform:scaleY(1.3)}}
.pulse{stroke-dasharray:10 990;stroke-dashoffset:1000;animation:trav 12s linear infinite}@keyframes trav{to{stroke-dashoffset:0}}
.tw{animation:tw 4s ease-in-out infinite}@keyframes tw{0%,100%{opacity:.15}50%{opacity:.8}}
.blob{animation:drift 14s ease-in-out infinite alternate}@keyframes drift{to{transform:translate(30px,-24px)}}
@media (prefers-reduced-motion:reduce){.cap,.hit,.sig,.bar,.pulse,.tw,.blob{animation:none}.idle{opacity:1}.pulse{stroke-dashoffset:900}}
</style>`);
add(`<defs>
<filter id="b90" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="90"/></filter>
<filter id="b8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix type="saturate" values="0"/></filter>
<linearGradient id="hg" x1="0" x2="1"><stop offset="0" stop-color="#7cffcb"/><stop offset=".5" stop-color="#6ec1ff"/><stop offset="1" stop-color="#ff6b9a"/></linearGradient>
</defs>`);
add(`<rect width="${VW}" height="${VH}" fill="#09090f"/>`);
add(`<g filter="url(#b90)"><circle class="blob" cx="210" cy="560" r="190" fill="#7c3aed" opacity=".55"/><circle class="blob" cx="820" cy="470" r="170" fill="#22d3ee" opacity=".4" style="animation-delay:-4s"/><circle class="blob" cx="760" cy="960" r="200" fill="#f472b6" opacity=".42" style="animation-delay:-8s"/><circle class="blob" cx="300" cy="1020" r="150" fill="#bef264" opacity=".22" style="animation-delay:-2s"/></g>`);
add(`<rect width="${VW}" height="${VH}" filter="url(#grain)" opacity=".09" style="mix-blend-mode:overlay"/>`);
// dust
let dust = '';
for (let i = 0; i < 46; i++) dust += `<circle class="tw" cx="${f1(rnd() * VW)}" cy="${f1(260 + rnd() * 880)}" r="${(0.7 + rnd() * 1.3).toFixed(1)}" fill="#fff" style="animation-delay:-${(rnd() * 4).toFixed(1)}s"/>`;
add(`<g>${dust}</g>`);
// hero type
add(`<text class="h" x="52" y="150" fill="url(#hg)">hear me out.</text>`);
add(`<text class="s" x="56" y="205"><tspan style="font-weight:700;fill:#fff">deaf dev.</tspan> cochlear implant. coding since 1993.</text>`);
add(`<text class="s" x="56" y="238">${items.length} open-source projects. everything runs on <tspan style="font-weight:700;fill:#fff">your machine.</tspan></text>`);

// the line: equalizer bars across the whole spiral, perpendicular to it and centred on it, rippling inward.
const barsByFam = {};
for (let t = 0.05; t <= baseT; t += 0.052) {
  const q = P(t), f = famAt(t), swell = 0.55 + 0.45 * Math.sin(t * 3.1) * Math.sin(t * 1.3 + 1);
  const h = 8 + 26 * swell * (0.45 + 0.55 * rnd()), ang = q[2] * 180 / Math.PI;
  (barsByFam[f] = barsByFam[f] || []).push(`<g transform="translate(${f1(q[0])} ${f1(q[1])}) rotate(${f1(ang - 90)})"><rect class="bar" x="-1.7" y="${f1(-h / 2)}" width="3.4" height="${f1(h)}" rx="1.7" style="animation-delay:-${((t * 0.42) % 2.6).toFixed(2)}s"/></g>`);
}
Object.keys(barsByFam).forEach(f => add(`<g fill="${fam[f].color}" opacity=".92">${barsByFam[f].join('')}</g>`));
// centre line: the exact path the dots sit on
add(`<polyline points="${pts(0, baseT).join(' ')}" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.2"/>`);
// sound arriving: light travels from the outer rim to the centre
const rev = pts(0, baseT).reverse().join(' ');
[0, 6].forEach(b => {
  add(`<polyline class="pulse" pathLength="1000" style="animation-delay:-${12 - b}s" points="${rev}" fill="none" stroke="#fff" stroke-width="18" stroke-linecap="round" opacity=".45" filter="url(#b8)"/>`);
  add(`<polyline class="pulse" pathLength="1000" style="animation-delay:-${12 - b}s" points="${rev}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);
});
// per project: a signal line to the centre, a ripple on the dot, and the dot itself (all on the centre line)
items.forEach((it, i) => {
  const q = P(it.t), c = fam[it.family].color, d = (i * SLOT).toFixed(1);
  add(`<line class="sig" style="animation-delay:${d}s" x1="${f1(q[0])}" y1="${f1(q[1])}" x2="${cx}" y2="${cy}" stroke="${c}" stroke-width="1.2" stroke-dasharray="2 5"/>`);
});
items.forEach((it, i) => {
  const q = P(it.t), c = fam[it.family].color, d = (i * SLOT).toFixed(1);
  add(`<g><title>${esc(it.name)}: ${esc(it.desc)}</title>` +
    `<circle class="hit" style="animation-delay:${d}s" cx="${f1(q[0])}" cy="${f1(q[1])}" r="9" fill="none" stroke="${c}" stroke-width="2.5"/>` +
    `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="9.5" fill="#09090f" stroke="${c}" stroke-width="2"/>` +
    `<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="4.5" fill="#fff"/></g>`);
});
// live-caption centre: one project at a time
items.forEach((it, i) => {
  const c = fam[it.family].color, lines = wrap(it.desc, 27);
  const y0 = cy - 34 - lines.length * 6;
  add(`<g class="cap" style="animation-delay:${(i * SLOT).toFixed(1)}s">` +
    `<text class="cf" x="${cx}" y="${y0}" fill="${c}">${esc(fam[it.family].name.toUpperCase())}</text>` +
    `<text class="cn" x="${cx}" y="${y0 + 32}">${esc(it.name)}</text>` +
    lines.map((l, k) => `<text class="cd" x="${cx}" y="${y0 + 56 + k * 18}">${esc(l)}</text>`).join('') + `</g>`);
});
add(`<text class="idle" x="${cx}" y="${cy + 6}">${items.length} projects</text><text class="idle" style="font-size:13px;fill:#a9a9bd;font-weight:500" x="${cx}" y="${cy + 30}">full list below</text>`);
// legend
let lx = 56;
data.families.slice().reverse().forEach(f => {
  const n = items.filter(i => i.family === f.id).length, label = `${f.name.toLowerCase()} ${n}`, w = Math.round(label.length * 7.4 + 36);
  add(`<rect x="${lx}" y="1110" width="${w}" height="30" rx="15" fill="${f.color}" fill-opacity=".14" stroke="${f.color}" stroke-opacity=".7"/><circle cx="${lx + 15}" cy="1125" r="4.5" fill="${f.color}"/><text class="k" x="${lx + 27}" y="1129.5">${esc(label)}</text>`);
  lx += w + 10;
});
add(`</svg>`);

// ---- README ----
const md = [];
md.push(`<!-- Generated by generate.mjs from projects.json. Edit those, not this file. -->`);
md.push(`## Hi, I'm Suresh 🦻\n`);
md.push(`Part cyborg, thanks to my cochlear implant. I've been building software since 1993, and I'm profoundly deaf.\nReading is how I work, so I care about two things: text that doesn't get lost, and software that keeps\nyour data on your own machine.\n`);
md.push(`Everything below is open source (Apache-2.0 or MIT), runs locally, and needs no account.\n`);
md.push(`<p align="center"><img src="cochlea.svg" alt="hear me out. Deaf dev, cochlear implant, coding since 1993. ${items.length} open-source projects as dots on a spiral of equalizer bars shaped like a cochlea, lighting up one at a time with a live caption in the centre: accessibility at the centre, then apps, developer tools, documents and data, and security on the outer turn. Full list below." width="100%"></p>\n`);
md.push(`<p align="center"><sub>செவி (sevi) means ear. The spiral is a cochlea: sound comes in from the outside and ends at the centre, where accessibility sits.</sub></p>\n`);
md.push(`---\n`);
// A featured project gets its own section above the tables, and still counts as a dot on the spiral.
for (const p of items.filter(i => i.featured)) {
  md.push(`### New: ${p.name}\n`);
  md.push(`**[${p.name}](${repoUrl(p)})** · ${p.desc}\n`);
  md.push(`You write what a function promises. ${p.name} tries to prove it for every allowed input, and when it can break,\nshows you the input. Made for a time when AI writes both the code and its tests.\n`);
  md.push(`[Try it](${repoUrl(p)}#try-it) · [Tell me where you got stuck](${repoUrl(p)}/discussions/153) · [![NuGet](https://img.shields.io/nuget/dt/${p.nuget}?label=NuGet)](https://www.nuget.org/packages/${p.nuget})\n`);
}
for (const f of data.families) {
  const rows = items.filter(i => i.family === f.id && !i.featured);
  md.push(`### ${f.name}\n`);
  md.push(`${f.blurb}\n`);
  md.push(`| Project | What it does | Get it |\n|---|---|---|`);
  for (const p of rows) {
    const get = p.nuget
      ? `[![NuGet](https://img.shields.io/nuget/dt/${p.nuget}?label=NuGet)](https://www.nuget.org/packages/${p.nuget})`
      : p.link ? `[${p.link.label}](${p.link.url})` : 'Source';
    md.push(`| **[${p.name}](${repoUrl(p)})** | ${p.desc} | ${get} |`);
  }
  md.push('');
}
const write = (name, text) => { const tmp = join(dir, `.${name}.tmp`); writeFileSync(tmp, text, 'utf8'); renameSync(tmp, join(dir, name)); };
write('cochlea.svg', out.join('\n') + '\n');
write('README.md', md.join('\n') + '\n');
console.log(`ok: ${items.length} projects, cochlea.svg ${(out.join('\n').length / 1024).toFixed(0)} KB`);
