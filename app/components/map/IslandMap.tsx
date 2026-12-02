"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { FaEnvelope } from "react-icons/fa";
import SocialLinks from "../SocialLinks";
import Story from "../Story";
import { basePath, places, placesIn, regions, resumeFile, type Place, type RegionId } from "../../data/places";
import {
  cells,
  dijkstra,
  placeStops,
  polygon,
  routeTo,
  stopById,
  stopFromHash,
  stops,
  terrainRegion,
  type Point,
  type Stop,
} from "./world";

type Rgb = [number, number, number];

const SEA: Rgb = [5, 11, 24];
const SEA_CELL: Rgb = [7, 17, 36];
const SHALLOWS: Rgb = [12, 33, 66];
const LAND_BASE: Rgb = [10, 24, 50];
const ROUTE = "#7dd3fc";
const hues: Record<RegionId, Rgb> = {
  about: [124, 152, 196],
  projects: [34, 178, 145],
  coops: [59, 125, 246],
  extracurriculars: [226, 158, 50],
  academia: [150, 116, 250],
  contact: [242, 112, 120],
};

const mix = (a: Rgb, b: Rgb, t: number) => `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * t)).join(",")})`;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const shapes = cells.map(polygon);
const fills = cells.map((c) =>
  c.t === 0
    ? mix(SEA, SEA_CELL, (0.4 + c.h / 160) * clamp(Math.min(c.x + 100, c.y + 100, 2500 - c.x, 1600 - c.y) / 320, 0, 1))
    : c.t === 1
      ? mix(SEA_CELL, SHALLOWS, 0.5 + c.h / 200)
      : mix(LAND_BASE, hues[terrainRegion(c)], 0.24 + (c.h / 99) * 0.42),
);

const land = cells.filter((c) => c.t > 1);
const boundsOf = (list: { x: number; y: number }[], pad: number) => ({
  x0: Math.min(...list.map((c) => c.x)) - pad,
  y0: Math.min(...list.map((c) => c.y)) - pad,
  x1: Math.max(...list.map((c) => c.x)) + pad,
  y1: Math.max(...list.map((c) => c.y)) + pad,
});
// Leaves room for the region names above and below the land.
const islandBounds = { ...boundsOf(land, 70), y0: 0, y1: 1500 };
const regionBounds = Object.fromEntries(
  regions.map((r) => [r.id, boundsOf(places.filter((p) => p.region === r.id).map((p) => cells[stopById.get(p.id)!.node]), 190)]),
);
const regionLabels: { id: RegionId; x: number; y: number }[] = [
  { id: "projects", x: 600, y: 1465 },
  { id: "coops", x: 600, y: 42 },
  { id: "extracurriculars", x: 1780, y: 1465 },
  { id: "academia", x: 1780, y: 42 },
];

const cellIcons: Record<string, React.ElementType> = {
  contact: FaEnvelope,
};

/** What the hover card says under a place's title. */
function cardLines(place: Place): string[] {
  if (place.id === "contact") return ["Email, phone, LinkedIn and GitHub"];
  if (place.region === "projects") return [place.skills?.slice(0, 3).join(", "), place.period].filter((x): x is string => Boolean(x));
  const role = place.roles?.[0];
  const more = (place.roles?.length ?? 1) - 1;
  const earlier = more ? `${more} earlier ${more > 1 ? "roles" : "role"}` : undefined;
  return [role?.role ?? place.org, role?.period ?? place.period, earlier].filter((x): x is string => Boolean(x));
}

// Rows of swell, fixed to the world so they move with the map. The pattern repeats in every direction.
const SWELL_TOP = -420, SWELL_GAP = 70;
const swells = Array.from({ length: 34 }, (_, i) => ({
  height: 9 + ((i * 37) % 9),
  length: 210 + ((i * 53) % 120),
  speed: 0.16 + ((i * 29) % 10) / 70,
  phase: i * 1.7,
  dash: [150 + ((i * 41) % 170), 130 + ((i * 67) % 210)],
}));
// The colour spreads while the page fades in, over the same time (see .map in globals.css).
const FADE_TIME = 1200;
const LONGEST_WAIT = 1500;

const WAVE_FRAME = 1000 / 30;

// How much a place grows when hovered, and the spring that takes it there.
const POP = 0.16;
const POP_STIFFNESS = 420;
const POP_DAMPING = 22;

interface Camera {
  x: number;
  y: number;
  s: number;
}

