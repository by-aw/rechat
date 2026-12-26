import { css, p3 } from "@/gl/color";
import { renderer } from "@/gl/renderer";
import type { Paint } from "@/gl/use-painting";
import { SHOEGAZE_DAB } from "./brushes";
import type { Drawing } from "./drawing";
import type { Settings } from "./effects";
import { drawTexture, type Texture } from "./shader";

/** How many drawings the flip books have. */
const FLIPS = 4;
/** How big the dab is in SHOEGAZE_DAB. */
const DAB = 202;

/** Gets a word ready to draw on a canvas of this size. */
export function prepare(drawing: Drawing, width: number, height: number): Paint {
  const { look, dabs = [] } = drawing;
  if (look.effect === "neon" || look.effect === "hollow") return fuzz(drawing, look.settings, dabs, width, height);
  return texture(drawing, width, height);
}

function surface(width: number, height: number, { area }: Drawing, colorSpace: PredefinedColorSpace) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { colorSpace })!;
  context.setTransform(width / area.width, 0, 0, height / area.height, (-area.x * width) / area.width, (-area.y * height) / area.height);
  return context;
}

/** Neon and hollow: dabs of the Shoegaze brush, stamped from a few small pictures of it. */
function fuzz(drawing: Drawing, settings: Settings["neon" | "hollow"], dabs: number[][], width: number, height: number): Paint {
  const { area } = drawing;
  const { dabSize, dabVariety, every } = settings;
  const glow = "glow" in settings ? settings.glow : undefined;
  const squirm = "squirm" in settings ? settings.squirm : 0;
  const scale = width / area.width;
  const size = Math.ceil(dabSize * (1 + dabVariety) * scale) + 2;
  const shape = new Path2D(SHOEGAZE_DAB);

  const stamps = dabs.map((_, i) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d", { colorSpace: "display-p3" })!;
    // Figma turns each dab at random, and varies its size.
    const zoom = (dabSize / DAB) * (1 + dabVariety * (((i * 7) % dabs.length) / (dabs.length / 2) - 1)) * scale;
    context.translate(size / 2, size / 2);
    context.rotate((i * 2 * Math.PI) / dabs.length);
    context.scale(zoom, zoom);
    context.translate(-96, -101);
    context.fillStyle = css(glow ?? settings.color);
    context.fill(shape);
    return canvas;
  });

  const flip = (n: number) => {
    const context = surface(width, height, drawing, "display-p3");
    if (glow) {
      context.fillStyle = css(settings.color);
      context.fill(new Path2D(drawing.letters));
    }
    context.resetTransform();
    dabs.forEach((points, i) => {
      const stamp = stamps[(i + n * 5) % stamps.length];
      for (let k = 0; k < points.length; k += 2) {
        let [x, y] = [points[k], points[k + 1]];
        if (squirm && n) {
          // A slow bend that's different in every drawing, so the line squirms.
          const [bx, by] = [Math.sin(y / 9 + n * 1.9) + Math.sin(x / 13 - n * 2.7), Math.sin(x / 9 + n * 2.3) + Math.sin(y / 13 - n * 1.3)];
          x += bx * squirm;
          y += by * squirm;
        }
        // Whole pixels keep the grain sharp.
        context.drawImage(stamp, Math.round((x - area.x) * scale - size / 2), Math.round((y - area.y) * scale - size / 2));
      }
    });
    return context.canvas;
  };

  const flips: HTMLCanvasElement[] = [];
  return (target, time) => {
    const n = time === undefined ? 0 : Math.floor(time / every) % FLIPS;
    flips[n] ??= flip(n);
    target.clearRect(0, 0, width, height);
    target.drawImage(flips[n], 0, 0);
    return true;
  };
}

/** The other four: the letters drawn flat, then pushed around by the shader. */
function texture(drawing: Drawing, width: number, height: number): Paint {
  const { look } = drawing;
  // Not a picture but a mask for the shader, so its red and green mustn't be converted to another color space.
  const context = surface(width, height, drawing, "srgb");
  const letters = new Path2D(drawing.letters);
  context.save();
  context.resetTransform();
  context.fillStyle = "#000";
  context.fillRect(0, 0, width, height);
  context.restore();
  context.globalCompositeOperation = "lighter";
  context.miterLimit = 4;
  context.strokeStyle = "#0f0";

  if (look.effect === "scanline") {
    const { split, lineWidth } = look.settings;
    context.lineWidth = lineWidth;
    for (const side of [-split / 2, split]) {
      context.translate(side, 0);
      context.stroke(letters);
    }
  } else {
    context.fillStyle = "#f00";
    context.fill(letters);
    context.fillStyle = "#0f0";
    if (drawing.brush) context.fill(new Path2D(drawing.brush));
    else if (look.effect === "glitch" && look.settings.edgeWidth) {
      context.lineWidth = look.settings.edgeWidth;
      context.stroke(letters);
    }
  }

  const at = settle(drawing);
  let owner: ReturnType<typeof renderer>;
  let image: WebGLTexture | undefined;
  const paint: Paint = (target, time) => {
    const current = renderer("text");
    if (!current) return false;
    if (owner !== current) image = current.upload(context.canvas);
    owner = current;
    return drawTexture(current, image!, drawing.area, at(time), target);
  };
  paint.free = () => image && owner?.gl.deleteTexture(image);
  return paint;
}

/** The texture at each moment. */
function settle({ look }: Drawing): (time?: number) => Texture {
  const fill = p3(look.settings.color);
  const still: [number, number] = [0, 0];
  const flip = (every: number, time = 0) => Math.floor(time / every) % FLIPS;

  switch (look.effect) {
    case "glitch": {
      const { spikeWidth, spikeLength, reach, detail, speed, waveSpeed, waveLength, quiet, backShift } = look.settings;
      const [edge, back] = [p3(look.settings.edge), p3(look.settings.back)];
      return (time) => ({
        size: [spikeWidth, spikeLength],
        radius: reach,
        octaves: detail,
        seed: 1,
        fill,
        edge,
        back,
        shift: backShift,
        // A sound wave: the spikes travel through the word, and louder stretches roll past a bit faster.
        drift: time === undefined ? still : [time * speed, time * -5],
        swell: time === undefined ? undefined : [time * waveSpeed, waveLength, quiet],
      });
    }
    case "melt": {
      const { dripWidth, dripLength, reach, detail, speed } = look.settings;
      const edge = p3(look.settings.edge);
      // The drips run slowly down.
      return (time = 0) => ({ size: [dripWidth, dripLength], radius: reach, octaves: detail, seed: 2, drift: [0, time * speed], fill, edge });
    }
    case "frayed": {
      const { grain, reach, detail, every } = look.settings;
      const edge = p3(look.settings.edge);
      return (time) => ({ size: [grain, grain], radius: reach, octaves: detail, seed: 3 + flip(every, time), drift: still, fill, edge });
    }
    case "scanline": {
      const { sliceWidth, sliceHeight, reach, detail, every } = look.settings;
      return (time) => ({ size: [sliceWidth, sliceHeight], radius: reach, octaves: detail, seed: 9 + flip(every, time), drift: still, fill, edge: fill });
    }
    default:
      throw new Error(`${look.effect} isn't drawn with a texture`);
  }
}
