/**
 * Native WebGL2/WebGL1 2D Triangle Mesh Deformer for Pandeer Live2D Hair & Tail Physics.
 * Zero external dependencies — renders dense GPU triangle meshes (up to 800+ tris per layer)
 * with multi-octave traveling breeze gusts, per-strand phase stagger, natural airy lift (dy),
 * head inertia whip, and localized interactive mouse hair-brushing ripples!
 */

export type WindDirection = "auto" | "left" | "right";

export interface HairMeshConfig {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  cols: number;
  rows: number;
  rootPin: number; // v fraction [0..1] pinned firmly to scalp/root
  windAmp: number; // horizontal breeze amplitude (px at windStrength=1)
  liftAmp: number; // upward airy lift ratio when blown sideways
  strandFreq: number; // horizontal spatial wave frequency across strands
  vertFreq: number; // vertical wave lag from root to tip
  speed: number; // base flutter speed
  phaseOffset: number; // unique phase stagger per hair layer
  outerBoost?: number; // extra flutter freedom for outer curls (e.g. back_hair)
  isTail?: boolean; // tail anchors at top-left root (u=0, v=0) instead of top edge (v=0)
  sphereHead?: boolean; // apply true 2.5D spherical head yaw/pitch projection!
  sphereZBias?: number; // foreground Z offset on head sphere (e.g. +0.08 for front bangs)
}

export interface BrushImpulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  strength: number; // 0..1 decaying smoothly
}

export interface HeadSphereParams {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}

export interface HairDeformParams {
  time: number;
  windStrength: number; // 0..1.6 (default ~0.7)
  windDir: WindDirection;
  inertiaX: number; // head/body spring inertia push
  inertiaY: number;
  tailAngle?: number; // extra bend for tail wagging
  headYaw?: number; // -30..+30 deg horizontal 2.5D head turn
  headPitch?: number; // -24..+24 deg vertical 2.5D head nod
  headSphere?: HeadSphereParams;
  brush: BrushImpulse;
}

interface MeshBuffers {
  config: HairMeshConfig;
  texture: WebGLTexture;
  posBuf: WebGLBuffer;
  uvBuf: WebGLBuffer;
  idxBuf: WebGLBuffer;
  positions: Float32Array;
  baseX: Float32Array;
  baseY: Float32Array;
  uCoord: Float32Array;
  vCoord: Float32Array;
  indexCount: number;
}

const VERT_SRC = `
attribute vec2 a_pos;
attribute vec2 a_uv;
uniform vec2 u_res;
varying vec2 v_uv;
void main() {
  vec2 ndc = (a_pos / u_res) * 2.0 - 1.0;
  gl_Position = vec4(ndc.x, -ndc.y, 0.0, 1.0);
  v_uv = a_uv;
}
`;

const FRAG_SRC = `
precision mediump float;
uniform sampler2D u_tex;
varying vec2 v_uv;
void main() {
  gl_FragColor = texture2D(u_tex, v_uv);
}
`;

export class WebGLHairMesh {
  public readonly canvas: HTMLCanvasElement;
  public readonly supported: boolean;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private locPos = -1;
  private locUv = -1;
  private locRes: WebGLUniformLocation | null = null;
  private locTex: WebGLUniformLocation | null = null;
  private meshes = new Map<string, MeshBuffers>();
  private readonly W: number;
  private readonly H: number;

  constructor(width = 864, height = 1152) {
    this.W = width;
    this.H = height;
    this.canvas = document.createElement("canvas");
    this.canvas.width = width;
    this.canvas.height = height;

    const ctxOpts: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false
    };
    const gl =
      (this.canvas.getContext("webgl2", ctxOpts) as WebGLRenderingContext | null) ||
      this.canvas.getContext("webgl", ctxOpts);

    if (!gl) {
      this.supported = false;
      return;
    }

    this.gl = gl;
    this.program = this.createProgram(gl, VERT_SRC, FRAG_SRC);
    if (!this.program) {
      this.supported = false;
      return;
    }

    this.locPos = gl.getAttribLocation(this.program, "a_pos");
    this.locUv = gl.getAttribLocation(this.program, "a_uv");
    this.locRes = gl.getUniformLocation(this.program, "u_res");
    this.locTex = gl.getUniformLocation(this.program, "u_tex");