interface Engine {
  /** Where the intro text ends, so the island can start below it. */
  introBottom: number;
  cam: Camera;
  from: Camera;
  to: Camera;
  camStart: number;
  camTime: number;
  marker: Point;
  at: number;
  route: number[];
  path: Point[];
  lengths: number[];
  travelStart: number;
  travelTime: number;
  travelling: boolean;
  trails: Map<string, [number, number]>;
  preview: Point[];
  reveal: number;
  revealStart: number;
  dirty: boolean;
  selected: number;
  hovered: number;
  /** Places growing or shrinking: how far along (1 is fully popped) and how fast. */
  pops: Map<number, { at: number; speed: number }>;
  lastStep: number;
  /** The place whose hover card is showing, and the size of that card. */
  card: number;
  cardWidth: number;
  cardHeight: number;
  placeCard: () => void;
  /** Where the zoom buttons are, so labels can keep clear of them. */
  zoomBox: DOMRect | null;
  reduced: boolean;
  waves: boolean;
  waveClock: number;
  waveLast: number;
  width: number;
  height: number;
}

const home = stopById.get("about")!;
const homeTree = dijkstra(home.node);
const farthest = Math.max(...Array.from(homeTree.cost).filter(Number.isFinite));

const wide = (width: number) => width >= 1024;
const sheet = (width: number) => width < 768;

/** The part of the screen that is not covered by the legend or the story panel. */
function freeRect(width: number, height: number, open: boolean, introBottom: number) {
  if (sheet(width)) return { x0: 0, y0: open ? 0 : introBottom + 18, x1: width, y1: height - (open ? height * 0.58 : 166) };
  const panel = open ? Math.min(460, width * 0.5) : 0;
  return wide(width)
    ? { x0: open ? 250 : 300, y0: 64, x1: width - panel, y1: height - 84 }
    : { x0: 0, y0: open ? 80 : introBottom + 18, x1: width - panel, y1: height - 130 };
}

function frame(e: Engine, b: { x0: number; y0: number; x1: number; y1: number }, open: boolean, maxScale: number): Camera {
  const f = freeRect(e.width, e.height, open, e.introBottom);
  const s = clamp(Math.min((f.x1 - f.x0) / (b.x1 - b.x0), (f.y1 - f.y0) / (b.y1 - b.y0)), 0.12, maxScale);
  return {
    s,
    x: (b.x0 + b.x1) / 2 + (e.width / 2 - (f.x0 + f.x1) / 2) / s,
    y: (b.y0 + b.y1) / 2 + (e.height / 2 - (f.y0 + f.y1) / 2) / s,
  };
}

function viewOf(e: Engine, stop: Stop | null): Camera {
  if (!stop) return frame(e, islandBounds, false, 1);
  if (!stop.place) return frame(e, regionBounds[stop.region.id], true, 1.1);
  const c = cells[stop.node];
  return frame(e, { x0: c.x - 230, y0: c.y - 190, x1: c.x + 230, y1: c.y + 190 }, true, sheet(e.width) ? 1.1 : 1.35);
}

