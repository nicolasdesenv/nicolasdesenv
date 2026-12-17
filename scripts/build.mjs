import { writeFile, mkdir, readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "dist");
const USER = process.env.PROFILE_USER || "nicolasdesenv";
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
const PYTHON = process.env.PYTHON || "python3";

const FEATURED = ["valorant-linux-compatibility", "creative-for-linux", "appbay-launchpad", "dual-boot-hibernation"];
const DESCRIPTIONS = {
  "valorant-linux-compatibility": "Pesquisa e scripts sobre a compatibilidade do Valorant no Linux.",
  "creative-for-linux": "Photoshop, Illustrator, Lightroom e outros apps web da Adobe rodando no Linux como app nativo.",
  "appbay-launchpad": "Launcher no estilo Launchpad do macOS para o KDE Plasma 6.",
  "dual-boot-hibernation": "Hiberna o Linux, reinicia no Windows e volta com tudo aberto. CachyOS, niri e Secure Boot.",
};

const COPY = {
  role: "FUNDADOR · CUSH CREATIVE",
  first: "Nicolas",
  last: "Kennedy",
  lede: ["Música, marca e vídeo para", "artistas, criadores e empresas."],
  site: "CUSHCREATIVE.COM.BR",
  workshopTitle: "Projetos",
  ledgerTitle: "Contribuições",
  closing: "Entra. A casa é sua.",
  contact: "CUSHCREATIVE.COM.BR   ·   @CUSH.CREATIVE",
};

const FONTS = {
  ys: { file: "young-serif.woff2", family: "'Young Serif',Georgia,serif" },
  fr: { file: "fraunces.woff2", family: "'Fraunces',Georgia,serif" },
  fi: { file: "fraunces-italic.woff2", family: "'Fraunces',Georgia,serif", style: "italic" },
  is: { file: "instrument-sans.woff2", family: "'Instrument Sans',Helvetica,Arial,sans-serif" },
  isb: { file: "instrument-sans-semibold.woff2", family: "'Instrument Sans',Helvetica,Arial,sans-serif", weight: 600 },
  cv: { file: "caveat.woff2", family: "'Caveat','Segoe Print',cursive" },
  bs: { file: "big-shoulders.woff2", family: "'Big Shoulders Display',Impact,sans-serif" },
  ab: { file: "archivo-black.woff2", family: "'Archivo Black',Impact,sans-serif" },
  sm: { file: "space-mono.woff2", family: "'Space Mono',ui-monospace,monospace" },
  st: { file: "stardos-stencil.woff2", family: "'Stardos Stencil',Georgia,serif" },
};

const THEMES = {
  dark: {
    bg: "#0E0906",
    panel: "#1C130D",
    wood: "#2A1B12",
    line: "#3B2A1D",
    rule: "#EBDDC3",
    text: "#EBDDC3",
    muted: "#A8977C",
    accent: "#F2B65A",
    luz: "#FFB547",
    folha: "#22160E",
    grain: 0.09,
    vignette: 0.55,
    levels: ["#21160F", "#4A3016", "#8A5A1E", "#D18F35", "#FFCF7A"],
    frame: "#24170F",
    floor: "#160E09",
  },
  light: {
    bg: "#F2EADB",
    panel: "#FBF5E7",
    wood: "#E4D6BC",
    line: "#D8C9AD",
    rule: "#1B1A1F",
    text: "#1B1A1F",
    muted: "#6B6257",
    accent: "#E2442F",
    luz: "#FFB547",
    folha: "#22160E",
    grain: 0.12,
    vignette: 0,
    levels: ["#E6DCC8", "#F1CB8A", "#E8A23A", "#E2442F", "#1B1A1F"],
    frame: "#D9C8A8",
    floor: "#E6DAC3",
  },
};

const EASE = "cubic-bezier(.2,0,0,1)";
const SPRING = "cubic-bezier(.3,1.5,.5,1)";
const MONTHS = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (n) => n.toLocaleString("pt-BR");
const r1 = (n) => Math.round(n * 10) / 10;

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const subsetCache = new Map();
function subsetFont(key, chars) {
  const text = [...new Set(chars)].sort().join("");
  const id = `${key}:${text}`;
  if (subsetCache.has(id)) return subsetCache.get(id);
  const res = spawnSync(PYTHON, [join(ROOT, "scripts", "subset.py"), join(ROOT, "fonts", FONTS[key].file)], { input: text, maxBuffer: 1 << 26 });
  if (res.status !== 0) throw new Error(`subset ${key}: ${res.stderr}`);
  const b64 = res.stdout.toString();
  subsetCache.set(id, b64);
  return b64;
}

