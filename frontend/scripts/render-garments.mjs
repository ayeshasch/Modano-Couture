// Draws the grey garment templates and MODANO prints used for sample products and merch.
// Run from frontend/: node scripts/render-garments.mjs
// Then from the repo root: python backend/scripts/build_product_images.py
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";

const OUT = path.resolve("../backend/app/assets");
const W = 720;
const H = 900;

// Each garment: outline paths, then folds (soft lines) and seams (thin lines).
const G = {
  tee: {
    p: ["M255 170 Q360 225 465 170 L560 215 L640 370 L545 415 L512 360 Q520 560 516 760 Q360 785 204 760 Q200 560 208 360 L175 415 L80 370 L160 215 Z"],
    f: ["M212 380 Q240 470 222 600", "M508 380 Q480 470 500 600", "M300 740 Q320 640 305 560", "M430 745 Q410 650 425 570"],
    s: ["M255 170 Q360 240 465 170", "M247 176 Q360 262 473 176", "M206 742 Q360 767 514 742", "M95 350 L186 395", "M625 350 L534 395", "M208 360 Q196 290 200 225", "M512 360 Q524 290 520 225"],
  },
  hoodie: {
    p: ["M265 200 Q230 90 360 80 Q490 90 455 200 L565 250 Q640 430 650 690 L560 705 L520 430 L522 770 Q360 795 198 770 L200 430 L160 705 L70 690 Q80 430 155 250 Z"],
    f: ["M205 440 Q240 540 215 690", "M515 440 Q480 540 505 690", "M120 420 Q135 540 110 640", "M600 420 Q585 540 610 640", "M290 190 Q300 120 360 115 Q420 120 430 190"],
    s: ["M265 200 Q360 300 455 200", "M285 195 Q360 275 435 195", "M328 262 L322 370", "M392 262 L398 370", "M265 700 L300 560 L420 560 L455 700 Z", "M198 735 Q360 760 522 735", "M66 655 L163 670", "M654 655 L557 670"],
  },
  shirt: {
    p: ["M270 150 L360 205 L450 150 L555 200 Q625 380 640 620 L560 640 L515 420 Q525 600 520 770 Q360 800 200 770 Q195 600 205 420 L160 640 L80 620 Q95 380 165 200 Z"],
    f: ["M210 440 Q240 540 218 680", "M510 440 Q480 540 502 680", "M300 770 Q290 640 305 520", "M430 770 Q440 640 420 520", "M130 400 Q140 500 118 590", "M590 400 Q580 500 602 590"],
    s: ["M360 205 L360 786", "M376 214 L376 786", "M270 150 L318 270 L360 205 L402 270 L450 150", "M82 590 L165 610", "M638 590 L555 610", "M420 350 L485 350 L485 430 L452 446 L420 430 Z"],
    d: [[368, 300], [368, 390], [368, 480], [368, 570], [368, 660]],
  },
  kurta: {
    p: ["M285 110 Q360 160 435 110 L540 160 Q600 320 618 540 L545 555 L500 350 Q525 560 556 830 Q360 860 164 830 Q195 560 220 350 L175 555 L102 540 Q120 320 180 160 Z"],
    f: ["M225 400 Q245 560 200 800", "M495 400 Q475 560 520 800", "M310 840 Q300 660 320 500", "M410 840 Q420 660 400 500", "M360 845 L360 560"],
    s: ["M285 110 Q360 175 435 110", "M280 122 Q360 194 440 122", "M340 178 L340 400 L380 400 L380 178", "M360 178 L360 395", "M104 505 L182 520", "M616 505 L538 520", "M176 800 Q360 830 544 800", "M178 640 L166 830", "M542 640 L554 830"],
    d: [[360, 215], [360, 260], [360, 305], [360, 350]],
  },
  camisole: {
    p: ["M255 260 Q300 290 360 330 Q420 290 465 260 Q470 330 500 380 Q505 580 525 750 Q360 785 195 750 Q215 580 220 380 Q250 330 255 260 Z"],
    f: ["M230 420 Q260 560 225 730", "M490 420 Q460 560 495 730", "M330 360 Q310 540 325 750", "M395 360 Q415 540 400 750"],
    s: ["M257 268 L285 100", "M463 268 L435 100", "M255 260 Q300 290 360 330 Q420 290 465 260"],
  },
  knit: {
    p: ["M275 160 Q360 200 445 160 L550 215 Q625 390 640 640 L555 655 L515 430 L518 740 Q360 765 202 740 L205 430 L165 655 L80 640 Q95 390 170 215 Z"],
    f: ["M210 450 Q240 560 215 690", "M510 450 Q480 560 505 690", "M125 420 Q140 520 115 610", "M595 420 Q580 520 605 610"],
    s: ["M275 160 Q360 215 445 160", "M262 172 Q360 246 458 172", "M203 700 Q360 725 517 700", "M80 602 L166 617", "M640 602 L554 617"],
    rib: true,
  },
  cardigan: {
    p: ["M275 150 L360 380 L445 150 L550 205 Q625 380 640 640 L555 655 L515 430 L520 770 L200 770 L205 430 L165 655 L80 640 Q95 380 170 205 Z"],
    f: ["M210 450 Q240 560 215 700", "M510 450 Q480 560 505 700"],
    s: ["M275 150 L360 380 L360 770", "M445 150 L360 380", "M250 160 L340 395 L340 770", "M470 160 L380 395 L380 770", "M200 732 L520 732", "M80 602 L166 617", "M640 602 L554 617"],
    d: [[360, 430], [360, 510], [360, 590], [360, 670]],
    rib: true,
  },
  coat: {
    p: ["M270 105 L360 180 L450 105 L550 150 Q620 330 635 580 L552 595 L510 360 Q535 600 552 830 L168 830 Q185 600 210 360 L168 595 L85 580 Q100 330 170 150 Z"],
    f: ["M220 420 Q240 600 205 810", "M500 420 Q480 600 515 810", "M290 820 Q300 660 285 520"],
    s: ["M270 105 L245 260 L300 285 L372 470", "M450 105 L475 260 L420 285 L372 470", "M270 105 L360 180 L450 105", "M372 470 L372 830", "M212 480 L508 480 L510 515 L210 515 Z", "M225 590 L300 580", "M495 590 L430 580", "M87 540 L165 555", "M633 540 L555 555"],
    d: [[340, 440], [340, 560], [340, 650], [410, 440], [410, 560], [410, 650]],
  },
  blazer: {
    p: ["M275 140 L360 215 L445 140 L550 185 Q622 370 638 640 L555 655 L512 420 Q520 600 535 750 Q450 790 372 760 Q270 790 185 750 Q200 600 208 420 L165 655 L82 640 Q98 370 170 185 Z"],
    f: ["M215 440 Q245 570 210 720", "M505 440 Q475 570 510 720", "M290 760 Q300 650 285 540", "M430 760 Q425 650 440 540"],
    s: ["M275 140 L240 290 L290 305 L362 510", "M445 140 L480 290 L430 305 L362 510", "M362 510 L372 760", "M232 600 L310 588", "M488 600 L415 588", "M435 370 L490 362", "M84 600 L163 615", "M636 600 L557 615"],
    d: [[372, 540], [376, 620]],
  },
  jacket: {
    p: ["M280 160 Q360 190 440 160 L550 205 Q625 370 640 610 L550 625 L512 430 L514 690 Q360 710 206 690 L208 430 L170 625 L80 610 Q95 370 170 205 Z"],
    f: ["M212 450 Q245 550 215 650", "M508 450 Q475 550 505 650", "M125 400 Q140 500 118 580", "M595 400 Q580 500 602 580"],
    s: ["M280 160 Q360 200 440 160", "M268 172 Q360 226 452 172", "M360 205 L360 700", "M366 205 L366 700", "M207 645 Q360 665 513 645", "M82 565 L172 580", "M638 565 L548 580", "M250 540 L300 490", "M470 540 L420 490"],
  },
  vest: {
    p: ["M275 150 L360 390 L445 150 L520 185 Q500 290 525 390 L530 720 L372 790 L348 790 L190 720 L195 390 Q220 290 200 185 Z"],
    f: ["M205 430 Q235 560 210 690", "M515 430 Q485 560 510 690"],
    s: ["M275 150 L360 390 L360 790", "M445 150 L360 390", "M240 560 L310 550", "M480 560 L410 550"],
    d: [[372, 440], [372, 515], [372, 590], [372, 665]],
  },
  dress: {
    p: ["M270 110 L360 260 L450 110 L530 150 Q580 230 600 340 L520 365 L488 300 Q478 370 470 420 Q560 620 585 820 Q360 860 135 820 Q160 620 250 420 Q242 370 232 300 L200 365 L120 340 Q140 230 190 150 Z"],
    f: ["M270 440 Q250 640 190 815", "M330 440 Q325 640 300 838", "M400 440 Q415 640 440 838", "M450 440 Q480 640 535 815"],
    s: ["M270 110 L412 400", "M450 110 L330 325", "M250 402 L470 402 L472 436 L248 436 Z", "M300 436 Q360 640 330 842", "M262 436 L232 560", "M250 436 L205 545"],
  },
  slipdress: {
    p: ["M262 190 Q310 215 360 270 Q410 215 458 190 Q465 260 492 310 Q470 400 485 470 Q540 640 555 830 Q360 865 165 830 Q180 640 235 470 Q250 400 228 310 Q255 260 262 190 Z"],
    f: ["M270 440 Q250 640 215 820", "M335 400 Q330 640 305 845", "M395 400 Q410 640 430 845", "M455 440 Q475 640 510 820"],
    s: ["M264 198 L292 70", "M456 198 L428 70", "M262 190 Q310 215 360 270 Q410 215 458 190"],
  },
  trousers: {
    p: ["M235 90 L485 90 Q510 250 545 830 L385 840 L362 330 L338 840 L175 830 Q210 250 235 90 Z"],
    f: ["M285 160 Q265 480 250 820", "M435 160 Q455 480 470 820", "M360 330 Q330 260 300 230", "M362 330 Q395 260 425 230"],
    s: ["M233 128 L487 128", "M360 128 L362 330", "M240 135 L222 235", "M480 135 L498 235", "M345 128 Q345 210 362 240"],
    d: [[360, 109]],
  },
  skirt: {
    p: ["M250 130 L470 130 Q560 480 600 770 Q360 815 120 770 Q160 480 250 130 Z"],
    f: ["M275 180 Q230 480 175 775", "M305 180 Q280 480 245 790", "M345 180 Q335 480 320 797", "M385 180 Q395 480 405 797", "M420 180 Q450 480 480 790", "M450 180 Q500 480 548 775"],
    s: ["M247 170 L473 170"],
  },
  shorts: {
    p: ["M220 210 L500 210 Q530 380 565 620 L390 645 L360 440 L330 645 L155 620 Q190 380 220 210 Z"],
    f: ["M275 270 Q250 450 235 620", "M445 270 Q470 450 485 620"],
    s: ["M217 250 L503 250", "M360 250 L360 440", "M228 258 L208 350", "M492 258 L512 350", "M160 590 L333 615", "M560 590 L387 615"],
  },
  coord: {
    p: ["M285 60 L360 105 L435 60 L520 95 Q570 220 580 370 L515 385 L482 240 L484 420 Q360 440 236 420 L238 240 L205 385 L140 370 Q150 220 200 95 Z", "M255 460 L465 460 Q490 600 520 850 L388 856 L362 600 L332 856 L200 850 Q230 600 255 460 Z"],
    f: ["M243 260 Q262 330 246 410", "M477 260 Q458 330 474 410", "M295 510 Q275 680 262 845", "M425 510 Q445 680 458 845"],
    s: ["M360 105 L360 430", "M285 60 L325 155 L360 105 L395 155 L435 60", "M253 492 L467 492", "M360 492 L362 600"],
    d: [[368, 190], [368, 250], [368, 310], [368, 370]],
  },
  tote: {
    p: ["M150 330 L570 330 L600 820 Q360 845 120 820 Z"],
    f: ["M190 380 Q180 600 165 800", "M530 380 Q540 600 555 800"],
    s: ["M150 370 L570 370"],
    handles: ["M260 350 Q255 90 360 90 Q465 90 460 350"],
  },
  scarf: {
    p: ["M130 130 L590 130 L590 770 L130 770 Z"],
    f: ["M240 130 Q225 450 245 770", "M360 130 Q375 450 355 770", "M480 130 Q465 450 485 770"],
    s: ["M150 150 L570 150 L570 750 L150 750 Z"],
  },
};