export default function IslandMap() {
  const [selected, setSelected] = useState<Stop | null>(null);
  const [ready, setReady] = useState(false);
  const [hint, setHint] = useState<Stop | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wavesRef = useRef<HTMLCanvasElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const layer = useRef(new Map<string, HTMLElement>());
  const engineRef = useRef<Engine | null>(null);
  const focusPanel = useRef(false);
  const dragged = useRef(false);

  const keep = useCallback(
    (key: string) => (el: HTMLElement | null) => {
      if (el) layer.current.set(key, el);
      else layer.current.delete(key);
    },
    [],
  );

  const moveCamera = useCallback((to: Camera, time: number) => {
    const e = engineRef.current;
    if (!e) return;
    e.from = { ...e.cam };
    e.to = to;
    e.camStart = performance.now();
    e.camTime = e.reduced ? 0 : time;
    e.dirty = true;
  }, []);

  /** Travel to a stop: find the route, draw it, and take the camera along. */
  const travel = useCallback(
    (stop: Stop | null, instant = false) => {
      const e = engineRef.current;
      if (!e) return;
      e.preview = [];
      e.selected = stop?.place ? stop.node : -1;
      let time = 900;
      if (stop && stop.node !== e.at) {
        const route = routeTo(dijkstra(e.at), stop.node);
        const path: Point[] = route.map((i) => ({ x: cells[i].x, y: cells[i].y }));
        // Leave from wherever the marker is, even part-way through another trip.
        path[0] = { ...e.marker };
        const lengths = [0];
        for (let i = 1; i < path.length; i++) lengths.push(lengths[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
        time = clamp(lengths[lengths.length - 1] * 1.1, 900, 2200);
        Object.assign(e, { route, path, lengths, travelStart: performance.now(), travelTime: instant || e.reduced ? 0 : time, travelling: true });
      }
      moveCamera(viewOf(e, stop), instant ? 0 : time);
    },
    [moveCamera],
  );

  const open = useCallback((id: string | null) => {
    if (id) {
      focusPanel.current = true;
      if (window.location.hash === `#${id}`) window.dispatchEvent(new HashChangeEvent("hashchange"));
      else window.location.hash = id;
    } else {
      window.history.pushState(null, "", window.location.pathname);
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    }
  }, []);

  const close = useCallback(() => {
    const id = stopFromHash(window.location.hash)?.id;
    open(null);
    if (id) layer.current.get(`go:${id}`)?.focus({ preventScroll: true });
  }, [open]);

  // Set up the canvas and the drawing loop.
  useEffect(() => {
    const root = rootRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sea = wavesRef.current!;
    const seaCtx = sea.getContext("2d")!;
    const paths = shapes.map((shape) => {
      const p = new Path2D();
      shape.forEach((v, i) => (i ? p.lineTo(v.x, v.y) : p.moveTo(v.x, v.y)));
      p.closePath();
      return p;
    });
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const start = cells[home.node];
    const still = { x: start.x, y: start.y, s: 0.5 };
    const e: Engine = {
      introBottom: 162,
      cam: { ...still },
      from: { ...still },
      to: { ...still },
      camStart: 0,
      camTime: 0,
      marker: { x: start.x, y: start.y },
      at: home.node,
      route: [],
      path: [],
      lengths: [],
      travelStart: 0,
      travelTime: 0,
      travelling: false,
      trails: new Map(),
      preview: [],
      reveal: motion.matches ? 1 : 0,
      revealStart: Infinity,
      dirty: true,
      selected: -1,
      hovered: -1,
      pops: new Map(),
      lastStep: 0,
      card: -1,
      cardWidth: 0,
      cardHeight: 0,
      placeCard: () => {},
      zoomBox: null,
      reduced: motion.matches,
      waves: !motion.matches,
      waveClock: 0,
      waveLast: performance.now(),
      width: root.clientWidth,
      height: root.clientHeight,
    };
    engineRef.current = e;

    const onMotion = () => {
      e.reduced = motion.matches;
      if (e.reduced) e.reveal = 1;
      e.waves = !e.reduced;
      e.dirty = true;
    };
    motion.addEventListener("change", onMotion);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      e.width = root.clientWidth;
      e.height = root.clientHeight;
      // The intro is cut short while a story is open, so keep the last measurement.
      const intro = root.querySelector(".intro")!.getBoundingClientRect();
      if (intro.height && !root.dataset.open) e.introBottom = intro.bottom;
      e.zoomBox = root.querySelector(".zoom")!.getBoundingClientRect();
      root.style.setProperty("--intro-bottom", `${Math.round(e.introBottom)}px`);
      canvas.width = Math.round(e.width * dpr);
      canvas.height = Math.round(e.height * dpr);
      sea.width = canvas.width;
      sea.height = canvas.height;
      e.cam = e.to = e.from = viewOf(e, stopFromHash(window.location.hash));
      e.camTime = 0;
      e.dirty = true;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(root);

    const strokeLine = (points: Point[], width: number, colour: string, dash: number[] = []) => {
      if (points.length < 2) return;
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.lineWidth = width;
      ctx.strokeStyle = colour;
      ctx.lineJoin = ctx.lineCap = "round";
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const step = (now: number) => {
      let busy = false;

      if (e.reveal < 1) {
        e.reveal = clamp((now - e.revealStart) / FADE_TIME, 0, 1);
        busy = true;
      }

      // Camera: pull back on long trips so you can see where you are going.
      if (e.cam !== e.to) {
        const t = e.camTime ? clamp((now - e.camStart) / e.camTime, 0, 1) : 1;
        if (t === 1) e.cam = e.to;
        else {
          const k = easeInOut(t);
          const distance = Math.hypot(e.to.x - e.from.x, e.to.y - e.from.y) * Math.min(e.from.s, e.to.s);
          const dip = clamp(distance / 2600, 0, 0.32) * Math.sin(Math.PI * t);
          const s = Math.exp(Math.log(e.from.s) + (Math.log(e.to.s) - Math.log(e.from.s)) * k) * (1 - dip);
          e.cam = { x: e.from.x + (e.to.x - e.from.x) * k, y: e.from.y + (e.to.y - e.from.y) * k, s };
        }
        busy = true;
      }

      // Marker.
      let drawn: Point[] = e.path;
      if (e.travelling) {
        const t = e.travelTime ? clamp((now - e.travelStart) / e.travelTime, 0, 1) : 1;
        const goal = e.lengths[e.lengths.length - 1] * easeInOut(t);
        let i = 1;
        while (i < e.lengths.length - 1 && e.lengths[i] < goal) i++;
        const span = e.lengths[i] - e.lengths[i - 1] || 1;
        const f = clamp((goal - e.lengths[i - 1]) / span, 0, 1);
        const a = e.path[i - 1];
        const b = e.path[i];
        e.marker = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
        e.at = e.route[f > 0.5 ? i : i - 1];
        drawn = [...e.path.slice(0, i), e.marker];
        for (let k = 1; k <= (t === 1 ? i : i - 1); k++) {
          const pair: [number, number] = [e.route[k - 1], e.route[k]];
          e.trails.set([...pair].sort((x, y) => x - y).join(), pair);
        }
        if (t === 1) e.travelling = false;
        busy = true;
      }

      // Hovered places spring up, and settle back when left.
      const dt = clamp((now - e.lastStep) / 1000, 0, 0.032);
      e.lastStep = now;
      if (e.reduced) e.pops.clear();
      else if (e.hovered >= 0 && !e.pops.has(e.hovered)) e.pops.set(e.hovered, { at: 0, speed: 0 });
      e.pops.forEach((pop, node) => {
        const goal = node === e.hovered ? 1 : 0;
        if (pop.at === goal && pop.speed === 0) return;
        pop.speed += ((goal - pop.at) * POP_STIFFNESS - pop.speed * POP_DAMPING) * dt;
        pop.at += pop.speed * dt;
        if (Math.abs(goal - pop.at) < 0.004 && Math.abs(pop.speed) < 0.05) {
          pop.at = goal;
          pop.speed = 0;
          if (!goal) e.pops.delete(node);
        }
        busy = true;
      });

      const moved = busy || e.dirty;
      if (moved) draw(drawn);
      if (moved || (e.waves && now - e.waveLast >= WAVE_FRAME)) {
        if (e.waves) e.waveClock += Math.min(now - e.waveLast, 100) / 1000;
        e.waveLast = now;
        drawWaves(e.waveClock);
      }
      e.dirty = false;
      raf = requestAnimationFrame(step);
    };

    const drawWaves = (clock: number) => {
      const dpr = sea.width / e.width;
      const { x, y, s } = e.cam;
      const left = x - e.width / 2 / s;
      const top = y - e.height / 2 / s;
      const right = left + e.width / s;
      const bottom = top + e.height / s;
      seaCtx.setTransform(1, 0, 0, 1, 0, 0);
      seaCtx.fillStyle = "#050b18";
      seaCtx.fillRect(0, 0, sea.width, sea.height);
      seaCtx.setTransform(dpr * s, 0, 0, dpr * s, -left * s * dpr, -top * s * dpr);
      seaCtx.lineCap = "round";
      seaCtx.lineWidth = clamp(2.2 / s, 2.2, 7);
      // Snapped to the world, so panning slides the waves instead of reshaping them.
      const start = Math.floor((left - 30) / 24) * 24;
      const firstRow = Math.floor((top - 40 - SWELL_TOP) / SWELL_GAP);
      const lastRow = Math.ceil((bottom + 40 - SWELL_TOP) / SWELL_GAP);
      for (let row = firstRow; row <= lastRow; row++) {
        const i = ((row % swells.length) + swells.length) % swells.length;
        const w = swells[i];
        const rowY = SWELL_TOP + row * SWELL_GAP;
        // Dashes drift along each row, so crests form and fade as they pass.
        seaCtx.setLineDash(w.dash);
        seaCtx.lineDashOffset = start - clock * w.speed * 130;
        seaCtx.strokeStyle = i % 3 ? "#2f66b8" : "#4f9fe0";
        seaCtx.globalAlpha = 0.34 + 0.2 * Math.sin(clock * 0.6 + w.phase);
        seaCtx.beginPath();
        for (let px = start; px <= right + 30; px += 24) {
          const a = (px / w.length) * Math.PI * 2 - clock * w.speed * 4 + w.phase;
          const py = rowY + Math.sin(a) * w.height + Math.sin(a * 0.37 + clock * 0.5) * 6;
          if (px === start) seaCtx.moveTo(px, py);
          else seaCtx.lineTo(px, py);
        }
        seaCtx.stroke();
      }
      seaCtx.globalAlpha = 1;
    };

    // The hover card sits above its place, or below the label where there is no room.
    const placeCard = () => {
      const el = layer.current.get("card");
      if (!el || e.card < 0) return;
      const { x, y, s } = e.cam;
      const c = cells[e.card];
      const f = freeRect(e.width, e.height, Boolean(root.dataset.open), e.introBottom);
      const cx = (c.x - x) * s + e.width / 2;
      const cy = (c.y - y) * s + e.height / 2;
      const r = (e.card === home.node ? 124 : 72) * s;
      const lo = f.x0 + 8;
      const px = clamp(cx - e.cardWidth / 2, lo, Math.max(lo, f.x1 - 8 - e.cardWidth));
      const above = cy - r * (1 + POP) - 8 - e.cardHeight;
      const below = cy + r + 40;
      const py = above < 70 && below + e.cardHeight < e.height - 8 ? below : Math.max(8, above);
      el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      el.style.visibility = "visible";
    };
    e.placeCard = placeCard;

    const growth = (node: number) => 1 + POP * (e.pops.get(node)?.at ?? 0);

    const draw = (drawn: Point[]) => {
      const dpr = canvas.width / e.width;
      const { x, y, s } = e.cam;
      const left = x - e.width / 2 / s;
      const top = y - e.height / 2 / s;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, -left * s * dpr, -top * s * dpr);

      const margin = 130;
      const right = left + e.width / s;
      const bottom = top + e.height / s;
      ctx.strokeStyle = "#050b18";
      ctx.lineWidth = 2.5;
      // The island rises outward from the centre, in the order Dijkstra reaches each cell.
      const front = e.reveal * 1.25;
      cells.forEach((c, i) => {
        if (c.x < left - margin || c.x > right + margin || c.y < top - margin || c.y > bottom + margin) return;
        if (c.t < 2) {
          // Let the waves show through the water.
          ctx.globalAlpha = c.t ? 0.7 : 0.45;
          ctx.fillStyle = fills[i];
          ctx.fill(paths[i]);
          ctx.stroke(paths[i]);
          ctx.globalAlpha = 1;
        } else {
          const order = Number.isFinite(homeTree.cost[i]) ? homeTree.cost[i] / farthest : 1;
          const shown = clamp((front - order) / 0.25, 0, 1);
          ctx.fillStyle = fills[i];
          if (shown < 1) {
            ctx.fillStyle = mix(SEA, SEA_CELL, 0.6);
            ctx.fill(paths[i]);
            ctx.globalAlpha = shown;
            ctx.fillStyle = fills[i];
          }
          ctx.fill(paths[i]);
          ctx.globalAlpha = 1;
          ctx.stroke(paths[i]);
        }
      });

      ctx.globalAlpha = 0.4;
      e.trails.forEach(([a, b]) => strokeLine([cells[a], cells[b]], 4, "#bae6fd"));
      ctx.globalAlpha = 1;
      strokeLine(e.preview, 5, "#e0f2fe", [2, 14]);
      strokeLine(drawn, 9, "#050b18");
      strokeLine(drawn, 6, ROUTE);

      // Place outlines sit under the HTML cells, so only their outer half shows.
      placeStops.forEach((p) => {
        const chosen = p.node === e.selected;
        const near = p.node === e.hovered;
        ctx.lineJoin = "round";
        ctx.lineWidth = (chosen ? 13 : near ? 10 : 6) / Math.max(s, 0.3);
        ctx.strokeStyle = chosen ? ROUTE : near ? "#e0f2fe" : mix(hues[p.region.id], [255, 255, 255], 0.25);
        ctx.globalAlpha = e.reveal < 1 ? clamp((front - homeTree.cost[p.node] / farthest) / 0.25, 0, 1) : 1;
        const grow = growth(p.node);
        const c = cells[p.node];
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(grow, grow);
        ctx.translate(-c.x, -c.y);
        ctx.stroke(paths[p.node]);
        ctx.restore();
        ctx.globalAlpha = 1;
      });

      const resting = e.marker.x === cells[e.at].x && e.marker.y === cells[e.at].y && e.at < places.length;
      if (!resting) {
        ctx.beginPath();
        ctx.arc(e.marker.x, e.marker.y, clamp(11 / s, 11, 26), 0, Math.PI * 2);
        ctx.fillStyle = "#050b18";
        ctx.strokeStyle = ROUTE;
        ctx.lineWidth = clamp(6 / s, 6, 14);
        ctx.fill();
        ctx.stroke();
      }

      // HTML that follows the map.
      const place = (key: string, wx: number, wy: number, extra = "") => {
        const el = layer.current.get(key);
        if (el) el.style.transform = `translate(${((wx - left) * s).toFixed(1)}px, ${((wy - top) * s).toFixed(1)}px)${extra}`;
      };
      placeStops.forEach((p) => {
        place(`go:${p.id}`, cells[p.node].x, cells[p.node].y);
        const el = layer.current.get(`cell:${p.id}`);
        if (el) el.style.transform = `scale(${(s * growth(p.node)).toFixed(4)})`;
        const label = layer.current.get(`label:${p.id}`);
        if (label) {
          const below = (p.id === "about" ? 124 : 72) * s + 7;
          const px = (cells[p.node].x - left) * s;
          const py = (cells[p.node].y - top) * s;
          const half = p.place.label.length * 4.2 + 8;
          const z = e.zoomBox;
          const covered = z && px + half > z.left && px - half < z.right && py + below + 26 > z.top && py + below < z.bottom;
          label.style.transform = covered ? `translate(-50%, calc(-100% - ${below.toFixed(1)}px))` : `translate(-50%, ${below.toFixed(1)}px)`;
        }
      });
      const barred = Boolean(root.dataset.open) && !sheet(e.width);
      regionLabels.forEach((r) => {
        place(`region:${r.id}`, r.x, r.y, " translate(-50%, -50%)");
        // The site links cover the top of the map while a story is open, and the panel names the region.
        layer.current.get(`region:${r.id}`)?.classList.toggle("region-label-hidden", barred && (r.y - top) * s < 96);
      });
      placeCard();
      const whole = viewOf(e, null);
      root.toggleAttribute("data-whole", Math.abs(s / whole.s - 1) < 0.01 && Math.hypot(x - whole.x, y - whole.y) * s < 4);
      root.dataset.zoom = s < 0.42 ? "far" : s < 0.58 ? "mid" : "near";
      root.style.setProperty("--region-size", `${clamp(46 * s, 17, 40).toFixed(1)}px`);
    };

    let raf = 0;
    let live = true;
    resize();
    // The intro can wrap differently once the web font arrives.
    const fonts = document.fonts.ready.then(() => live && resize());

    const onHash = () => {
      const stop = stopFromHash(window.location.hash);
      setSelected(stop);
      travel(stop);
    };
    window.addEventListener("hashchange", onHash);

    const first = stopFromHash(window.location.hash);
    if (first) {
      setSelected(first);
      travel(first, true);
    }
    raf = requestAnimationFrame(step);

    // Fade in once the font and pictures are here, so nothing pops in part-way.
    const pictures = Array.from(root.querySelectorAll<HTMLImageElement>(".place img"), (img) => img.decode().catch(() => {}));
    const tooLong = new Promise((done) => setTimeout(done, LONGEST_WAIT));
    Promise.race([Promise.all([fonts, ...pictures]), tooLong]).then(() => {
      if (!live) return;
      e.revealStart = performance.now();
      setReady(true);
    });

    return () => {
      live = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      motion.removeEventListener("change", onMotion);
      window.removeEventListener("hashchange", onHash);
    };
  }, [travel]);

  // Pan, pinch and wheel.
  useEffect(() => {
    const root = rootRef.current!;
    const surface = root.querySelector<HTMLElement>(".map-surface")!;
    const pointers = new Map<number, Point>();
    let begin: Point | null = null;

    const set = (cam: Camera) => {
      const e = engineRef.current!;
      const next = { s: clamp(cam.s, 0.14, 2.2), x: clamp(cam.x, -200, 2600), y: clamp(cam.y, -200, 1700) };
      e.cam = e.to = e.from = next;
      e.dirty = true;
    };
    const zoomAt = (px: number, py: number, factor: number) => {
      const e = engineRef.current!;
      const s = clamp(e.cam.s * factor, 0.14, 2.2);
      const dx = px - e.width / 2;
      const dy = py - e.height / 2;
      set({ s, x: e.cam.x + dx / e.cam.s - dx / s, y: e.cam.y + dy / e.cam.s - dy / s });
    };

    const down = (ev: PointerEvent) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (!pointers.size) {
        begin = { x: ev.clientX, y: ev.clientY };
        dragged.current = false;
      }
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    };
    const move = (ev: PointerEvent) => {
      const prev = pointers.get(ev.pointerId);
      const e = engineRef.current;
      if (!prev || !e || !begin) return;
      const now = { x: ev.clientX, y: ev.clientY };
      if (!dragged.current && pointers.size === 1 && Math.hypot(now.x - begin.x, now.y - begin.y) < 6) return;
      if (!dragged.current) {
        dragged.current = true;
        surface.dataset.dragging = "true";
      }
      if (pointers.size === 1) {
        set({ ...e.cam, x: e.cam.x - (now.x - prev.x) / e.cam.s, y: e.cam.y - (now.y - prev.y) / e.cam.s });
      } else {
        const other = Array.from(pointers).find(([id]) => id !== ev.pointerId)![1];
        const before = Math.hypot(prev.x - other.x, prev.y - other.y) || 1;
        const after = Math.hypot(now.x - other.x, now.y - other.y);
        zoomAt((now.x + other.x) / 2, (now.y + other.y) / 2, after / before);
      }
      pointers.set(ev.pointerId, now);
    };
    const up = (ev: PointerEvent) => {
      pointers.delete(ev.pointerId);
      if (!pointers.size) delete surface.dataset.dragging;
    };
    // A drag that starts on a place should not open it.
    const click = (ev: MouseEvent) => {
      if (dragged.current && ev.detail > 0) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      // Zoomed out, places are small, so anywhere on a region opens it.
      const e = engineRef.current;
      const target = ev.target as Element;
      if (!dragged.current && e && root.dataset.zoom === "far" && (target.tagName === "CANVAS" || target.closest(".place"))) {
        const x = e.cam.x + (ev.clientX - e.width / 2) / e.cam.s;
        const y = e.cam.y + (ev.clientY - e.height / 2) / e.cam.s;
        const c = land.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
        if (ev.detail > 0 && Math.hypot(c.x - x, c.y - y) < 90) {
          ev.preventDefault();
          ev.stopPropagation();
          open(terrainRegion(c));
        }
      }
      dragged.current = false;
    };
    const wheel = (ev: WheelEvent) => {
      ev.preventDefault();
      zoomAt(ev.clientX, ev.clientY, Math.exp(-clamp(ev.deltaY, -120, 120) * 0.0022));
    };

    surface.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    surface.addEventListener("click", click, true);
    surface.addEventListener("wheel", wheel, { passive: false });
    return () => {
      surface.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      surface.removeEventListener("click", click, true);
      surface.removeEventListener("wheel", wheel);
    };
  }, [open]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key !== "Escape") return;
      if (selected) close();
      else setHint(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected, close]);

  useEffect(() => {
    if (!selected) return;
    panelRef.current?.scrollTo(0, 0);
    if (focusPanel.current) document.getElementById("story-heading")?.focus({ preventScroll: true });
    focusPanel.current = false;
  }, [selected]);

  const zoom = (factor: number) => {
    const e = engineRef.current;
    if (e) moveCamera({ ...e.cam, s: clamp(e.cam.s * factor, 0.14, 2.2) }, 220);
  };

  const previewRoute = (stop: Stop | null, focused = false) => {
    const e = engineRef.current;
    if (!e) return;
    e.hovered = stop?.node ?? -1;
    e.preview = stop && stop.node !== e.at && !e.travelling ? routeTo(dijkstra(e.at), stop.node).map((i) => cells[i]) : [];
    // Bring a place reached with the keyboard into view.
    if (stop && focused) {
      const c = cells[stop.node];
      const f = freeRect(e.width, e.height, Boolean(selected), e.introBottom);
      const sx = (c.x - e.cam.x) * e.cam.s + e.width / 2;
      const sy = (c.y - e.cam.y) * e.cam.s + e.height / 2;
      if (sx < f.x0 + 40 || sx > f.x1 - 40 || sy < f.y0 + 40 || sy > f.y1 - 60) {
        moveCamera({ s: e.cam.s, x: c.x + (e.width / 2 - (f.x0 + f.x1) / 2) / e.cam.s, y: c.y + (e.height / 2 - (f.y0 + f.y1) / 2) / e.cam.s }, 300);
      }
    }
    e.dirty = true;
  };

  const leave = () => {
    previewRoute(null);
    setHint(null);
  };
  const hover = (stop: Stop, card = false) => ({
    onPointerEnter: (ev: React.PointerEvent) => {
      if (ev.pointerType !== "mouse") return;
      previewRoute(stop);
      if (card) setHint(stop);
    },
    onPointerLeave: leave,
    onBlur: leave,
  });

  // Measure and place the hover card, and note where the zoom buttons are.
  const card = hint?.place && hint.id !== selected?.id ? hint : null;
  useEffect(() => {
    const e = engineRef.current;
    const el = layer.current.get("card");
    if (!e) return;
    e.card = card && el ? card.node : -1;
    if (!el) return;
    e.cardWidth = el.offsetWidth;
    e.cardHeight = el.offsetHeight;
    e.placeCard();
  }, [card]);
  useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    e.zoomBox = rootRef.current!.querySelector(".zoom")!.getBoundingClientRect();
    e.dirty = true;
  }, [selected]);

  const cellBoxes = useMemo(
    () =>
      placeStops.map((p) => {
        const shape = shapes[p.node];
        const c = cells[p.node];
        const x0 = Math.min(...shape.map((v) => v.x));
        const y0 = Math.min(...shape.map((v) => v.y));
        const x1 = Math.max(...shape.map((v) => v.x));
        const y1 = Math.max(...shape.map((v) => v.y));
        return {
          stop: p,
          box: { left: x0 - c.x, top: y0 - c.y, width: x1 - x0, height: y1 - y0, transformOrigin: `${c.x - x0}px ${c.y - y0}px` },
          clip: `polygon(${shape.map((v) => `${v.x - x0}px ${v.y - y0}px`).join(", ")})`,
        };
      }),
    [],
  );

  const index = selected ? stops.indexOf(selected) : -1;
  const previous = index > 0 ? stops[index - 1] : null;
  const next = index >= 0 ? (stops[index + 1] ?? null) : null;
  const nameOf = (s: Stop) => s.place?.label ?? s.region.name;

  return (
    <div className="map" ref={rootRef} data-open={selected ? "true" : undefined} data-ready={ready || undefined}>
      <div className="map-surface">
        <canvas ref={wavesRef} aria-hidden="true" />
        <canvas ref={canvasRef} aria-hidden="true" />
        {regionLabels.map((r) => {
          const stop = stopById.get(r.id)!;
          return (
            <button
              key={r.id}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              ref={keep(`region:${r.id}`)}
              className="region-label"
              data-region={r.id}
              onClick={() => open(r.id)}
              {...hover(stop)}
            >
              {stop.region.name}
            </button>
          );
        })}
        {cellBoxes.map(({ stop, box, clip }) => {
          const { place } = stop;
          const Icon = cellIcons[place.id];
          const picture = place.cell;
          return (
            <button
              key={stop.id}
              type="button"
              ref={keep(`go:${stop.id}`)}
              className="place"
              data-region={stop.region.id}
              aria-current={selected?.id === stop.id ? "location" : undefined}
              onClick={() => open(stop.id)}
              onFocus={(ev) => {
                if (!ev.currentTarget.matches(":focus-visible")) return;
                previewRoute(stop, true);
                setHint(stop);
              }}
              {...hover(stop, true)}
            >
              <span ref={keep(`cell:${stop.id}`)} className="place-cell" style={{ ...box, clipPath: clip }}>
                {picture ? (
                  <Image src={picture.src} alt="" fill sizes="240px" draggable={false} className={picture.fit === "logo" ? "place-logo" : "place-photo"} priority={place.id === "about"} />
                ) : (
                  Icon && <Icon className="place-icon" aria-hidden="true" />
                )}
              </span>
              <span ref={keep(`label:${stop.id}`)} className="place-label">
                {place.label}
              </span>
            </button>
          );
        })}
        {card?.place && (
          <div key={card.id} ref={keep("card")} className="card" data-region={card.region.id} aria-hidden="true">
            <strong>{card.place.title}</strong>
            {cardLines(card.place).map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
        )}
      </div>

      <header className="intro">
        <h1>Arjun Karthik</h1>
        <p>
          Software Engineering &amp; Management student at McMaster University, looking for new graduate software engineering roles. Check out my experience and projects on the map shown!
        </p>
      </header>

      <nav className="legend" aria-label="Places on the map">
        {regions.map((r) => {
          const stop = stopById.get(r.id)!;
          return (
            <button
              key={r.id}
              type="button"
              ref={placesIn(r.id).length > 1 ? keep(`go:${r.id}`) : undefined}
              data-region={r.id}
              aria-current={selected?.region.id === r.id ? "true" : undefined}
              onClick={() => open(r.id)}
              {...hover(stop)}
            >
              {r.name}
            </button>
          );
        })}
      </nav>

      <nav className="site-links" aria-label="Site">
        <a href={`${basePath}/overview`}>Overview</a>
        <SocialLinks />
        <a href={`${basePath}/${resumeFile}`} download={resumeFile}>
          Resume
        </a>
      </nav>

      <div className="zoom">
        <button type="button" className="zoom-step" onClick={() => zoom(1.35)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="zoom-step" onClick={() => zoom(1 / 1.35)} aria-label="Zoom out">
          −
        </button>
        <button type="button" onClick={() => engineRef.current && moveCamera(frame(engineRef.current, islandBounds, Boolean(selected), 1), 700)}>
          Whole map
        </button>
      </div>

      {selected && (
        <aside className="panel" ref={panelRef} aria-labelledby="story-heading" data-region={selected.region.id}>
          <div className="panel-bar">
            {selected.place && placesIn(selected.region.id).length > 1 ? (
              <button type="button" className="text-button" onClick={() => open(selected.region.id)}>
                {selected.region.name}
              </button>
            ) : (
              <span />
            )}
            <button type="button" className="text-button" onClick={close}>
              Close
            </button>
          </div>

          {selected.place ? (
            <Story place={selected.place} headingId="story-heading" />
          ) : (
            <div className="story">
              <h2 className="story-title" id="story-heading" tabIndex={-1}>
                {selected.region.name}
              </h2>
              <p className="story-summary">{selected.region.intro}</p>
              <ul className="stops">
                {placesIn(selected.region.id).map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => open(p.id)} {...hover(stopById.get(p.id)!)}>
                      <strong>{p.region === "coops" ? p.org : p.title}</strong>
                      <span>{p.region === "coops" ? `${p.title}, ${p.period}` : (p.period ?? p.roles?.[0].role)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="panel-steps">
            {previous && (
              <button type="button" onClick={() => open(previous.id)}>
                <span>Previous</span>
                {nameOf(previous)}
              </button>
            )}
            {next && (
              <button type="button" onClick={() => open(next.id)}>
                <span>Next</span>
                {nameOf(next)}
              </button>
            )}
          </div>
        </aside>
      )}

      <noscript>
        <style>{".map { animation: none; }"}</style>
        <p className="noscript">
          The map needs JavaScript. <a href={`${basePath}/overview`}>Read the overview</a>.
        </p>
      </noscript>
    </div>
  );
}