class Doc {
  constructor(theme) {
    this.t = theme;
    this.used = {};
  }
  text(cls, str, attrs = "") {
    for (const k of cls.split(/\s+/)) if (FONTS[k]) this.used[k] = (this.used[k] || "") + str;
    return `<text class="${cls}" ${attrs}>${esc(str)}</text>`;
  }
  fontCss() {
    return Object.entries(this.used)
      .map(([k, chars]) => {
        const f = FONTS[k];
        const fam = `f-${k}`;
        return `@font-face{font-family:'${fam}';src:url(data:font/woff2;base64,${subsetFont(k, chars)}) format('woff2');font-style:${f.style || "normal"};font-weight:${f.weight || 400}}
.${k}{font-family:'${fam}',${f.family};font-style:${f.style || "normal"};font-weight:${f.weight || 400}}`;
      })
      .join("\n");
  }
  render(w, h, body, style, label) {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="${esc(label)}">
<style>
${this.fontCss()}
text{fill:${this.t.text}}
.muted{fill:${this.t.muted}}
.accent{fill:${this.t.accent}}
.rise{animation:rise 1.1s ${EASE} both}
.fade{animation:fade 1.2s ease-out both}
.ink{animation:ink 1.4s ${EASE} both}
@keyframes rise{from{opacity:0;transform:translateY(18px)}}
@keyframes fade{from{opacity:0}}
@keyframes ink{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
${style}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${body}
</svg>
`;
  }
}

function grainDefs(t, id = "grain") {
  return `<filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" stitchTiles="stitch"/><feColorMatrix type="matrix" values="0 0 0 0 ${t === THEMES.dark ? 1 : 0.1}  0 0 0 0 ${t === THEMES.dark ? 0.92 : 0.08}  0 0 0 0 ${t === THEMES.dark ? 0.8 : 0.05}  0 0 0 ${t.grain} 0"/></filter>
<radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${t.vignette}"/></radialGradient>`;
}

function backdrop(t, w, h, rx = 26) {
  return `<rect width="${w}" height="${h}" rx="${rx}" fill="${t.bg}"/>
<rect width="${w}" height="${h}" rx="${rx}" filter="url(#grain)"/>
${t.vignette ? `<rect width="${w}" height="${h}" rx="${rx}" fill="url(#vig)"/>` : ""}`;
}

function roughH(x1, x2, y, th, seed, fill) {
  const r = rng(seed);
  const n = Math.max(6, Math.round((x2 - x1) / 40));
  const top = [], bot = [];
  for (let i = 0; i <= n; i++) {
    const x = x1 + ((x2 - x1) * i) / n;
    const taper = i === 0 || i === n ? 0.25 : 1;
    top.push(`${r1(x)} ${r1(y - (th / 2) * taper - (r() - 0.5) * th * 0.7)}`);
    bot.push(`${r1(x)} ${r1(y + (th / 2) * taper + (r() - 0.5) * th * 0.7)}`);
  }
  return `<path d="M${top.join("L")}L${bot.reverse().join("L")}Z" fill="${fill}"/>`;
}

function roughV(x, y1, y2, th, seed, fill) {
  const r = rng(seed);
  const n = Math.max(6, Math.round((y2 - y1) / 40));
  const l = [], rr = [];
  for (let i = 0; i <= n; i++) {
    const y = y1 + ((y2 - y1) * i) / n;
    const taper = i === 0 || i === n ? 0.25 : 1;
    l.push(`${r1(x - (th / 2) * taper - (r() - 0.5) * th * 0.7)} ${r1(y)}`);
    rr.push(`${r1(x + (th / 2) * taper + (r() - 0.5) * th * 0.7)} ${r1(y)}`);
  }
  return `<path d="M${l.join("L")}L${rr.reverse().join("L")}Z" fill="${fill}"/>`;
}

async function logoMarkup(t) {
  let s = await readFile(join(ROOT, "brand", "cush-logo.svg"), "utf8");
  s = s.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  s = s.replace(/var\(--logo-luz,#ffb547\)/g, t.luz).replace(/var\(--logo-folha,#22160e\)/g, t.folha).replace(/var\(--logo-fundo,#0e0906\)/g, t.bg);
  const closed = "M341.6 112L738.4 112V752L341.6 752Z";
  s = s.replace(
    '<path d="M341.6 112L611.424 160V707.2L341.6 752Z" fill="' + t.folha + '"/>',
    `<path d="${closed}" fill="${t.folha}"><animate attributeName="d" begin=".5s" dur="1.6s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".6 0 .1 1" values="${closed};M341.6 112L611.424 160V707.2L341.6 752Z"/></path>`
  );
  s = s.replace(
    /<circle cx="581.664" cy="451.2\d*" r="13.44\d*" fill="[^"]+"\/>/,
    `<circle cx="708" cy="451.2" r="13.44" fill="${t.luz}"><animate attributeName="cx" begin=".5s" dur="1.6s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".6 0 .1 1" values="708;581.66"/></circle>`
  );
  s = s.replace(
    /<path fill="([^"]+)" opacity="\.3" d="(M581\.424 752H738\.4L888\.4 930H461\.424Z)"\/>/,
    `<path fill="url(#beam)" opacity="0" d="$2"><animate attributeName="opacity" begin="1.4s" dur="1s" fill="freeze" values="0;.9"/><animate attributeName="opacity" begin="2.4s" dur="6s" repeatCount="indefinite" values=".9;.78;.95;.7;.9;.86;.9"/></path>`
  );
  s = s.replace(/<g fill="none" stroke="currentColor" stroke-width="9.5" stroke-linejoin="round">([\s\S]*?)<\/g>/, (m, inner) => {
    const paths = inner.match(/<path d="[^"]+"\/>/g) || [];
    const tw = paths
      .map((p, i) => p.replace("/>", `><animate attributeName="opacity" dur="${(2.6 + i * 0.9).toFixed(1)}s" begin="${(1.8 + i * 0.4).toFixed(1)}s" repeatCount="indefinite" values="1;.25;1"/></path>`))
      .join("");
    return `<g fill="none" stroke="currentColor" stroke-width="9.5" stroke-linejoin="round">${tw}</g>`;
  });
  return s;
}

function logoDefs(t) {
  return `<linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.luz}" stop-opacity=".55"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></linearGradient>
<radialGradient id="halo" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${t.luz}" stop-opacity="${t === THEMES.dark ? 0.22 : 0.18}"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></radialGradient>`;
}

async function header(t, mobile) {
  const d = new Doc(t);
  const W = mobile ? 600 : 1200;
  const H = mobile ? 936 : 600;
  const logo = await logoMarkup(t);
  const ls = mobile ? 0.5 : 0.56;
  const lx = mobile ? (W - 900 * ls) / 2 : 40;
  const ly = mobile ? 44 : 50;
  const tx = mobile ? 56 : 604;
  const ty = mobile ? 560 : 150;
  const nameSize = mobile ? 92 : 92;
  const ruleEnd = mobile ? W - 56 : W - 64;

  const body = `
<defs>${grainDefs(t)}${logoDefs(t)}</defs>
${backdrop(t, W, H)}
<g class="fade" style="animation-delay:.2s">
  ${roughH(26, W - 26, 26, 2.2, 11, t.rule + "55")}
  ${roughH(26, W - 26, H - 26, 2.2, 12, t.rule + "55")}
  ${roughV(26, 26, H - 26, 2.2, 13, t.rule + "55")}
  ${roughV(W - 26, 26, H - 26, 2.2, 14, t.rule + "55")}
</g>
<ellipse cx="${lx + 540 * ls - 90 * ls}" cy="${ly + 430 * ls - 80 * ls}" rx="${360 * ls * 1.4}" ry="${380 * ls * 1.2}" fill="url(#halo)">
  <animate attributeName="opacity" dur="7s" repeatCount="indefinite" values="1;.75;1;.85;1"/>
</ellipse>
<g transform="translate(${r1(lx)} ${ly}) scale(${ls}) translate(-90 -80)" style="color:${t.text}">
  ${logo}
</g>
<g transform="translate(${tx} ${ty})">
  <g class="rise" style="animation-delay:1.2s">${d.text("isb", COPY.role, `x="0" y="0" font-size="14" letter-spacing="4.2" class="isb accent"`)}</g>
  <g class="ink" style="animation-delay:1.35s">${d.text("ys", COPY.first, `x="-4" y="${nameSize + 6}" font-size="${nameSize}" letter-spacing="-1"`)}</g>
  <g class="ink" style="animation-delay:1.55s">${d.text("ys", COPY.last, `x="-4" y="${nameSize * 2 + 2}" font-size="${nameSize}" letter-spacing="-1"`)}</g>
  <g class="rise" style="animation-delay:1.9s">
    ${d.text("fi muted", COPY.lede[0], `x="0" y="${nameSize * 2 + 62}" font-size="29"`)}
    ${d.text("fi muted", COPY.lede[1], `x="0" y="${nameSize * 2 + 98}" font-size="29"`)}
  </g>
</g>
<g class="fade" style="animation-delay:2.2s">${roughH(tx, ruleEnd, ty + nameSize * 2 + 140, 2.4, 21, t.rule + "88")}</g>
${mobile ? "" : `<g class="fade" style="animation-delay:2.6s">${d.text("isb muted", COPY.site, `x="${W - 64}" y="${H - 58}" font-size="12" letter-spacing="3.4" text-anchor="end"`)}</g>`}
`;
  return d.render(W, H, body, "", `Nicolas Kennedy, fundador da Cush Creative`);
}

function door(d, t, kind, x, y, w, h, i) {
  const r = rng(100 + i);
  const knob = (cx0, cy0) => {
    const cx = cx0, cy = y + h * 0.74;
    return `<circle cx="${cx}" cy="${cy}" r="9" fill="#C9973F"/><circle cx="${cx - 2.5}" cy="${cy - 2.5}" r="3" fill="#F6D58C"/>`;
  };
  const frame = `<rect x="${x - 12}" y="${y - 12}" width="${w + 24}" height="${h + 12}" rx="3" fill="${t.frame}"/>`;
  const slit = `<rect x="${x + 8}" y="${y + h - 3}" width="${w - 16}" height="5" rx="2" fill="${t.luz}" filter="url(#soft)"><animate attributeName="opacity" dur="4s" begin="${(i * 1).toFixed(1)}s" repeatCount="indefinite" values=".35;1;.35"/></rect>`;
  const spill = `<path d="M${x + 8} ${y + h + 2}L${x + w - 8} ${y + h + 2}L${x + w + 12} ${y + h + 36}L${x - 12} ${y + h + 36}Z" fill="url(#spill)"><animate attributeName="opacity" dur="4s" begin="${(i * 1).toFixed(1)}s" repeatCount="indefinite" values=".3;.9;.3"/></path>`;
  let slab = "";
  const cx = x + w / 2;
  if (kind === "estudio") {
    const bulbs = [];
    const inset = 14, step = 19;
    const per = [];
    for (let px = x + inset; px <= x + w - inset; px += step) per.push([px, y + inset]);
    for (let py = y + inset + step; py <= y + h - inset; py += step) per.push([x + w - inset, py]);
    for (let px = x + w - inset - step; px >= x + inset; px -= step) per.push([px, y + h - inset]);
    for (let py = y + h - inset - step; py > y + inset; py -= step) per.push([x + inset, py]);
    per.forEach(([bx, by], k) => bulbs.push(`<circle cx="${r1(bx)}" cy="${r1(by)}" r="3.2" fill="#FFD68A"><animate attributeName="opacity" dur="1.6s" begin="${((k % 8) * 0.2).toFixed(1)}s" repeatCount="indefinite" values="1;.2;1"/></circle>`));
    slab = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#quilt)"/>
${bulbs.join("")}
<g transform="rotate(-4 ${cx} ${y + h * 0.42})">
  <rect x="${x + 22}" y="${y + h * 0.3}" width="${w - 44}" height="96" rx="4" fill="#120B08"/>
  ${d.text("bs", "ESTÚDIO", `x="${cx}" y="${y + h * 0.3 + 52}" font-size="44" letter-spacing="1" text-anchor="middle" fill="#F3E6CF" style="fill:#F3E6CF"`)}
  ${d.text("cv", "beats, mix e produção", `x="${cx}" y="${y + h * 0.3 + 80}" font-size="21" text-anchor="middle" style="fill:#F3E6CF"`)}
</g>
${knob(x + w - 34, y + h * 0.58)}`;
  } else if (kind === "atelie") {
    const grain = Array.from({ length: 9 }, (_, k) => {
      const gx = x + 14 + k * ((w - 28) / 8) + (r() - 0.5) * 8;
      return `<path d="M${r1(gx)} ${y + 8}C${r1(gx + 6)} ${y + h * 0.3} ${r1(gx - 6)} ${y + h * 0.7} ${r1(gx + 3)} ${y + h - 8}" stroke="#B98D55" stroke-width="1.2" opacity=".5"/>`;
    }).join("");
    const drip = (x0, x1, base, color, k) => {
      const n = 5, pts = [];
      for (let j = 0; j <= n; j++) {
        const px = x0 + ((x1 - x0) * j) / n;
        pts.push([px, base + (j % 2 ? 22 + r() * 34 : 4 + r() * 8)]);
      }
      let dd = `M${x0} ${y}L${x0} ${r1(pts[0][1])}`;
      for (let j = 1; j < pts.length; j++) {
        const [px, py] = pts[j], [qx] = pts[j - 1];
        dd += `C${r1(qx + 6)} ${r1(py + 6)} ${r1(px - 6)} ${r1(py + 6)} ${r1(px)} ${r1(py)}`;
      }
      dd += `L${x1} ${y}Z`;
      return `<path class="drip" style="animation-delay:${(0.6 + k * 0.3).toFixed(1)}s" d="${dd}" fill="${color}"/>`;
    };
    slab = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#D9B27C"/>${grain}
${drip(x, x + w * 0.42, y + 28, "#E2442F", 0)}${drip(x + w * 0.58, x + w, y + 24, "#2747C9", 1)}
<path d="M${x + w * 0.2} ${y + h}C${x + w * 0.24} ${y + h - 26} ${x + w * 0.5} ${y + h - 30} ${x + w * 0.56} ${y + h}Z" fill="#E8B23A"/>
<g transform="rotate(3 ${cx} ${y + h * 0.42})">
  <rect x="${x + 22}" y="${y + h * 0.3}" width="${w - 44}" height="98" fill="#FBF5E7"/>
  <rect x="${cx - 26}" y="${y + h * 0.3 - 9}" width="52" height="18" fill="#E8D9B0" opacity=".85"/>
  ${d.text("fr", "Ateliê", `x="${cx}" y="${y + h * 0.3 + 54}" font-size="40" text-anchor="middle" style="fill:#1B1A1F"`)}
  ${d.text("cv", "logo, identidade e branding", `x="${cx}" y="${y + h * 0.3 + 82}" font-size="17" text-anchor="middle" style="fill:#E2442F"`)}
</g>
${knob(x + w - 34, y + h * 0.58)}`;
  } else if (kind === "edicao") {
    const rivets = [];
    for (let k = 0; k < 9; k++) {
      const ry = y + 22 + k * ((h - 44) / 8);
      rivets.push(`<circle cx="${x + 14}" cy="${r1(ry)}" r="3" fill="#2B2B2B"/><circle cx="${x + w - 14}" cy="${r1(ry)}" r="3" fill="#2B2B2B"/>`);
    }
    const by = y + h * 0.26;
    slab = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0F0F0F"/>${rivets.join("")}
<g class="clap" style="transform-origin:${x + 26}px ${by}px">
  <rect x="${x + 26}" y="${by - 26}" width="${w - 52}" height="22" fill="url(#clapper)" transform="skewX(-8)" style="transform-box:fill-box"/>
</g>
<rect x="${x + 26}" y="${by}" width="${w - 52}" height="22" fill="url(#clapper)"/>
<rect x="${x + 26}" y="${by + 26}" width="${w - 52}" height="94" fill="#181818"/>
${d.text("ab", "SALA DE", `x="${x + 40}" y="${by + 60}" font-size="26" style="fill:#F5F5F0"`)}
${d.text("ab", "EDIÇÃO", `x="${x + 40}" y="${by + 92}" font-size="26" style="fill:#F5F5F0"`)}
${d.text("sm", "Reels, TikTok e YouTube", `x="${x + 40}" y="${by + 112}" font-size="11" style="fill:#FF2D2D"`)}
<circle cx="${x + 34}" cy="${y + h - 34}" r="6" fill="#FF2D2D"><animate attributeName="opacity" dur="1.2s" repeatCount="indefinite" values="1;1;.15;.15" keyTimes="0;.5;.5;1"/></circle>
${d.text("sm", "REC", `x="${x + 46}" y="${y + h - 29.5}" font-size="12" style="fill:#FF2D2D"`)}
${knob(x + w - 34, y + h * 0.62)}`;
  } else {
    const plateY = y + h * 0.3;
    slab = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3A2418"/>
<rect x="${x + 20}" y="${y + 20}" width="${w - 40}" height="${h * 0.36}" rx="2" stroke="#2A190F" stroke-width="3"/>
<rect x="${x + 20}" y="${y + h * 0.36 + 34}" width="${w - 40}" height="${h * 0.58 - 40}" rx="2" stroke="#2A190F" stroke-width="3"/>
<circle cx="${cx}" cy="${plateY - 36}" r="3.5" fill="#C9973F"/>
<g class="swing" style="transform-origin:${cx}px ${plateY - 36}px">
  <path d="M${cx} ${plateY - 36}L${cx - 58} ${plateY}M${cx} ${plateY - 36}L${cx + 58} ${plateY}" stroke="#C9B48A" stroke-width="1.6"/>
  <rect x="${cx - 84}" y="${plateY}" width="168" height="70" rx="5" fill="#D6A64A"/>
  <rect x="${cx - 78}" y="${plateY + 6}" width="156" height="58" rx="3" stroke="#8C6420" stroke-width="1.4"/>
  ${d.text("st", "OFICINA", `x="${cx}" y="${plateY + 46}" font-size="30" letter-spacing="3" text-anchor="middle" style="fill:#2A190F"`)}
</g>
${d.text("cv", "sites, apps e código", `x="${cx}" y="${plateY + 112}" font-size="22" text-anchor="middle" style="fill:#EBDDC3"`)}
${knob(x + w - 34, y + h * 0.58)}`;
  }
  return `<g class="door" style="animation-delay:${(0.25 + i * 0.15).toFixed(2)}s">${spill}${frame}<clipPath id="dc${i}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#dc${i})">${slab}</g>${slit}</g>`;
}

function house(t, mobile) {
  const d = new Doc(t);
  const W = mobile ? 600 : 1200;
  const dw = mobile ? 236 : 236, dh = mobile ? 330 : 330, gap = mobile ? 56 : 46;
  const cols = mobile ? 2 : 4;
  const totalW = cols * dw + (cols - 1) * gap;
  const x0 = (W - totalW) / 2;
  const top = 64;
  const rows = 4 / cols;
  const H = top + rows * dh + (rows - 1) * 70 + 76;
  const kinds = ["estudio", "atelie", "edicao", "oficina"];
  const doors = kinds
    .map((k, i) => {
      const c = i % cols, rI = Math.floor(i / cols);
      return door(d, t, k, x0 + c * (dw + gap), top + rI * (dh + 70), dw, dh, i);
    })
    .join("\n");
  const floors = Array.from({ length: rows }, (_, rI) => roughH(40, W - 40, top + rI * (dh + 70) + dh + 1, 3, 40 + rI, t.rule + "66")).join("");
  const body = `
<defs>${grainDefs(t)}
  <pattern id="quilt" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="26" height="26" fill="#6E1E2B"/><path d="M0 0H26M0 0V26" stroke="#4F121D" stroke-width="2.4"/><circle cx="0" cy="0" r="2.2" fill="#3A0C14"/></pattern>
  <pattern id="clapper" width="28" height="22" patternUnits="userSpaceOnUse"><rect width="28" height="22" fill="#F5F5F0"/><path d="M0 22L14 0H28L14 22Z" fill="#111"/></pattern>
  <filter id="soft" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="3"/></filter>
  <linearGradient id="spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.luz}" stop-opacity=".35"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></linearGradient>
</defs>
${backdrop(t, W, H)}
<g class="fade" style="animation-delay:.2s">${floors}</g>
${doors}`;
  const style = `
.door{animation:rise 1.1s ${EASE} both}
.drip{animation:drip 1.6s ${EASE} both;transform-box:fill-box;transform-origin:top}
@keyframes drip{from{transform:scaleY(.25)}}
.clap{animation:clap 3.2s ${EASE} infinite}
@keyframes clap{0%,70%{transform:rotate(-14deg)}78%{transform:rotate(0)}84%{transform:rotate(-3deg)}90%,100%{transform:rotate(0)}}
.swing{animation:swing 4.5s ease-in-out infinite}
@keyframes swing{0%,100%{transform:rotate(-3.5deg)}50%{transform:rotate(3.5deg)}}`;
  return d.render(W, H, body, style, "A casa: Estúdio de música, Ateliê, Sala de edição e Oficina");
}

function wrap(text, max, lines) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  const out = [""];
  for (const w of words) {
    const cur = out[out.length - 1];
    if ((cur + " " + w).trim().length > max) {
      if (out.length === lines) {
        out[out.length - 1] = cur.replace(/[\s,.;:—-]*$/, "") + "…";
        return out;
      }
      out.push(w);
    } else out[out.length - 1] = (cur + " " + w).trim();
  }
  return out;
}