function garmentSvg(g) {
  const outline = g.p.map((d) => `<path d="${d}"/>`).join("");
  const rib = g.rib
    ? `<g clip-path="url(#c)" stroke="#9a9a9a" stroke-opacity=".28" stroke-width="3">${Array.from({ length: 60 }, (_, i) => `<path d="M${i * 12} 100 V800"/>`).join("")}</g>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <clipPath id="c">${outline}</clipPath>
    <linearGradient id="v" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#dedede"/></linearGradient>
    <filter id="b14" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="16"/></filter>
    <filter id="b6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .22 0"/></filter>
  </defs>
  ${(g.handles ?? []).map((d) => `<path d="${d}" fill="none" stroke="#b9b9b9" stroke-width="26"/><path d="${d}" fill="none" stroke="#e4e4e4" stroke-width="18"/>`).join("")}
  <g fill="url(#v)">${outline}</g>
  ${rib}
  <g clip-path="url(#c)">
    <g fill="none" stroke="#6f6f6f" stroke-width="34" stroke-opacity=".5" filter="url(#b14)">${outline}</g>
    <g fill="none" stroke="#777" stroke-width="13" stroke-opacity=".5" stroke-linecap="round" filter="url(#b6)">${g.f.map((d) => `<path d="${d}"/>`).join("")}</g>
    <g fill="none" stroke="#fff" stroke-width="12" stroke-opacity=".7" stroke-linecap="round" filter="url(#b6)" transform="translate(17 0)">${g.f.map((d) => `<path d="${d}"/>`).join("")}</g>
    <rect width="${W}" height="${H}" filter="url(#n)" opacity=".55"/>
    <g fill="none" stroke="#5b5b5b" stroke-opacity=".75" stroke-width="2.6" stroke-linejoin="round">${g.s.map((d) => `<path d="${d}"/>`).join("")}</g>
  </g>
  ${g.s.filter(() => g === G.slipdress || g === G.camisole).slice(0, 2).map((d) => `<path d="${d}" stroke="#cfcfcf" stroke-width="7" fill="none"/>`).join("")}
  <g fill="none" stroke="#5e5e5e" stroke-opacity=".6" stroke-width="2.4" stroke-linejoin="round">${outline}</g>
  ${(g.d ?? []).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#efefef" stroke="#555" stroke-width="2"/>`).join("")}
