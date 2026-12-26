import { clampCamera, clampPoint, clampZoom, load, save, zoomAt, type Camera, type Placement, type Point } from "./layout";

type Gesture =
  | { kind: "pan"; pointer: number; from: Point; camera: Camera }
  | { kind: "move"; pointer: number; from: Point; id: string; at: Point }
  | { kind: "pinch"; middle: Point; spread: number; camera: Camera };

type Parts = { preview: HTMLElement; label: HTMLElement; scaled: HTMLElement };

const HOME: Camera = { x: 48, y: 88, z: 1 };
/** Room around things when fitting them, in screen pixels. The top has the labels and the bottom the controls. */
const MARGIN = { top: 64, side: 32, bottom: 88 };
const INTERACTIVE = "a, button, input, select, textarea, summary, [contenteditable], [role=button], [role=slider], [role=textbox]";

/**
 * The camera, and where things are. It works on the elements directly, so moving around never renders the previews.
 * `root` is the window onto the canvas, and `world` is what moves under it.
 */
export function startCanvas(root: HTMLElement, world: HTMLElement, key: string) {
  const { camera: savedCamera, positions: moved } = load(key);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const stop = new AbortController();
  const { signal } = stop;

  let camera = savedCamera ?? HOME;
  let items = new Map<string, Placement>();
  let parts = new Map<string, Parts>();
  let ready = false;

  // Drawing. Everything waits for the next frame, so a burst of events is one update.
  let frame = 0;
  let drawnZoom = 0;
  const dirty = new Set<string>();
  let flight: { from: Camera; to: Camera; start?: number } | undefined;

  const draw = () => (frame ||= requestAnimationFrame(render));

  function render(now: number) {
    frame = 0;
    if (flight) {
      flight.start ??= now;
      const t = Math.min(1, (now - flight.start) / 220);
      camera = between(flight.from, flight.to, 1 - (1 - t) ** 3, root);
      if (t < 1) draw();
      else {
        camera = flight.to;
        flight = undefined;
        remember();
      }
    }
    world.style.transform = `translate(${camera.x}px, ${camera.y}px) scale(${camera.z})`;
    for (const id of dirty) place(id);
    dirty.clear();
    if (drawnZoom !== camera.z) {
      drawnZoom = camera.z;
      for (const id of items.keys()) scaleLabel(id);
    }
  }

  const position = (id: string): Point => moved.get(id) ?? items.get(id)!;

  function place(id: string) {
    const found = parts.get(id);
    if (!found) return;
    const { x, y } = position(id);
    found.preview.style.transform = found.label.style.transform = `translate(${x}px, ${y}px)`;
  }

  /** Labels stay the same size on screen until they'd run into each other, and can use a bit of the gap beside their preview. */
  function scaleLabel(id: string) {
    const label = parts.get(id)?.scaled;
    if (!label) return;
    const z = Math.max(camera.z, 0.25);
    label.style.transform = `scale(${1 / z})`;
    label.style.width = `${(items.get(id)!.width + 60) * z}px`;
  }

  // Saving, a moment after things settle.
  let saving: ReturnType<typeof setTimeout> | undefined;
  function remember() {
    clearTimeout(saving);
    saving = setTimeout(flush, 300);
  }
  function flush() {
    if (saving === undefined) return;
    clearTimeout(saving);
    saving = undefined;
    save(key, flight?.to ?? camera, new Map([...moved].filter(([id]) => items.has(id))));
  }

  // The camera.
  function look(to: Camera) {
    flight = undefined;
    camera = clampCamera(to);
    draw();
    remember();
  }
  function fly(to: Camera) {
    if (calm.matches || document.hidden) return look(to);
    flight = { from: camera, to: clampCamera(to) };
    draw();
    remember();
  }
  const target = () => flight?.to ?? camera;
  const middle = (): Point => ({ x: root.clientWidth / 2, y: root.clientHeight / 2 });

  function framing(ids: string[], most: number): Camera {
    const boxes = ids.map((id) => ({ ...items.get(id)!, ...position(id) }));
    if (!boxes.length) return HOME;
    const left = Math.min(...boxes.map(({ x }) => x));
    const top = Math.min(...boxes.map(({ y }) => y));
    const width = Math.max(...boxes.map((b) => b.x + b.width)) - left;
    const height = Math.max(...boxes.map((b) => b.y + b.height)) - top;
    const roomX = Math.max(1, root.clientWidth - MARGIN.side * 2);
    const roomY = Math.max(1, root.clientHeight - MARGIN.top - MARGIN.bottom);
    const z = clampZoom(Math.min(most, roomX / width, roomY / height));
    return {
      x: MARGIN.side + (roomX - width * z) / 2 - left * z,
      y: MARGIN.top + (roomY - height * z) / 2 - top * z,
      z,
    };
  }

  /** Moves the camera just enough to show an element, for when the keyboard reaches something off screen. */
  function uncover(element: Element) {
    const box = element.getBoundingClientRect();
    const view = root.getBoundingClientRect();
    const shift = (low: number, high: number, from: number, to: number) => (low < from || high - low > to - from ? from - low : high > to ? to - high : 0);
    const x = box.right < view.left + 16 || box.left > view.right - 16 || box.width < view.width - 32 ? shift(box.left, box.right, view.left + 16, view.right - 16) : 0;
    const y = box.height < view.height - 112 ? shift(box.top, box.bottom, view.top + 24, view.bottom - MARGIN.bottom) : 0;
    if (x || y) look({ ...camera, x: camera.x + x, y: camera.y + y });
  }

  // Gestures. Only one thing owns the pointer at a time.
  let gesture: Gesture | undefined;
  let space = false;
  let swallow = false;
  let front = 1;
  const touches = new Map<number, Point>();

  const local = (event: { clientX: number; clientY: number }): Point => {
    const { left, top } = root.getBoundingClientRect();
    return { x: event.clientX - left, y: event.clientY - top };
  };
  const within = (event: Event, selector: string) => (event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null);

  function own(event: PointerEvent, next: Gesture) {
    flight = undefined;
    gesture = next;
    root.setPointerCapture(event.pointerId);
  }

  function finish() {
    if (!gesture) return;
    gesture = undefined;
    remember();
  }

  /** The click that ends a pan or a pinch isn't meant for what's under it. */
  const swallowClick = () => {
    swallow = true;
  };
  const allowClicks = () => setTimeout(() => (swallow = false));

  function pinch() {
    const [a, b] = [...touches.values()];
    gesture = { kind: "pinch", middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, spread: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), camera };
  }

  function down(event: PointerEvent) {
    if (within(event, "[data-canvas-controls]")) return;
    const from = local(event);
    if (event.pointerType === "touch") {
      touches.set(event.pointerId, from);
      if (touches.size > 2) return;
      if (touches.size === 2) {
        flight = undefined;
        for (const id of touches.keys()) root.setPointerCapture(id);
        swallowClick();
        event.stopPropagation();
        return pinch();
      }
    }
    if (gesture) return;
    const forced = event.button === 1 || (event.button === 0 && space);
    if (forced) {
      event.stopPropagation();
      swallowClick();
      return own(event, { kind: "pan", pointer: event.pointerId, from, camera });
    }
    if (event.button !== 0) return;
    const id = within(event, "[data-canvas-move]")?.dataset.canvasMove;
    if (id && items.has(id)) {
      parts.get(id)!.preview.style.zIndex = `${++front}`;
      return own(event, { kind: "move", pointer: event.pointerId, from, id, at: position(id) });
    }
    if (!within(event, "[data-canvas-item]")) own(event, { kind: "pan", pointer: event.pointerId, from, camera });
  }

  function move(event: PointerEvent) {
    const at = local(event);
    if (touches.has(event.pointerId)) touches.set(event.pointerId, at);
    if (!gesture) return;
    if (gesture.kind === "pinch") {
      const [a, b] = [...touches.values()];
      if (!a || !b) return;
      const { middle: start, spread, camera: was } = gesture;
      const zoomed = zoomAt(was, start, (was.z * Math.hypot(a.x - b.x, a.y - b.y)) / spread);
      camera = clampCamera({ ...zoomed, x: zoomed.x + (a.x + b.x) / 2 - start.x, y: zoomed.y + (a.y + b.y) / 2 - start.y });
    } else if (event.pointerId !== gesture.pointer) return;
    else if (gesture.kind === "pan") {
      camera = clampCamera({ ...gesture.camera, x: gesture.camera.x + at.x - gesture.from.x, y: gesture.camera.y + at.y - gesture.from.y });
    } else {
      const { id, at: was, from } = gesture;
      moved.set(id, clampPoint({ x: was.x + (at.x - from.x) / camera.z, y: was.y + (at.y - from.y) / camera.z }));
      dirty.add(id);
    }
    draw();
  }

  function up(event: PointerEvent) {
    touches.delete(event.pointerId);
    if (gesture?.kind === "pinch" ? touches.size < 2 : gesture?.pointer === event.pointerId) finish();
    if (!touches.size) allowClicks();
  }

  function letGo() {
    for (const id of touches.keys()) if (root.hasPointerCapture(id)) root.releasePointerCapture(id);
    if (gesture && gesture.kind !== "pinch" && root.hasPointerCapture(gesture.pointer)) root.releasePointerCapture(gesture.pointer);
    touches.clear();
    space = false;
    swallow = false;
    finish();
  }

  function wheel(event: WheelEvent) {
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? root.clientHeight : 1;
    const [dx, dy] = [event.deltaX * unit, event.deltaY * unit];
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      // A mouse wheel jumps by a hundred or so, where a pinch moves by a few.
      return look(zoomAt(camera, local(event), camera.z * Math.exp(-Math.max(-40, Math.min(40, dy)) * 0.01)));
    }
    if (scrolls(event.target, root, dx, dy)) return;
    event.preventDefault();
    look({ ...camera, x: camera.x - dx, y: camera.y - dy });
  }

  /** Safari reports a trackpad pinch this way instead of as a wheel. On touchscreens the pointers already handle it. */
  let safariZoom = 1;
  function safariPinch(event: Event) {
    event.preventDefault();
    if (touches.size) return;
    const { scale, clientX, clientY } = event as Event & { scale: number; clientX: number; clientY: number };
    if (event.type === "gesturestart") safariZoom = camera.z;
    else look(zoomAt(camera, local({ clientX, clientY }), safariZoom * scale));
  }

  function keydown(event: KeyboardEvent) {
    const active = document.activeElement;
    const onCanvas = active === root || active === document.body;
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (event.key === " " && plain && (onCanvas || (root.contains(active) && !active!.closest(INTERACTIVE)))) {
      space = true;
      return event.preventDefault();
    }
    if (active !== root || !plain || event.defaultPrevented) return;
    const step = event.shiftKey ? 320 : 80;
    const pan = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[event.key];
    if (pan) look({ ...target(), x: target().x + pan[0], y: target().y + pan[1] });
    else if (event.key === "+" || event.key === "=") zoomBy(1.25);
    else if (event.key === "-" || event.key === "_") zoomBy(0.8);
    else if (event.key === "0") reset();
    else if (event.key === "1") fit();
    else return;
    event.preventDefault();
  }

  const zoomBy = (times: number) => fly(zoomAt(target(), middle(), target().z * times));
  const fit = () => fly(framing([...items.keys()], 1));
  const reset = () => fly(HOME);

  const early = { capture: true, signal };
  root.addEventListener("pointerdown", down, early);
  root.addEventListener("pointermove", move, early);
  root.addEventListener("pointerup", up, early);
  root.addEventListener("pointercancel", up, early);
  root.addEventListener("lostpointercapture", (event) => event.target === root && up(event), { signal });
  // Middle click would start autoscroll, and a drag with Space would focus or select what's under it.
  root.addEventListener("mousedown", (event) => (event.button === 1 || space) && event.preventDefault(), early);
  for (const type of ["click", "auxclick"] as const) {
    root.addEventListener(
      type,
      (event) => {
        if (!swallow) return;
        event.preventDefault();
        event.stopPropagation();
      },
      early,
    );
  }
  root.addEventListener("wheel", wheel, { passive: false, signal });
  for (const type of ["gesturestart", "gesturechange", "gestureend"]) root.addEventListener(type, safariPinch, { passive: false, signal });
  root.addEventListener("focusin", (event) => {
    const element = event.target as Element;
    if (element !== root && !element.closest("[data-canvas-controls]") && element.matches(":focus-visible")) uncover(element);
  }, { signal });
  addEventListener("keydown", keydown, { signal });
  addEventListener("keyup", (event) => event.key === " " && (space = false), { signal });
  addEventListener("blur", letGo, { signal });
  addEventListener("pagehide", flush, { signal });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    letGo();
    flush();
  }, { signal });

  // A sideways swipe would otherwise go back a page in Chrome.
  const page = document.documentElement.style;
  const overscroll = page.overscrollBehaviorX;
  page.overscrollBehaviorX = "none";

  return {
    /** Call it again whenever the list changes. Nothing that's already there moves. */
    setItems(next: Placement[]) {
      items = new Map(next.map((item) => [item.id, item]));
      parts = new Map();
      for (const { id } of next) {
        const find = (name: string) => world.querySelector<HTMLElement>(`[data-canvas-${name}="${CSS.escape(id)}"]`);
        const [preview, label] = [find("preview"), find("label")];
        if (preview && label) parts.set(id, { preview, label, scaled: label.firstElementChild as HTMLElement });
        dirty.add(id);
      }
      if (!ready && !savedCamera) camera = framing([...items.keys()], 1);
      ready = true;
      drawnZoom = 0;
      cancelAnimationFrame(frame);
      render(performance.now());
      world.style.visibility = "visible";
    },
    zoomBy,
    fit,
    reset,
    /** Centers one item, zooming out only if it wouldn't fit. */
    reveal(id: string) {
      if (items.has(id)) fly(framing([id], target().z));
    },
    nudge(id: string, by: Point) {
      if (!items.has(id)) return;
      const { x, y } = position(id);
      moved.set(id, clampPoint({ x: x + by.x, y: y + by.y }));
      place(id);
      const handle = world.querySelector(`[data-canvas-move="${CSS.escape(id)}"]`);
      if (handle) uncover(handle);
      remember();
    },
    stop() {
      letGo();
      flush();
      cancelAnimationFrame(frame);
      stop.abort();
      page.overscrollBehaviorX = overscroll;
    },
  };
}