    gl.viewport(0, 0, width, height);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    this.supported = true;
  }

  private compileShader(
    gl: WebGLRenderingContext,
    type: number,
    src: string
  ): WebGLShader | null {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.error("WebGLHairMesh shader error:", gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  private createProgram(
    gl: WebGLRenderingContext,
    vSrc: string,
    fSrc: string
  ): WebGLProgram | null {
    const vs = this.compileShader(gl, gl.VERTEX_SHADER, vSrc);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, fSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("WebGLHairMesh link error:", gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  public registerLayer(config: HairMeshConfig, image: TexImageSource): void {
    const gl = this.gl;
    if (!gl || !this.supported) return;

    // Dispose old texture/buffers if re-registering
    const existing = this.meshes.get(config.id);
    if (existing) {
      gl.deleteTexture(existing.texture);
      gl.deleteBuffer(existing.posBuf);
      gl.deleteBuffer(existing.uvBuf);
      gl.deleteBuffer(existing.idxBuf);
    }

    const texture = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

    const { x, y, w, h, cols, rows } = config;
    const vCount = (cols + 1) * (rows + 1);
    const positions = new Float32Array(vCount * 2);
    const uvs = new Float32Array(vCount * 2);
    const baseX = new Float32Array(vCount);
    const baseY = new Float32Array(vCount);
    const uCoord = new Float32Array(vCount);
    const vCoord = new Float32Array(vCount);

    let vi = 0;
    for (let r = 0; r <= rows; r++) {
      const v = r / rows;
      const py = y + v * h;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const px = x + u * w;
        baseX[vi] = px;
        baseY[vi] = py;
        uCoord[vi] = u;
        vCoord[vi] = v;
        positions[vi * 2] = px;
        positions[vi * 2 + 1] = py;
        uvs[vi * 2] = px / this.W;
        uvs[vi * 2 + 1] = py / this.H;
        vi++;
      }
    }

    const indices = new Uint16Array(cols * rows * 6);
    let ii = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + 1;
        const d = a + (cols + 1);
        const e = d + 1;
        indices[ii++] = a;
        indices[ii++] = b;
        indices[ii++] = d;
        indices[ii++] = b;
        indices[ii++] = e;
        indices[ii++] = d;
      }
    }

    const posBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);

    const uvBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

    const idxBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    this.meshes.set(config.id, {
      config,
      texture,
      posBuf,
      uvBuf,
      idxBuf,
      positions,
      baseX,
      baseY,
      uCoord,
      vCoord,
      indexCount: indices.length
    });
  }

  /** Fast per-frame GPU texture update for dynamic 2D canvas layers (e.g. live 2.5D spherical head face!) */
  public updateTexture(id: string, source: TexImageSource): void {
    const gl = this.gl;
    const mesh = this.meshes.get(id);
    if (!gl || !mesh) return;
    gl.bindTexture(gl.TEXTURE_2D, mesh.texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  }

  /**
   * True 2.5D spherical perspective head projection (Live2D Cubism style):
   * Maps any (x, y) on the chibi head sphere into 3D, rotates by (yaw, pitch), and projects with
   * neutral-normalized perspective so (0, 0) has 0% distortion while turning produces authentic
   * facial-feature spherical shift + far-side foreshortening + near-side cheek reveal!
   */
  public static projectHeadSphere(
    px: number,
    py: number,
    yawDeg: number,
    pitchDeg: number,
    zBias = 0,
    sphere?: HeadSphereParams
  ): { x: number; y: number; persp: number } {
    if (Math.abs(yawDeg) < 0.01 && Math.abs(pitchDeg) < 0.01) {
      return { x: px, y: py, persp: 1 };
    }

    const cx = sphere?.cx ?? 436.0;
    const cy = sphere?.cy ?? 376.0;
    const rx = sphere?.rx ?? 182.0;
    const ry = sphere?.ry ?? 180.0;

    const u = (px - cx) / rx;
    const v = (py - cy) / ry;
    const r2 = Math.min(1.16, u * u + v * v);
    const zDome = Math.sqrt(Math.max(0, 1.0 - 0.84 * r2));

    const X = u;
    const Y = v;
    const Z = zDome * 0.58 + zBias;

    const yawRad = (yawDeg * 0.64 * Math.PI) / 180;
    const pitchRad = (pitchDeg * 0.58 * Math.PI) / 180;
    const cosY = Math.cos(yawRad);
    const sinY = Math.sin(yawRad);
    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);

    // 3D Yaw (around Y axis: +yaw turns face toward screen-RIGHT)
    const X1 = X * cosY + Z * sinY;
    const Z1 = -X * sinY + Z * cosY;

    // 3D Pitch (around X axis: +pitch nods face DOWN)
    const Y2 = Y * cosP + Z1 * sinP;
    const Z2 = -Y * sinP + Z1 * cosP;

    // Neutral-normalized perspective scale (equals exactly 1.0 when yaw=0, pitch=0!)
    const D = 4.2;
    const persp = (D - Z) / (D - Z2);

    return {
      x: cx + X1 * persp * rx,
      y: cy + Y2 * persp * ry,
      persp
    };
  }

  /**
   * Deform a registered hair/tail layer on the GPU and render it cleanly onto `this.canvas`
   * ready for instant `ctx.drawImage(hairMesh.canvas, 0, 0)` compositing.
   */
  public renderLayer(id: string, params: HairDeformParams): boolean {
    const gl = this.gl;
    const mesh = this.meshes.get(id);
    if (!gl || !this.program || !mesh) return false;

    const { config, positions, baseX, baseY, uCoord, vCoord } = mesh;
    const {
      time,
      windStrength,
      windDir,
      inertiaX,
      inertiaY,
      tailAngle,
      headYaw = 0,
      headPitch = 0,
      headSphere,
      brush
    } = params;

    const useSphere =
      Boolean(config.sphereHead) &&
      (Math.abs(headYaw) > 0.01 || Math.abs(headPitch) > 0.01);
    const zBias = config.sphereZBias ?? 0;
    const hasWind = config.windAmp > 0.001 || Boolean(config.isTail);

    // Traveling natural gust envelope (swells smoothly and stays lively even between gusts)
    const gustEnvelope =
      0.72 +
      0.28 * Math.sin(time * 0.78 + config.phaseOffset * 0.4) +
      0.14 * Math.sin(time * 1.55 + 1.3);

    // Directional steady bias when user picks left/right wind, or graceful drifting breeze on 'auto'
    const dirBias =
      windDir === "right"
        ? 1.05
        : windDir === "left"
          ? -1.05
          : Math.sin(time * 0.46 + 0.5) * 0.68;

    const waveDirSign = windDir === "left" ? -1 : 1;
    // Progressive wind response: gentle at default (~70%), clearly expressive & flowing at 150% without over-warping
    const windGain =
      windStrength * (1.28 + 0.26 * Math.min(1.5, Math.max(0, windStrength)));
    const effWind = windGain * gustEnvelope;
    const t = time * config.speed + config.phaseOffset;

    const hasBrush = hasWind && brush.strength > 0.01;
    const brushRadSq = 125 * 125;

    const count = baseX.length;
    for (let i = 0; i < count; i++) {
      const bx = baseX[i];
      const by = baseY[i];
      const u = uCoord[i];
      const v = vCoord[i];

      // 0. True 2.5D Spherical Head Projection (keeps face + bangs + side-hair 100% locked in 3D!)
      let sx = bx;
      let sy = by;
      let persp = 1;
      if (useSphere) {
        const proj = WebGLHairMesh.projectHeadSphere(
          bx,
          by,
          headYaw,
          headPitch,
          zBias,
          headSphere
        );
        sx = proj.x;
        sy = proj.y;
        persp = proj.persp;
      }

      if (!hasWind) {
        positions[i * 2] = sx;
        positions[i * 2 + 1] = sy;
        continue;
      }

      // 1. Root pinning weight w in [0..1]
      let rawW: number;
      if (config.isTail) {
        // Tail root is upper-left (u=0, v=0); tip bends freely toward lower-right
        const distFromRoot = Math.hypot(u * 0.92, v * 0.88) / 1.25;
        rawW = Math.max(0, Math.min(1, (distFromRoot - config.rootPin) / (1 - config.rootPin)));
      } else {
        rawW = Math.max(0, Math.min(1, (v - config.rootPin) / (1 - config.rootPin)));
      }
      // Smooth nonlinear flex curve (roots rock-solid, mid-length flows gracefully, tips dance!)
      let w = Math.pow(rawW, 1.38);

      // Optional extra freedom for outer curls on wide back_hair (outer left/right curls float more than dense neck center)
      if (config.outerBoost) {
        const edgeDist = Math.abs(u - 0.5) * 2.0; // 0 at center, 1 at outer edges
        w *= 0.74 + edgeDist * config.outerBoost;
      }

      if (w < 0.0005) {
        positions[i * 2] = sx;
        positions[i * 2 + 1] = sy;
        continue;
      }

      // 2. Multi-octave spatially varying breeze & strand-staggered flutter!
      // Different horizontal columns `u` get staggered wave phases so strands never move like a solid slab!
      const strandPhase = u * config.strandFreq * waveDirSign;
      const vertPhase = v * config.vertFreq;
      const gustLiveliness = 0.85 + 0.28 * Math.min(1.5, Math.max(0, windStrength));

      const wavePrimary = Math.sin(t * 1.5 - strandPhase - vertPhase);
      const waveSecondary =
        0.52 * Math.sin(t * 2.75 - strandPhase * 1.85 - vertPhase * 1.55 + 1.1);
      const waveTipFlutter =
        0.30 *
        Math.sin(t * 4.4 + u * 9.5 - v * 5.2) *
        rawW; // delicate fast flutter mostly at hair tips!

      const windWave =
        dirBias + (wavePrimary + waveSecondary + waveTipFlutter) * 0.76 * gustLiveliness;

      let dx = w * (windWave * config.windAmp * effWind + inertiaX) * persp;
      // Natural airy lift: when breeze blows hair sideways, strands lift gently upward & curl slightly!
      let dy =
        w *
        (-Math.abs(windWave) * config.windAmp * config.liftAmp * effWind +
          Math.cos(t * 1.9 - strandPhase * 1.3 - vertPhase) *
            config.windAmp *
            0.14 *
            effWind +
          inertiaY * 0.45) *
        persp;

      // Extra smooth wagging bend for tail
      if (config.isTail && tailAngle) {
        dx += w * tailAngle * 34;
        dy -= w * Math.abs(tailAngle) * 10;
      }

      // 3. Interactive localized mouse hair-brushing ripple!
      if (hasBrush) {
        const rx = sx - brush.x;
        const ry = sy - brush.y;
        const d2 = rx * rx + ry * ry;
        if (d2 < brushRadSq) {
          const falloff = Math.exp(-d2 / (62 * 62)) * brush.strength * w;
          dx += brush.vx * falloff * 1.15;
          dy += brush.vy * falloff * 0.65;
        }
      }

      positions[i * 2] = sx + dx;
      positions[i * 2 + 1] = sy + dy;
    }

    // Upload deformed vertex positions & draw GPU triangle mesh
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.program);
    gl.uniform2f(this.locRes, this.W, this.H);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, mesh.texture);
    gl.uniform1i(this.locTex, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.posBuf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, positions);
    gl.enableVertexAttribArray(this.locPos);
    gl.vertexAttribPointer(this.locPos, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.uvBuf);
    gl.enableVertexAttribArray(this.locUv);
    gl.vertexAttribPointer(this.locUv, 2, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idxBuf);
    gl.drawElements(gl.TRIANGLES, mesh.indexCount, gl.UNSIGNED_SHORT, 0);

    return true;
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    for (const mesh of this.meshes.values()) {
      gl.deleteTexture(mesh.texture);
      gl.deleteBuffer(mesh.posBuf);
      gl.deleteBuffer(mesh.uvBuf);
      gl.deleteBuffer(mesh.idxBuf);
    }
    this.meshes.clear();
    if (this.program) {
      gl.deleteProgram(this.program);
      this.program = null;
    }
  }
}
