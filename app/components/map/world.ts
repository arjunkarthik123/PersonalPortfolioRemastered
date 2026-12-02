import data from "../../data/world.json";
import { places, regions, type Place, type Region, type RegionId } from "../../data/places";

export interface Cell {
  x: number;
  y: number;
  /** 0 deep sea, 1 shallows, then 2 + region index. */
  t: number;
  /** Height, 0 to 99. */
  h: number;
  v: number[];
  n: number[];
}

export interface Point {
  x: number;
  y: number;
}

export interface Stop {
  id: string;
  node: number;
  region: Region;
  place?: Place;
}

export const cells: Cell[] = data.cells;
export const worldSize = { width: data.width, height: data.height };

const nodeOf = data.places as Record<string, number>;
const gateOf = data.gates as Record<string, number>;

export const polygon = (cell: Cell): Point[] => cell.v.map((i) => ({ x: data.verts[i * 2], y: data.verts[i * 2 + 1] }));
export const terrainRegion = (cell: Cell) => data.regions[cell.t - 2] as RegionId;

/** Everywhere you can travel to: each region with several places, and each place. */
export const stops: Stop[] = regions.flatMap((region) => {
  const inside = places.filter((p) => p.region === region.id);
  const own = inside.map((place) => ({ id: place.id, node: nodeOf[place.id], region, place }));
  return inside.length > 1 ? [{ id: region.id, node: gateOf[region.id], region }, ...own] : own;
});
export const stopById = new Map(stops.map((s) => [s.id, s]));
export const placeStops = stops.filter((s): s is Stop & { place: Place } => Boolean(s.place));

// Links shared before the redesign keep working.
const oldHashes: Record<string, string> = { experience: "coops", hero: "about", research: "academia", paper: "nlp" };
export const stopFromHash = (hash: string) => {
  const id = decodeURIComponent(hash.replace(/^#/, ""));
  return stopById.get(oldHashes[id] ?? id) ?? null;
};

export interface Tree {
  from: number;
  cost: Float64Array;
  prev: Int32Array;
}

/** Dijkstra's algorithm from one cell to every cell on the island. Climbing costs more. */
export function dijkstra(from: number): Tree {
  const cost = new Float64Array(cells.length).fill(Infinity);
  const prev = new Int32Array(cells.length).fill(-1);
  const heap: [number, number][] = [[0, from]];
  cost[from] = 0;

  while (heap.length) {
    const [d, u] = heap[0];
    const tail = heap.pop()!;
    if (heap.length) {
      heap[0] = tail;
      for (let i = 0; ; ) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[i], heap[m]] = [heap[m], heap[i]];
        i = m;
      }
    }
    if (d > cost[u]) continue;
    const a = cells[u];
    for (const v of a.n) {
      const b = cells[v];
      // Going through a place costs extra, so routes pass around it.
      const through = v < places.length ? 260 : 0;
      const next = d + Math.hypot(a.x - b.x, a.y - b.y) * (1 + b.h / 50) + through;
      if (next >= cost[v]) continue;
      cost[v] = next;
      prev[v] = u;
      heap.push([next, v]);
      for (let i = heap.length - 1; i > 0; ) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= heap[i][0]) break;
        [heap[i], heap[p]] = [heap[p], heap[i]];
        i = p;
      }
    }
  }
  return { from, cost, prev };
}

export function routeTo(tree: Tree, to: number): number[] {
  const route: number[] = [];
  for (let u = to; u !== -1; u = tree.prev[u]) route.unshift(u);
  return route[0] === tree.from ? route : [to];
}
