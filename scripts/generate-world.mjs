// Generates app/data/world.json: the island mesh the portfolio map is drawn from.
// Run with: node scripts/generate-world.mjs
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const W = 2400, H = 1500, PAD = 160, COUNT = 1500, PLACE_R = 64, HOME_R = 116;

// Region order sets the terrain codes: 0 deep sea, 1 shallows, then 2 + index here.
const REGIONS = [
  { id: "about", x: 1200, y: 740, r: 250 },
  { id: "projects", x: 600, y: 1070, r: 350 },
  { id: "coops", x: 1780, y: 420, r: 360 },
  { id: "extracurriculars", x: 1830, y: 1080, r: 365 },
  { id: "academia", x: 640, y: 420, r: 320 },
  { id: "contact", x: 1190, y: 1235, r: 190 },
];

// [region, x, y]
const PLACES = {
  about: ["about", 1200, 740],
  sqrchat: ["projects", 470, 1000],
  "island-pathfinder": ["projects", 700, 925],
  "medical-insurance": ["projects", 765, 1160],
  "la-crime": ["projects", 510, 1225],
  citi: ["coops", 1640, 350],
  veoneer: ["coops", 1910, 330],
  transpire: ["coops", 1790, 570],
  mems: ["extracurriculars", 1670, 985],
  flute: ["extracurriculars", 1900, 945],
  mes: ["extracurriculars", 2030, 1165],
  medt: ["extracurriculars", 1760, 1215],
  nlp: ["academia", 560, 325],
  teaching: ["academia", 690, 545],
  contact: ["contact", 1190, 1245],
};

// Causeways: [from, to, half-width]
const LINKS = [
  ["about", "projects", 85],
  ["about", "coops", 85],
  ["about", "extracurriculars", 85],
  ["about", "academia", 85],
  ["about", "contact", 80],
  ["coops", "extracurriculars", 62],
  ["academia", "projects", 62],
];

// Seeded randomness, so every run gives the same island.
let seed = 7;
const rand = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const lattice = Array.from({ length: 4096 }, rand);
const latticeAt = (x, y) => lattice[((x & 63) << 6) | (y & 63)];
const ease = (t) => t * t * (3 - 2 * t);
const noise = (x, y) => {
  const X = Math.floor(x), Y = Math.floor(y), u = ease(x - X), v = ease(y - Y);
  const top = latticeAt(X, Y) * (1 - u) + latticeAt(X + 1, Y) * u;
  const bottom = latticeAt(X, Y + 1) * (1 - u) + latticeAt(X + 1, Y + 1) * u;
  return top * (1 - v) + bottom * v;
};
const fbm = (x, y) => noise(x / 190, y / 190) * 0.6 + noise(x / 85 + 9, y / 85 + 4) * 0.4;

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const regionById = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
const ids = Object.keys(PLACES);
const radius = (i) => (i >= ids.length ? 0 : ids[i] === "about" ? HOME_R : PLACE_R);

// Places come first, then random sites kept clear of them.
const sites = ids.map((id) => ({ x: PLACES[id][1], y: PLACES[id][2] }));
while (sites.length < COUNT) {
  const p = { x: -PAD + rand() * (W + 2 * PAD), y: -PAD + rand() * (H + 2 * PAD) };
  if (ids.every((_, i) => gap(p, sites[i]) > radius(i) + 12)) sites.push(p);
}

// Power diagram: a Voronoi diagram where places carry extra weight, so their cells are larger.
function cell(i) {
  let poly = [[-PAD, -PAD], [W + PAD, -PAD], [W + PAD, H + PAD], [-PAD, H + PAD]].map(([x, y]) => ({ x, y, n: -1 }));
  const a = sites[i];
  for (let j = 0; j < sites.length; j++) {
    if (j === i || !poly.length) continue;
    const b = sites[j];
    if (gap(a, b) > 520) continue;
    const nx = b.x - a.x, ny = b.y - a.y;
    const k = (b.x ** 2 + b.y ** 2 - radius(j) ** 2 - (a.x ** 2 + a.y ** 2 - radius(i) ** 2)) / 2;
    const side = (p) => nx * p.x + ny * p.y - k;
    const out = [];
    for (let q = 0; q < poly.length; q++) {
      const P = poly[q], Q = poly[(q + 1) % poly.length], dp = side(P), dq = side(Q), t = dp / (dp - dq);
      const X = { x: P.x + t * (Q.x - P.x), y: P.y + t * (Q.y - P.y) };
      if (dp <= 0) {
        out.push(P);
        if (dq > 0) out.push({ ...X, n: j });
      } else if (dq <= 0) out.push({ ...X, n: P.n });
    }
    poly = out;
  }
  return poly;
}
const centroid = (p) => {
  let A = 0, x = 0, y = 0;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], c = a.x * b.y - b.x * a.y;
    A += c;
    x += (a.x + b.x) * c;
    y += (a.y + b.y) * c;
  });
  return { x: x / (3 * A), y: y / (3 * A) };
};