export type CanvasController = ReturnType<typeof startCanvas>;

/** Part of the way between two cameras. The zoom changes evenly, and what's in the middle of the screen moves in a line. */
function between(from: Camera, to: Camera, t: number, root: HTMLElement): Camera {
  const z = from.z * (to.z / from.z) ** t;
  const along = (a: number, b: number, half: number) => {
    const [start, end] = [(half - a) / from.z, (half - b) / to.z];
    return half - (start + (end - start) * t) * z;
  };
  return { x: along(from.x, to.x, root.clientWidth / 2), y: along(from.y, to.y, root.clientHeight / 2), z };
}

/** Whether something between an element and the canvas can still scroll that way itself. */
function scrolls(target: EventTarget | null, root: HTMLElement, dx: number, dy: number) {
  const sideways = Math.abs(dx) > Math.abs(dy);
  for (let el = target instanceof Element ? target : null; el && el !== root; el = el.parentElement) {
    const [size, room, at, by] = sideways ? [el.scrollWidth, el.clientWidth, el.scrollLeft, dx] : [el.scrollHeight, el.clientHeight, el.scrollTop, dy];
    if (size <= room + 1 || !by) continue;
    const style = getComputedStyle(el);
    if (!/auto|scroll/.test(sideways ? style.overflowX : style.overflowY)) continue;
    if (by < 0 ? at > 0 : at + room < size - 1) return true;
  }
  return false;
}
