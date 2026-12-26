type Values = Record<string, number | number[]>;
type Program = { program: WebGLProgram; uniforms: Map<string, { at: WebGLUniformLocation; type: number }> };

/**
 * A WebGL context shared by everything of one kind, because browsers only allow a few.
 * Each thing is drawn here and then copied to its own canvas. The copy costs as much as the biggest thing
 * so far, which is why big things shouldn't share one with small things.
 */
class Renderer {
  lost = false;
  private programs = new Map<string, Program | null>();

  private constructor(
    readonly canvas: HTMLCanvasElement,
    readonly gl: WebGL2RenderingContext,
  ) {}

  static create() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2", { antialias: false, depth: false });
    if (!gl) return null;
    if ("drawingBufferColorSpace" in gl) gl.drawingBufferColorSpace = "display-p3";
    const renderer = new Renderer(canvas, gl);
    canvas.addEventListener("webglcontextlost", () => (renderer.lost = true));
    return renderer;
  }

  /** Puts a canvas on the GPU, or a square of plain numbers. */
  upload(image: HTMLCanvasElement | Float32Array, tile = false) {
    const { gl } = this;
    if (tile && !(image instanceof Float32Array)) return this.tile(image);
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (image instanceof Float32Array) {
      const size = Math.sqrt(image.length);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, size, size, 0, gl.RED, gl.FLOAT, image);
    } else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    return texture;
  }

  /**
   * A picture in color that can repeat and be read blurred, which is what the smaller copies are for.
   * Its see-through parts are kept, with the color already multiplied by them so that edges don't go dark.
   */
  private tile(image: HTMLCanvasElement) {
    const { gl } = this;
    const wide = "unpackColorSpace" in gl;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    if (wide) gl.unpackColorSpace = "display-p3";
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (wide) gl.unpackColorSpace = "srgb";
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return texture;
  }

  /** Runs a fragment shader over the whole target. False if the shader doesn't work here. */
  draw(target: CanvasRenderingContext2D, fragment: string, textures: Record<string, WebGLTexture>, values: Values) {
    const { gl, canvas } = this;
    const program = this.use(fragment);
    if (!program) return false;

    const { width, height } = target.canvas;
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
    gl.viewport(0, 0, width, height);
    Object.entries(textures).forEach(([name, texture], i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      this.set(program, name, i);
    });
    for (const name in values) this.set(program, name, values[name]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    target.clearRect(0, 0, width, height);
    target.drawImage(canvas, 0, canvas.height - height, width, height, 0, 0, width, height);
    return true;
  }

  private use(fragment: string) {
    const { gl } = this;
    let program = this.programs.get(fragment);
    if (program === undefined) {
      const linked = link(gl, fragment);
      program = linked && { program: linked, uniforms: new Map() };
      const count = linked ? (gl.getProgramParameter(linked, gl.ACTIVE_UNIFORMS) as number) : 0;
      for (let i = 0; i < count; i++) {
        const { name, type } = gl.getActiveUniform(linked!, i)!;
        program!.uniforms.set(name, { at: gl.getUniformLocation(linked!, name)!, type });
      }
      this.programs.set(fragment, program);
    }
    if (program) gl.useProgram(program.program);
    return program;
  }

  private set({ uniforms }: Program, name: string, value: number | number[]) {
    const { gl } = this;
    const uniform = uniforms.get(name);
    if (!uniform) return;
    const { at, type } = uniform;
    if (Array.isArray(value)) {
      if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value);
      else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value);
      else gl.uniform4fv(at, value);
    } else if (type === gl.FLOAT) gl.uniform1f(at, value);
    else if (type === gl.UNSIGNED_INT) gl.uniform1ui(at, value);
    else gl.uniform1i(at, value);
  }
}

export type { Renderer };

const shared = new Map<string, Renderer | null>();

/** The renderer, or null where there's no WebGL. It's made again if the browser throws it away. */
export function renderer(kind: "text" | "glass" | "liquid") {
  let found = shared.get(kind);
  if (found === undefined || found?.lost) shared.set(kind, (found = Renderer.create()));
  return found;
}

function link(gl: WebGL2RenderingContext, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error("Shader:", gl.getProgramInfoLog(program));
  return null;
}

/** Covers the target with one big triangle. `uv` runs from 0,0 at its top left to 1,1. */
const VERTEX = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2(gl_VertexID == 1 ? 2. : 0., gl_VertexID == 2 ? 2. : 0.);
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
  uv.y = 1. - uv.y;
}`;