let polys = sites.map((_, i) => cell(i));
for (let k = 0; k < 6; k++) {
  sites.forEach((s, i) => {
    if (i >= ids.length && polys[i].length > 2) Object.assign(s, centroid(polys[i]));
  });
  polys = sites.map((_, i) => cell(i));
}

const toSegment = (p, a, b) => {
  const vx = b.x - a.x, vy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(p.x - a.x - t * vx, p.y - a.y - t * vy);
};
const landness = (p) => {
  let f = -9;
  for (const r of REGIONS) f = Math.max(f, 1 - Math.hypot(p.x - r.x, (p.y - r.y) * 1.1) / r.r);
  for (const [a, b, w] of LINKS) f = Math.max(f, (1 - toSegment(p, regionById[a], regionById[b]) / w) * 0.45);
  return f + (fbm(p.x, p.y) - 0.5) * 0.62;
};
const regionAt = (p) => {
  let best = 0, bestD = Infinity;
  REGIONS.forEach((r, i) => {
    const d = gap(p, r) / r.r + (noise(p.x / 70 + i * 5, p.y / 70) - 0.5) * 0.2;
    if (d < bestD) [best, bestD] = [i, d];
  });
  return best;
};
// Each place keeps a ring of dry land in its own region.
const placeNear = (p) => ids.findIndex((_, i) => gap(p, sites[i]) < radius(i) + 62);

const keep = sites.map((_, i) => i).filter((i) => polys[i].length > 2);
const remap = new Map(keep.map((i, k) => [i, k]));
const place = keep.map((i) => (i < ids.length ? i : placeNear(sites[i])));
const isLand = keep.map((i, k) => place[k] >= 0 || landness(sites[i]) > 0);
const neighbours = keep.map((i) => [...new Set(polys[i].map((v) => v.n))].filter((n) => remap.has(n)).map((n) => remap.get(n)));

const verts = [], seen = new Map();
const vertex = (p) => {
  const x = Math.round(p.x), y = Math.round(p.y), key = x + "," + y;
  if (!seen.has(key)) {
    seen.set(key, verts.length / 2);
    verts.push(x, y);
  }
  return seen.get(key);
};
const cells = keep.map((i, k) => {
  const s = sites[i];
  const region = place[k] >= 0 ? REGIONS.findIndex((r) => r.id === PLACES[ids[place[k]]][0]) : regionAt(s);
  return {
    x: Math.round(s.x),
    y: Math.round(s.y),
    // terrain
    t: isLand[k] ? 2 + region : neighbours[k].some((n) => isLand[n]) ? 1 : 0,
    // height, 0-99
    h: Math.max(0, Math.min(99, Math.round(((fbm(s.x + 400, s.y + 900) - 0.25) / 0.5) * 99))),
    // polygon vertices, then neighbouring land cells
    v: polys[i].map(vertex).filter((x, q, all) => x !== all[(q + 1) % all.length]),
    n: isLand[k] ? neighbours[k].filter((n) => isLand[n]) : [],
  };
});

// Every place must be reachable over land.
const reached = new Set([0]), queue = [0];
while (queue.length) {
  for (const n of cells[queue.pop()].n) {
    if (!reached.has(n)) {
      reached.add(n);
      queue.push(n);
    }
  }
}
ids.forEach((id, i) => {
  if (!reached.has(i)) throw new Error(id + " is cut off from the mainland");
});

// The cell where you arrive when you choose a whole region.
const gates = {};
REGIONS.forEach((r, ri) => {
  let best = -1;
  cells.forEach((c, i) => {
    if (i < ids.length || c.t !== 2 + ri || !reached.has(i)) return;
    if (best < 0 || gap(c, r) < gap(cells[best], r)) best = i;
  });
  gates[r.id] = best;
});

const json = JSON.stringify({
  width: W,
  height: H,
  regions: REGIONS.map((r) => r.id),
  places: Object.fromEntries(ids.map((id, i) => [id, i])),
  gates,
  verts,
  cells,
});
writeFileSync(fileURLToPath(new URL("../app/data/world.json", import.meta.url)), json);
console.log(cells.length + " cells, " + isLand.filter(Boolean).length + " land, " + Math.round(json.length / 1024) + " KB");