</svg>`;
}

const petal = (n, r1, r2, w, fill) =>
  Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${-(r1 + r2) / 2}" rx="${w}" ry="${(r2 - r1) / 2}" fill="${fill}" transform="rotate(${(360 / n) * i})"/>`).join("");
const star = (n, R, r, fill) => {
  const pts = Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n;
    const q = i % 2 ? r : R;
    return `${(Math.sin(a) * q).toFixed(1)},${(-Math.cos(a) * q).toFixed(1)}`;
  });
  return `<polygon points="${pts.join(" ")}" fill="${fill}"/>`;
};

// Original artwork, 600 x 600 with a transparent background.
const PRINTS = {
  monogram: `<g transform="translate(300 250)" fill="none" stroke="#F5EFE0" stroke-width="10"><circle r="150"/><circle r="132" stroke-width="3"/><path d="M-78 72 V-70 L0 30 L78 -70 V72" stroke-width="17" stroke-linejoin="round" stroke-linecap="round"/></g><text x="300" y="485" text-anchor="middle" font-family="Georgia,serif" font-size="56" letter-spacing="18" fill="#F5EFE0">MODANO</text><text x="300" y="530" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="9" fill="#F5EFE0">COUTURE ATELIER</text>`,
  truckart: `<g transform="translate(300 290)">${petal(16, 150, 245, 25, "#E3A21A")}${petal(16, 130, 205, 17, "#C73E3A")}<circle r="150" fill="#1F6F78"/>${petal(12, 60, 142, 21, "#F2EDE4")}${petal(12, 60, 118, 12, "#D9527A")}<circle r="66" fill="#E3A21A"/>${star(8, 60, 32, "#C73E3A")}<circle r="20" fill="#F2EDE4"/></g><text x="300" y="590" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="40" letter-spacing="8" fill="#E3A21A">MODANO</text>`,
  skyline: `<g fill="none" stroke="#F5EFE0" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"><path d="M40 420 H560"/><path d="M80 420 V210 H112 V420 M74 210 H118 L96 160 Z M96 160 V135"/><path d="M488 420 V210 H520 V420 M482 210 H526 L504 160 Z M504 160 V135"/><path d="M150 420 V300 H450 V420"/><path d="M232 300 Q220 200 300 160 Q380 200 368 300 M300 160 V130"/><path d="M160 300 Q155 245 192 225 Q230 245 224 300 M376 300 Q370 245 408 225 Q445 245 440 300"/><path d="M265 420 V360 Q300 315 335 360 V420"/><path d="M180 420 V375 Q200 348 220 375 V420 M380 420 V375 Q400 348 420 375 V420"/></g><text x="300" y="485" text-anchor="middle" font-family="Georgia,serif" font-size="44" letter-spacing="14" fill="#E3A21A">LAHORE</text><text x="300" y="525" text-anchor="middle" font-family="Georgia,serif" font-size="22" letter-spacing="8" fill="#F5EFE0">BY MODANO</text>`,
  ajrak: Array.from({ length: 9 }, (_, i) => `<g transform="translate(${100 + (i % 3) * 200} ${100 + Math.floor(i / 3) * 200})"><rect x="-96" y="-96" width="192" height="192" fill="#7A1F2B" stroke="#F2EDE4" stroke-width="5"/>${star(8, 88, 58, "#1D2F4F")}${star(8, 72, 44, "#F2EDE4")}${petal(8, 16, 46, 9, "#7A1F2B")}<circle r="13" fill="#1D2F4F"/>${[[-78, -78], [78, -78], [-78, 78], [78, 78]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="#F2EDE4"/>`).join("")}</g>`).join(""),
  peacock: `<g transform="translate(300 380)">${Array.from({ length: 11 }, (_, i) => `<g transform="rotate(${-75 + i * 15})"><path d="M0 0 Q-26 -190 0 -300 Q26 -190 0 0" fill="#1F6F78"/><ellipse cy="-262" rx="27" ry="38" fill="#9CAF88"/><ellipse cy="-262" rx="17" ry="25" fill="#E3A21A"/><ellipse cy="-256" rx="9" ry="13" fill="#1D2F4F"/></g>`).join("")}<path d="M-34 40 Q-52 -50 -10 -104 Q-14 -146 16 -148 Q42 -146 38 -118 L60 -108 L36 -100 Q50 -30 34 40 Z" fill="#1D4E89"/><circle cx="20" cy="-124" r="5" fill="#fff"/></g><text x="300" y="490" text-anchor="middle" font-family="Georgia,serif" font-size="42" letter-spacing="12" fill="#1D4E89">MODANO</text>`,
  club: `<text x="300" y="210" text-anchor="middle" font-family="Georgia,serif" font-size="96" font-style="italic" fill="#2F4F3A">Couture</text><text x="300" y="320" text-anchor="middle" font-family="Georgia,serif" font-size="96" font-style="italic" fill="#2F4F3A">Club</text><path d="M130 365 H470" stroke="#B85C38" stroke-width="6"/><text x="300" y="418" text-anchor="middle" font-family="Arial,sans-serif" font-size="29" letter-spacing="9" fill="#B85C38">MODANO  EST. 2026</text>`,
};

await mkdir(path.join(OUT, "garments"), { recursive: true });
await mkdir(path.join(OUT, "prints"), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
async function shoot(svg, file, w, h) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
  await page.screenshot({ path: file, omitBackground: true });
}
for (const [name, g] of Object.entries(G)) await shoot(garmentSvg(g), path.join(OUT, "garments", `${name}.png`), W, H);
for (const [name, art] of Object.entries(PRINTS)) {
  await shoot(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">${art}</svg>`, path.join(OUT, "prints", `${name}.png`), 600, 600);
}
await browser.close();
console.log("rendered", Object.keys(G).length, "garments and", Object.keys(PRINTS).length, "prints");