function workshop(t, repos, mobile) {
  const d = new Doc(t);
  const W = mobile ? 600 : 1200;
  const pad = mobile ? 44 : 64;
  const top = 132;
  const rowH = mobile ? 168 : 112;
  const H = top + repos.length * rowH + 36;
  const rows = repos
    .map((r, i) => {
      const y = top + i * rowH;
      const desc = DESCRIPTIONS[r.name] || r.description || "";
      const lines = wrap(desc, mobile ? 44 : 104, mobile ? 2 : 1);
      const meta = [r.primaryLanguage?.name, `★ ${r.stargazerCount}`, r.isFork ? "FORK" : null].filter(Boolean).join("   ·   ").toUpperCase();
      const num = String(i + 1).padStart(2, "0");
      const nx = pad + (mobile ? 70 : 96);
      return `<g class="row" style="animation-delay:${(0.35 + i * 0.14).toFixed(2)}s">
  ${roughH(pad, W - pad, y, 2, 60 + i, t.rule + "55")}
  ${d.text("ys accent", num, `x="${pad}" y="${y + 58}" font-size="${mobile ? 38 : 46}"`)}
  ${d.text("fr", r.name, `x="${nx}" y="${y + 46}" font-size="${mobile ? 27 : 30}" letter-spacing="-.3"`)}
  ${lines.map((l, k) => d.text("is muted", l, `x="${nx}" y="${y + (mobile ? 80 : 78) + k * 25}" font-size="${mobile ? 19 : 17}"`)).join("")}
  ${mobile
    ? d.text("isb muted", meta, `x="${nx}" y="${y + 80 + lines.length * 25 + 16}" font-size="12" letter-spacing="2.6"`)
    : d.text("isb muted", meta, `x="${W - pad}" y="${y + 44}" font-size="12" letter-spacing="2.6" text-anchor="end"`)}
</g>`;
    })
    .join("\n");
  const body = `
<defs>${grainDefs(t)}</defs>
${backdrop(t, W, H)}
<g class="ink" style="animation-delay:.25s">${d.text("fi", COPY.workshopTitle, `x="${pad - 2}" y="92" font-size="${mobile ? 40 : 44}"`)}</g>
${rows}
<g class="fade" style="animation-delay:.9s">${roughH(pad, W - pad, top + repos.length * rowH, 2, 99, t.rule + "55")}</g>`;
  const style = `.row{animation:row 1.2s ${EASE} both}@keyframes row{from{opacity:0;clip-path:inset(0 100% 0 0)}to{opacity:1;clip-path:inset(0 0 0 0)}}`;
  return d.render(W, H, body, style, `Projetos: ${repos.map((r) => r.name).join(", ")}`);
}

