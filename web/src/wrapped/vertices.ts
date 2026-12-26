/** How many dots each nib of the logo has. In the export they're nib by nib, in the same order as the nibs. */
const DOTS = 13;

/**
 * How close to a dot a press has to be to pick it up, in CSS pixels. Not much for a finger either, as the dots are
 * close together.
 */
const REACH = { mouse: 10, touch: 18 };

/** The size of a frame. Dots stay at least this far inside it, so they can always be picked up again. */
const [WIDTH, HEIGHT, EDGE] = [1092, 2197, 20];

type Point = { x: number; y: number };
/** `nib` is the group its lines are in. */
type Dot = Point & { circle: SVGCircleElement; nib: Element };
/** A point of a path, or the handle of a curve, as how far it is from the dot it moves with. */
type Anchor = { dot: Dot; dx: number; dy: number };
type Line = { path: Element; commands: { type: string; anchors: Anchor[] }[] };

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Takes a path apart and ties it to the dots. Only absolute M, L, H, V, C and Z, which is all the logo has. */
function tie(path: Element, dots: Dot[]): Line {
  let at: Point = { x: 0, y: 0 };
  const nearest = (point: Point) =>
    dots.reduce((best, dot) => (far(dot, point) < far(best, point) ? dot : best));
  const anchor = (point: Point, dot: Dot): Anchor => ({
    dot,
    dx: point.x - dot.x,
    dy: point.y - dot.y,
  });

  const commands = [...path.getAttribute("d")!.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)].map(
    ([, type, rest]) => {
      if (type === "Z") return { type, anchors: [] };
      const n = (rest.match(/-?[\d.]+/g) ?? []).map(Number);
      const from = nearest(at);
      if (type === "H") at = { x: n[0], y: at.y };
      else if (type === "V") at = { x: at.x, y: n[0] };
      else at = { x: n[n.length - 2], y: n[n.length - 1] };
      const to = nearest(at);
      // A curve's handles go with the point they belong to.
      if (type === "C")
        return {
          type,
          anchors: [
            anchor({ x: n[0], y: n[1] }, from),
            anchor({ x: n[2], y: n[3] }, to),
            anchor(at, to),
          ],
        };
      return { type: type === "M" ? "M" : "L", anchors: [anchor(at, to)] };
    },
  );
  return { path, commands };
}

function draw({ path, commands }: Line) {
  const d = commands.map(
    ({ type, anchors }) =>
      type + anchors.map(({ dot, dx, dy }) => `${dot.x + dx} ${dot.y + dy}`).join(" "),
  );
  path.setAttribute("d", d.join(""));
}

/**
 * Lets every dot of the cover's logo be dragged, and bends its lines along. `svg` holds `logo` from art.ts. A press
 * anywhere on the logo never swipes, even if it misses the dots. Returns what undoes it.
 */
export function editVertices(svg: SVGSVGElement) {
  const nibs = [...svg.querySelectorAll(".nib")];
  const dots = [...svg.querySelectorAll<SVGCircleElement>(".dot")].map((circle, i): Dot => ({
    circle,
    nib: nibs[Math.floor(i / DOTS)],
    x: circle.cx.baseVal.value,
    y: circle.cy.baseVal.value,
  }));
  /** The circle around the whole logo, as it is before anything is dragged. */
  const middle: Point = {
    x: dots.reduce((sum, { x }) => sum + x, 0) / dots.length,
    y: dots.reduce((sum, { y }) => sum + y, 0) / dots.length,
  };
  const radius = Math.max(...dots.map((dot) => far(dot, middle)));
  /** The lines of the nibs that have been changed. */
  const lines = new Map<Element, Line[]>();
  const held = new Map<number, Anchor>();
  // The lettering and the note are over the logo, and a dot can be dragged under them. So it listens on the whole screen.
  const scene = svg.parentElement!;
  const listening = new AbortController();
  let near: Dot | null = null;

  /** The export draws a nib as fills and masked lines. The masks hide lines that cross, so a changed nib gets plain ones. */
  const open = (nib: Element) => {
    // No fills anywhere from now on, or one nib would hide the lines of another that's dragged under it.
    for (const fill of svg.querySelectorAll(".nib > use")) fill.remove();
    for (const other of nibs) (other.lastElementChild as SVGPathElement).style.fill = "none";

    const [under, line, base] = nib.querySelectorAll<SVGPathElement>(":scope > path");
    under.remove();
    line.removeAttribute("mask");
    line.style.fill = "none";
    // As thick as they look with the masks on.
    line.setAttribute("stroke-width", "1.31");
    base.setAttribute("stroke-width", "1.96");
    const own = dots.filter((dot) => dot.nib === nib);
    lines.set(nib, [tie(line, own), tie(base, own)]);
  };

  /** Where the pointer is, in the frame's units, and how many of those a CSS pixel is. */
  const locate = (event: PointerEvent) => {
    const box = svg.getBoundingClientRect();
    const unit = WIDTH / box.width;
    return { x: (event.clientX - box.left) * unit, y: (event.clientY - box.top) * unit, unit };
  };

  const find = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest("button")) return null;
    const at = locate(event);
    let reach = (event.pointerType === "mouse" ? REACH.mouse : REACH.touch) * at.unit;
    let found: Dot | null = null;
    for (const dot of dots) {
      if (far(dot, at) > reach) continue;
      reach = far(dot, at);
      found = dot;
    }
    // Not before it has popped in.
    return found && getComputedStyle(found.circle).opacity !== "0" ? found : null;
  };

  const light = () => {
    const lit = new Set([near, ...[...held.values()].map(({ dot }) => dot)]);
    for (const dot of dots) dot.circle.toggleAttribute("data-lit", lit.has(dot));
    scene.style.cursor = held.size > 0 ? "grabbing" : near ? "grab" : "";
  };

  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const dot = find(event);
    const at = locate(event);
    // The player never hears of a press on the logo, or it would count as the start of a swipe.
    if (dot || far(at, middle) < radius) event.stopPropagation();
    if (!dot) return;
    held.set(event.pointerId, { dot, dx: dot.x - at.x, dy: dot.y - at.y });
    svg.setPointerCapture(event.pointerId);
    light();
  };

  const onMove = (event: PointerEvent) => {
    const grip = held.get(event.pointerId);
    if (!grip) {
      const was = near;
      near = event.pointerType === "mouse" ? find(event) : null;
      if (near !== was) light();
      return;
    }
    const { dot, dx, dy } = grip;
    if (!lines.has(dot.nib)) open(dot.nib);
    const at = locate(event);
    dot.x = Math.min(WIDTH - EDGE, Math.max(EDGE, at.x + dx));
    dot.y = Math.min(HEIGHT - EDGE, Math.max(EDGE, at.y + dy));
    dot.circle.setAttribute("cx", String(dot.x));
    dot.circle.setAttribute("cy", String(dot.y));
    lines.get(dot.nib)!.forEach(draw);
  };

  const onUp = (event: PointerEvent) => {
    if (held.delete(event.pointerId)) light();
  };

  const onLeave = () => {
    near = null;
    light();
  };

  const { signal } = listening;
  scene.addEventListener("pointerdown", onDown, { signal });
  scene.addEventListener("pointermove", onMove, { signal });
  scene.addEventListener("pointerup", onUp, { signal });
  scene.addEventListener("pointercancel", onUp, { signal });
  scene.addEventListener("pointerleave", onLeave, { signal });
  return () => {
    listening.abort();
    scene.style.cursor = "";
  };
}
