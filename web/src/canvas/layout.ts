export type Point = { x: number; y: number };
/** Where the canvas sits on screen, and how big it's drawn. */
export type Camera = Point & { z: number };
export type Placement = Point & { id: string; width: number; height: number };

export const MIN_ZOOM = 0.08;
export const MAX_ZOOM = 4;
const FARTHEST = 50_000;

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
export const clampZoom = (z: number) => clamp(z, MIN_ZOOM, MAX_ZOOM);
export const clampPoint = ({ x, y }: Point): Point => ({ x: clamp(x, -FARTHEST, FARTHEST), y: clamp(y, -FARTHEST, FARTHEST) });
export const clampCamera = ({ x, y, z }: Camera): Camera => {
  const far = FARTHEST * MAX_ZOOM;
  return { x: clamp(x, -far, far), y: clamp(y, -far, far), z: clampZoom(z) };
};

/** Zooms, keeping whatever is under a point on screen where it is. */
export function zoomAt(camera: Camera, at: Point, zoom: number): Camera {
  const z = clampZoom(zoom);
  return { x: at.x - ((at.x - camera.x) * z) / camera.z, y: at.y - ((at.y - camera.y) * z) / camera.z, z };
}

/** Only what's been moved by hand is saved, so everything else follows the positions in the source. */
export type Saved = { camera?: Camera; positions: Map<string, Point> };

const VERSION = 1;
const LONGEST = 100_000;
const MOST = 1_000;

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const isPoint = (value: unknown): value is Point => isObject(value) && Number.isFinite(value.x) && Number.isFinite(value.y);

export function load(key: string): Saved {
  const saved: Saved = { positions: new Map() };
  try {
    const text = localStorage.getItem(key);
    if (!text || text.length > LONGEST) return saved;
    const data: unknown = JSON.parse(text);
    if (!isObject(data) || data.version !== VERSION) return saved;
    const { camera, positions } = data;
    if (isPoint(camera) && Number.isFinite((camera as Camera).z)) saved.camera = clampCamera(camera as Camera);
    if (isObject(positions)) {
      for (const [id, at] of Object.entries(positions).slice(0, MOST)) if (isPoint(at)) saved.positions.set(id, clampPoint(at));
    }
  } catch {
    // Unreadable or blocked storage is the same as having nothing saved.
  }
  return saved;
}

export function save(key: string, camera: Camera, positions: Map<string, Point>) {
  try {
    localStorage.setItem(key, JSON.stringify({ version: VERSION, camera, positions: Object.fromEntries(positions) }));
  } catch {
    // Full or blocked storage. The canvas still works, it just won't be remembered.
  }
}