function stats(days) {
  const today = new Date().toISOString().slice(0, 10);
  const valid = days.filter((x) => x.date <= today);
  let longest = 0, run = 0;
  for (const x of valid) {
    run = x.contributionCount > 0 ? run + 1 : 0;
    longest = Math.max(longest, run);
  }
  let current = 0, i = valid.length - 1;
  if (i >= 0 && valid[i].contributionCount === 0) i--;
  for (; i >= 0 && valid[i].contributionCount > 0; i--) current++;
  return { longest, current, active: valid.filter((x) => x.contributionCount > 0).length };
}

const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };

function ledger(t, cal, mobile) {
  const d = new Doc(t);
  const W = mobile ? 600 : 1200;
  const weeks = mobile ? cal.weeks.slice(-24) : cal.weeks;
  const step = mobile ? 21 : 19.6, cell = mobile ? 16 : 15;
  const gx = mobile ? 84 : 98, gy = mobile ? 168 : 176;
  const gridW = weeks.length * step;
  const s = stats(cal.weeks.flatMap((w) => w.contributionDays));
  const r = rng(5);

  let last = -1;
  const months = weeks
    .map((w, wi) => {
      const m = Number(w.contributionDays[0].date.slice(5, 7)) - 1;
      if (m === last) return "";
      last = m;
      if (wi === 0 && weeks[2] && Number(weeks[2].contributionDays[0].date.slice(5, 7)) - 1 !== m) return "";
      if (wi > weeks.length - 3) return "";
      return d.text("fi muted", MONTHS[m], `x="${r1(gx + wi * step)}" y="${gy - 16}" font-size="16"`);
    })
    .join("");

  const cells = weeks
    .map((w, wi) =>
      w.contributionDays
        .map((x) => {
          const lv = LEVEL[x.contributionLevel] ?? 0;
          const cx = gx + wi * step, cy = gy + x.weekday * step;
          const rot = ((r() - 0.5) * 9).toFixed(1);
          const sz = cell + (r() - 0.5) * 1.6;
          const delay = (0.3 + wi * 0.022 + x.weekday * 0.01).toFixed(3);
          return `<g transform="rotate(${rot} ${r1(cx + cell / 2)} ${r1(cy + cell / 2)})"><rect class="c" style="animation-delay:${delay}s" x="${r1(cx)}" y="${r1(cy)}" width="${r1(sz)}" height="${r1(sz)}" rx="3" fill="${t.levels[lv]}"><title>${x.contributionCount} em ${x.date.split("-").reverse().join("/")}</title></rect></g>`;
        })
        .join("")
    )
    .join("");

  const days = [["seg", 1], ["qua", 3], ["sex", 5]].map(([n, k]) => d.text("fi muted", n, `x="${gx - 16}" y="${gy + k * step + 12}" font-size="15" text-anchor="end"`)).join("");


  const kpis = [
    [fmt(cal.totalContributions), "CONTRIBUIÇÕES NO ANO"],
    [String(s.longest), "DIAS SEGUIDOS, NO MÁXIMO"],
    [String(s.current), s.current === 1 ? "DIA SEGUIDO, AGORA" : "DIAS SEGUIDOS, AGORA"],
    [fmt(s.active), "DIAS COM CONTRIBUIÇÃO"],
  ];
  const cols = mobile ? 2 : 4;
  const kW = (mobile ? W - 2 * 44 : gridW) / cols;
  const kx0 = mobile ? 44 : gx;
  const ky0 = gy + 7 * step + (mobile ? 130 : 92);
  const kpi = kpis
    .map(([v, l], i) => {
      const c = i % cols, rr = Math.floor(i / cols);
      const x = kx0 + c * kW + (c ? 28 : 0);
      const y = ky0 + rr * 108;
      return `<g class="rise" style="animation-delay:${(1.5 + i * 0.12).toFixed(2)}s">
  ${c ? roughV(kx0 + c * kW, y - 52, y + 26, 1.6, 80 + i, t.rule + "55") : ""}
  ${d.text(i === 0 ? "ys accent" : "ys", v, `x="${x}" y="${y}" font-size="${mobile ? 50 : 54}" letter-spacing="-1"`)}
  ${d.text("isb muted", l, `x="${x}" y="${y + 28}" font-size="${mobile ? 11 : 11.5}" letter-spacing="2.2"`)}
</g>`;
    })
    .join("");
  const H = ky0 + (mobile ? 108 + 76 : 76);
  const legendX = (mobile ? W - 44 - 40 : gx + gridW) - 5 * 20;
  const legendY = mobile ? gy + 7 * step + 34 : 90;

  const body = `
<defs>${grainDefs(t)}
  <radialGradient id="lamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${t.luz}" stop-opacity="${t === THEMES.dark ? 0.32 : 0.26}"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></radialGradient>
  <clipPath id="gclip"><rect x="${gx - 20}" y="${gy - 20}" width="${gridW + 40}" height="${7 * step + 40}"/></clipPath>
</defs>
${backdrop(t, W, H)}
<g class="ink" style="animation-delay:.25s">${d.text("fi", COPY.ledgerTitle, `x="${mobile ? 42 : 62}" y="92" font-size="${mobile ? 40 : 44}"`)}</g>
<g class="fade" style="animation-delay:.4s">
  ${d.text("fi muted", "menos", `x="${legendX - 12}" y="${legendY}" font-size="15" text-anchor="end"`)}
  ${t.levels.map((c, i) => `<rect x="${legendX + i * 20}" y="${legendY - 13}" width="14" height="14" rx="3" fill="${c}" transform="rotate(${(i % 2 ? 4 : -3)} ${legendX + i * 20 + 7} ${legendY - 6})"/>`).join("")}
  ${d.text("fi muted", "mais", `x="${legendX + 5 * 20 + 6}" y="${legendY}" font-size="15"`)}
</g>
<g class="fade" style="animation-delay:.3s">${months}${days}</g>
<g>${cells}</g>
<g clip-path="url(#gclip)"><ellipse class="sweep" cx="${gx - 120}" cy="${gy + 3.5 * step}" rx="150" ry="110" fill="url(#lamp)"/></g>
${kpi}`;
  const style = `
.c{animation:stamp .55s ${SPRING} both;transform-box:fill-box;transform-origin:center}
@keyframes stamp{from{opacity:0;transform:scale(1.7)}}
.sweep{animation:sweep 9s ease-in-out 2s infinite}
@keyframes sweep{0%{transform:translateX(0)}50%{transform:translateX(${r1(gridW + 240)}px)}100%{transform:translateX(0)}}`;
  return d.render(W, H, body, style, `${cal.totalContributions} contribuições no último ano`);
}

function closing(t, mobile) {
  const d = new Doc(t);
  const W = mobile ? 600 : 1200, H = mobile ? 350 : 330;
  const cx = W / 2;
  const shadeY = 96;
  const body = `
<defs>${grainDefs(t)}
  <radialGradient id="bulb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${t.luz}" stop-opacity=".55"/><stop offset=".4" stop-color="${t.luz}" stop-opacity=".18"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></radialGradient>
  <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.luz}" stop-opacity="${t === THEMES.dark ? 0.22 : 0.3}"/><stop offset="1" stop-color="${t.luz}" stop-opacity="0"/></linearGradient>
</defs>
${backdrop(t, W, H)}
<g class="lamp" style="transform-origin:${cx}px 0px">
  <path d="M${cx - 34} ${shadeY + 34}L${cx + 34} ${shadeY + 34}L${cx + 170} ${H - 40}L${cx - 170} ${H - 40}Z" fill="url(#cone)"><animate attributeName="opacity" dur="6s" repeatCount="indefinite" values="1;.8;1;.7;1;.95;1"/></path>
  <line x1="${cx}" y1="0" x2="${cx}" y2="${shadeY}" stroke="${t.text}" stroke-opacity=".55" stroke-width="2"/>
  <circle cx="${cx}" cy="${shadeY + 36}" r="90" fill="url(#bulb)"><animate attributeName="opacity" dur="6s" repeatCount="indefinite" values="1;.8;1;.7;1;.95;1"/></circle>
  <path d="M${cx - 12} ${shadeY}L${cx + 12} ${shadeY}L${cx + 38} ${shadeY + 34}L${cx - 38} ${shadeY + 34}Z" fill="${t === THEMES.dark ? "#3A2418" : "#1B1A1F"}"/>
  <ellipse cx="${cx}" cy="${shadeY + 36}" rx="12" ry="7" fill="#FFE3A8"/>
</g>
<g class="ink" style="animation-delay:.4s">${d.text("ys", COPY.closing, `x="${cx}" y="${shadeY + 140}" font-size="${mobile ? 50 : 56}" text-anchor="middle"`)}</g>
<g class="rise" style="animation-delay:.9s">${d.text("isb muted", COPY.contact, `x="${cx}" y="${shadeY + 186}" font-size="${mobile ? 12 : 13}" letter-spacing="${mobile ? 2.4 : 3.6}" text-anchor="middle"`)}</g>`;
  const style = `.lamp{animation:lamp 7s ease-in-out infinite}@keyframes lamp{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}`;
  return d.render(W, H, body, style, COPY.closing);
}

async function gql(query, variables) {
  if (!TOKEN) throw new Error("GITHUB_TOKEN ausente");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "profile-build" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) throw new Error(JSON.stringify(json.errors));
  return json.data;
}

async function loadData() {
  const repoFields = FEATURED.map(
    (name, i) => `r${i}: repository(owner:$login, name:"${name}"){name url description isFork stargazerCount forkCount parent{nameWithOwner} primaryLanguage{name color}}`
  ).join("\n");
  const data = await gql(
    `query($login:String!){
      user(login:$login){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel weekday}}}}}
      ${repoFields}
    }`,
    { login: USER }
  );
  return { calendar: data.user.contributionsCollection.contributionCalendar, repos: FEATURED.map((_, i) => data[`r${i}`]).filter(Boolean) };
}

async function main() {
  await mkdir(OUT, { recursive: true });
  const { calendar, repos } = await loadData();
  const files = [];
  for (const [mode, t] of Object.entries(THEMES)) {
    for (const mobile of [false, true]) {
      const sfx = `${mode}${mobile ? "-mobile" : ""}`;
      files.push([`header-${sfx}.svg`, await header(t, mobile)]);
      files.push([`house-${sfx}.svg`, house(t, mobile)]);
      files.push([`workshop-${sfx}.svg`, workshop(t, repos, mobile)]);
      files.push([`ledger-${sfx}.svg`, ledger(t, calendar, mobile)]);
      files.push([`closing-${sfx}.svg`, closing(t, mobile)]);
    }
  }
  await Promise.all(files.map(([n, c]) => writeFile(join(OUT, n), c)));
  const kb = files.map(([n, c]) => `${n} ${(Buffer.byteLength(c) / 1024).toFixed(0)}KB`);
  console.log(kb.join("\n"));
  console.log(`ok: ${files.length} arquivos, ${calendar.totalContributions} contribuições`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
