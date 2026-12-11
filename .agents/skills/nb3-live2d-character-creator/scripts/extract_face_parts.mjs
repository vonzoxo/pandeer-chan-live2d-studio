#!/usr/bin/env node
/**
 * Cross-platform (Windows / macOS / Linux) zero-dependency Live2D facial layer
 * decomposer for Pandeer Live2D Studio's 12-expression engine.
 *
 * Given two pixel-locked RGBA PNGs of the same character head:
 *   1. --head-open   : head with open eyes (colored irises + lashes)
 *   2. --head-sclera : identical head where irises are replaced by clean white sclera
 *
 * Automatically extracts 10 modular Live2D facial PNGs into --out-dir:
 *   - head_sclera.png
 *   - iris_left.png, iris_right.png
 *   - eye_mask_left.png, eye_mask_right.png
 *   - eyelash_left.png, eyelash_right.png
 *   - eyelid_left.png, eyelid_right.png
 *   - mouth_closed.png (when --mouth x,y,w,h is specified)
 *
 * Also prints a ready-to-paste `rig` JSON snippet measured directly from the eyes & mouth!
 *
 * Example:
 *   node extract_face_parts.mjs \
 *     --head-open assets/characters/MyChar/raw/head_open_rgba.png \
 *     --head-sclera assets/characters/MyChar/raw/head_sclera_rgba.png \
 *     --eye-left 315,375,110,92 \
 *     --eye-right 455,375,110,92 \
 *     --mouth 405,462,68,44 \
 *     --out-dir public/characters/MyChar/layers
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// --------------------------- CLI Parsing ---------------------------

function parseArgs(argv) {
  const opts = {
    headOpen: "",
    headSclera: "",
    eyeLeft: null,
    eyeRight: null,
    mouth: null,
    outDir: ""
  };

  const parseRect = (raw, flag) => {
    const parts = raw.split(",").map((s) => Number(s.trim()));
    if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) {
      throw new Error(`${flag} must be "x,y,w,h", got: ${raw}`);
    }
    return parts.map((n) => Math.round(n));
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`);
      return argv[++i];
    };
    switch (a) {
      case "--head-open":
        opts.headOpen = next();
        break;
      case "--head-sclera":
        opts.headSclera = next();
        break;
      case "--eye-left":
        opts.eyeLeft = parseRect(next(), "--eye-left");
        break;
      case "--eye-right":
        opts.eyeRight = parseRect(next(), "--eye-right");
        break;
      case "--mouth":
        opts.mouth = parseRect(next(), "--mouth");
        break;
      case "--out-dir":
      case "-o":
        opts.outDir = next();
        break;
      case "--help":
        console.log(
          "Usage: node extract_face_parts.mjs --head-open <png> --head-sclera <png> " +
            "--eye-left x,y,w,h --eye-right x,y,w,h [--mouth x,y,w,h] --out-dir <dir>"
        );
        process.exit(0);
      default:
        throw new Error(`Unknown argument: ${a}`);
    }
  }

  if (!opts.headOpen || !opts.headSclera || !opts.eyeLeft || !opts.eyeRight || !opts.outDir) {
    throw new Error(
      "Required: --head-open, --head-sclera, --eye-left, --eye-right, --out-dir"
    );
  }
  return opts;
}

// --------------------------- Pure Node.js PNG Codec ---------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(buf) {
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error("Input must be a valid PNG (run vlahos_matting.mjs first for JPEG inputs)");
  }
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  let palette = null, trns = null;
  const idatChunks = [];
  let offset = 8;
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const s = offset + 8;
    const e = s + len;
    if (e + 4 > buf.length) break;
    if (type === "IHDR") {
      width = buf.readUInt32BE(s);
      height = buf.readUInt32BE(s + 4);
      bitDepth = buf[s + 8];
      colorType = buf[s + 9];
      interlace = buf[s + 12];
    } else if (type === "PLTE") palette = buf.subarray(s, e);
    else if (type === "tRNS") trns = buf.subarray(s, e);
    else if (type === "IDAT") idatChunks.push(buf.subarray(s, e));
    else if (type === "IEND") break;
    offset = e + 4;
  }
  if (interlace !== 0) throw new Error("Interlaced PNG not supported");
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`Unsupported PNG colorType: ${colorType}`);
  const bps = bitDepth === 16 ? 2 : 1;
  const bpp = channels * bps;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const raw = new Uint8Array(height * stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[pos++];
    const row = y * stride;
    for (let x = 0; x < stride; x++) {
      const v = inflated[pos++];
      const l = x >= bpp ? raw[row + x - bpp] : 0;
      const u = y > 0 ? raw[row - stride + x] : 0;
      const ul = y > 0 && x >= bpp ? raw[row - stride + x - bpp] : 0;
      let r = v;
      if (filter === 1) r = (v + l) & 0xff;
      else if (filter === 2) r = (v + u) & 0xff;
      else if (filter === 3) r = (v + ((l + u) >>> 1)) & 0xff;
      else if (filter === 4) r = (v + paethPredictor(l, u, ul)) & 0xff;
      raw[row + x] = r;
    }
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const rowOff = y * stride;
    for (let x = 0; x < width; x++) {
      const oi = (y * width + x) * 4;
      const si = rowOff + x * bpp;
      if (colorType === 6) {
        rgba[oi] = raw[si];
        rgba[oi + 1] = raw[si + bps];
        rgba[oi + 2] = raw[si + 2 * bps];
        rgba[oi + 3] = raw[si + 3 * bps];
      } else if (colorType === 2) {
        rgba[oi] = raw[si];
        rgba[oi + 1] = raw[si + bps];
        rgba[oi + 2] = raw[si + 2 * bps];
        rgba[oi + 3] = 255;
      } else if (colorType === 0) {
        rgba[oi] = rgba[oi + 1] = rgba[oi + 2] = raw[si];
        rgba[oi + 3] = 255;
      } else if (colorType === 4) {
        rgba[oi] = rgba[oi + 1] = rgba[oi + 2] = raw[si];
        rgba[oi + 3] = raw[si + bps];
      } else if (colorType === 3) {
        const idx = raw[si];
        rgba[oi] = palette ? palette[idx * 3] : 0;
        rgba[oi + 1] = palette ? palette[idx * 3 + 1] : 0;
        rgba[oi + 2] = palette ? palette[idx * 3 + 2] : 0;
        rgba[oi + 3] = trns && idx < trns.length ? trns[idx] : 255;
      }
    }
  }
  return { width, height, data: rgba };
}

function makeChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const outRow = y * (stride + 1);
    const inRow = y * stride;
    raw[outRow] = 1;
    for (let x = 0; x < stride; x++) {
      const cur = rgba[inRow + x];
      const left = x >= 4 ? rgba[inRow + x - 4] : 0;
      raw[outRow + 1 + x] = (cur - left) & 0xff;
    }
  }
  return Buffer.concat([
    PNG_SIG,
    makeChunk("IHDR", ihdr),
    makeChunk("IDAT", zlib.deflateSync(raw, { level: 6 })),
    makeChunk("IEND", Buffer.alloc(0))
  ]);
}

// --------------------------- Math & Extraction Helpers ---------------------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function rgbLum(r, g, b) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function rgbSat(r, g, b) {
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  return mx > 0 ? (mx - mn) / mx : 0;
}

function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2, dg = g1 - g2, db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function sampleSkinAround(rgba, W, H, rect, above = true) {
  const [rx, ry, rw, rh] = rect;
  const y0 = above ? clamp(ry - 16, 0, H - 1) : clamp(ry + rh + 4, 0, H - 1);
  const y1 = above ? clamp(ry - 4, 0, H - 1) : clamp(ry + rh + 16, 0, H - 1);
  const x0 = clamp(rx + Math.round(rw * 0.2), 0, W - 1);
  const x1 = clamp(rx + Math.round(rw * 0.8), 0, W - 1);

  const rs = [], gs = [], bs = [];
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const i = (y * W + x) * 4;
      if (rgba[i + 3] < 220) continue;
      const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
      // Skip dark lines/brows/lashes when sampling skin
      if (rgbLum(r, g, b) < 130) continue;
      rs.push(r);
      gs.push(g);
      bs.push(b);
    }
  }
  if (rs.length === 0) return [248, 224, 210];
  rs.sort((a, b) => a - b);
  gs.sort((a, b) => a - b);
  bs.sort((a, b) => a - b);
  const mid = Math.floor(rs.length / 2);
  return [rs[mid], gs[mid], bs[mid]];
}

function dilateBinary(mask, W, H, x0, y0, x1, y1, radius = 1) {
  const out = new Uint8Array(mask.length);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      let hit = 0;
      for (let dy = -radius; dy <= radius && !hit; dy++) {
        const ny = y + dy;
        if (ny < y0 || ny >= y1) continue;
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < x0 || nx >= x1) continue;
          if (mask[ny * W + nx]) {
            hit = 1;
            break;
          }
        }
      }
      out[y * W + x] = hit;
    }
  }
  return out;
}

function erodeBinary(mask, W, H, x0, y0, x1, y1, radius = 1) {
  const out = new Uint8Array(mask.length);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      let all = 1;
      for (let dy = -radius; dy <= radius && all; dy++) {
        const ny = y + dy;
        if (ny < y0 || ny >= y1) { all = 0; break; }
        for (let dx = -radius; dx <= radius; dx++) {
          const nx = x + dx;
          if (nx < x0 || nx >= x1 || !mask[ny * W + nx]) {
            all = 0;
            break;
          }
        }
      }
      out[y * W + x] = all;
    }
  }
  return out;
}

function extractOneEye(openImg, scleraImg, rect) {
  const W = openImg.width;
  const H = openImg.height;
  const open = openImg.data;
  const scl = scleraImg.data;

  const x0 = clamp(rect[0], 0, W - 1);
  const y0 = clamp(rect[1], 0, H - 1);
  const x1 = clamp(rect[0] + rect[2], x0 + 1, W);
  const y1 = clamp(rect[1] + rect[3], y0 + 1, H);

  const skinAbove = sampleSkinAround(scl, W, H, rect, true);
  const skinBelow = sampleSkinAround(scl, W, H, rect, false);
  const skinRGB = [
    Math.round((skinAbove[0] + skinBelow[0]) * 0.5),
    Math.round((skinAbove[1] + skinBelow[1]) * 0.5),
    Math.round((skinAbove[2] + skinBelow[2]) * 0.5)
  ];
  const skinLum = rgbLum(skinRGB[0], skinRGB[1], skinRGB[2]);

  // 1. Detect raw eye-opening sclera mask (white sclera in head_sclera OR iris diff region)
  const rawMask = new Uint8Array(W * H);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = y * W + x;
      const i = p * 4;
      if (scl[i + 3] < 200) continue;
      const sr = scl[i], sg = scl[i + 1], sb = scl[i + 2];
      const or = open[i], og = open[i + 1], ob = open[i + 2];

      const sLum = rgbLum(sr, sg, sb);
      const sSat = rgbSat(sr, sg, sb);
      const diff = colorDist(or, og, ob, sr, sg, sb);

      // Sclera is brighter & cooler/whiter than warm skin, or was occupied by the iris
      const isWhiteSclera =
        sLum > 165 &&
        sSat < 0.22 &&
        (sb >= sr - 22 || sLum > skinLum + 4);
      const isIrisArea = diff > 26 && sLum > 140 && sSat < 0.28;

      if (isWhiteSclera || isIrisArea) {
        rawMask[p] = 1;
      }
    }
  }

  // Close tiny specular/anti-alias pinholes cleanly
  const closedMask = erodeBinary(
    dilateBinary(rawMask, W, H, x0, y0, x1, y1, 2),
    W,
    H,
    x0,
    y0,
    x1,
    y1,
    2
  );
  const irisClipMask = dilateBinary(closedMask, W, H, x0, y0, x1, y1, 2);
  const lashBandMask = dilateBinary(closedMask, W, H, x0, y0, x1, y1, 9);

  // Measure mask centroid & bounding radii
  let sumX = 0, sumY = 0, cnt = 0;
  let minX = W, minY = H, maxX = 0, maxY = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      if (closedMask[y * W + x]) {
        sumX += x;
        sumY += y;
        cnt++;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  const cx = cnt > 0 ? Math.round(sumX / cnt) : Math.round((x0 + x1) * 0.5);
  const cy = cnt > 0 ? Math.round(sumY / cnt) : Math.round((y0 + y1) * 0.5);
  const rx = cnt > 0 ? Math.max(20, Math.round((maxX - minX) * 0.5) + 4) : Math.round(rect[2] * 0.42);
  const ry = cnt > 0 ? Math.max(16, Math.round((maxY - minY) * 0.5) + 3) : Math.round(rect[3] * 0.36);

  // 2. Build eye_mask PNG (soft 1px anti-aliased opaque white mask)
  const maskBuf = new Uint8Array(W * H * 4);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      let sum = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = clamp(x + dx, x0, x1 - 1);
          const ny = clamp(y + dy, y0, y1 - 1);
          sum += closedMask[ny * W + nx];
        }
      }
      if (sum === 0) continue;
      const a = Math.round((sum / 9) * 255);
      const i = (y * W + x) * 4;
      maskBuf[i] = 255;
      maskBuf[i + 1] = 255;
      maskBuf[i + 2] = 255;
      maskBuf[i + 3] = a;
    }
  }

  // 3. Build iris PNG (pixel diff inside dilated eye mask)
  const irisBuf = new Uint8Array(W * H * 4);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = y * W + x;
      if (!irisClipMask[p]) continue;
      const i = p * 4;
      if (open[i + 3] < 32) continue;
      const diff = colorDist(open[i], open[i + 1], open[i + 2], scl[i], scl[i + 1], scl[i + 2]);
      const a = clamp((diff - 14) / 34, 0, 1);
      if (a <= 0.02) continue;
      irisBuf[i] = open[i];
      irisBuf[i + 1] = open[i + 1];
      irisBuf[i + 2] = open[i + 2];
      irisBuf[i + 3] = Math.round(a * 255);
    }
  }

  // 4. Build eyelash PNG (dark lash contour around eye opening)
  const lashBuf = new Uint8Array(W * H * 4);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = y * W + x;
      if (!lashBandMask[p] || closedMask[p]) continue;
      const i = p * 4;
      if (scl[i + 3] < 180) continue;
      const lum = rgbLum(scl[i], scl[i + 1], scl[i + 2]);
      const darkness = skinLum - lum;
      if (darkness < 36) continue;
      const a = clamp((darkness - 36) / 68, 0, 1);
      lashBuf[i] = scl[i];
      lashBuf[i + 1] = scl[i + 1];
      lashBuf[i + 2] = scl[i + 2];
      lashBuf[i + 3] = Math.round(a * 255);
    }
  }

  // 5. Build smooth skin-matched eyelid cover PNG (feathered ellipse matching character's own eyelid skin)
  const lidBuf = new Uint8Array(W * H * 4);
  const lidRx = rx + 11;
  const lidRy = ry + 11;
  const lidY0 = clamp(cy - lidRy - 4, 0, H - 1);
  const lidY1 = clamp(cy + lidRy + 4, 0, H);
  const lidX0 = clamp(cx - lidRx - 4, 0, W - 1);
  const lidX1 = clamp(cx + lidRx + 4, 0, W);
  for (let y = lidY0; y < lidY1; y++) {
    for (let x = lidX0; x < lidX1; x++) {
      const dx = (x - cx) / lidRx;
      const dy = (y - (cy - 2)) / lidRy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > 1.0) continue;
      const a = dist < 0.78 ? 1.0 : clamp((1.0 - dist) / 0.22, 0, 1);
      const shade = 1.0 - clamp((y - (cy - lidRy)) / (lidRy * 2), 0, 1) * 0.04;
      const i = (y * W + x) * 4;
      lidBuf[i] = Math.round(clamp(skinAbove[0] * shade, 0, 255));
      lidBuf[i + 1] = Math.round(clamp(skinAbove[1] * shade, 0, 255));
      lidBuf[i + 2] = Math.round(clamp(skinAbove[2] * shade, 0, 255));
      lidBuf[i + 3] = Math.round(a * 255);
    }
  }

  return {
    maskBuf,
    irisBuf,
    lashBuf,
    lidBuf,
    metrics: {
      cx,
      cy,
      clipX: cx - 59,
      clipY: cy - 46,
      rx,
      ry,
      maskPixels: cnt
    }
  };
}

function extractMouth(scleraImg, rect) {
  const W = scleraImg.width;
  const H = scleraImg.height;
  const scl = scleraImg.data;
  const x0 = clamp(rect[0], 0, W - 1);
  const y0 = clamp(rect[1], 0, H - 1);
  const x1 = clamp(rect[0] + rect[2], x0 + 1, W);
  const y1 = clamp(rect[1] + rect[3], y0 + 1, H);

  const skin = sampleSkinAround(scl, W, H, rect, false);
  const out = new Uint8Array(W * H * 4);
  let sumX = 0, sumY = 0, cnt = 0;

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * W + x) * 4;
      if (scl[i + 3] < 180) continue;
      const d = colorDist(scl[i], scl[i + 1], scl[i + 2], skin[0], skin[1], skin[2]);
      if (d < 24) continue;
      const a = clamp((d - 24) / 40, 0, 1);
      out[i] = scl[i];
      out[i + 1] = scl[i + 1];
      out[i + 2] = scl[i + 2];
      out[i + 3] = Math.round(a * 255);
      sumX += x;
      sumY += y;
      cnt++;
    }
  }

  const cx = cnt > 0 ? Math.round(sumX / cnt) : Math.round((x0 + x1) * 0.5);
  const cy = cnt > 0 ? Math.round(sumY / cnt) : Math.round((y0 + y1) * 0.5);
  return { mouthBuf: out, center: { x: cx, y: cy } };
}

// --------------------------- Main ---------------------------

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const openImg = decodePng(fs.readFileSync(path.resolve(opts.headOpen)));
  const scleraImg = decodePng(fs.readFileSync(path.resolve(opts.headSclera)));

  if (openImg.width !== scleraImg.width || openImg.height !== scleraImg.height) {
    throw new Error(
      `Dimension mismatch: head-open is ${openImg.width}x${openImg.height}, ` +
        `head-sclera is ${scleraImg.width}x${scleraImg.height}`
    );
  }

  const W = openImg.width;
  const H = openImg.height;
  const outDir = path.resolve(opts.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const writeLayer = (name, buf) => {
    fs.writeFileSync(path.join(outDir, `${name}.png`), encodePng(W, H, buf));
  };

  // 1. Copy clean head_sclera.png
  writeLayer("head_sclera", scleraImg.data);

  // 2. Extract Left & Right Eyes (8 PNGs)
  const left = extractOneEye(openImg, scleraImg, opts.eyeLeft);
  const right = extractOneEye(openImg, scleraImg, opts.eyeRight);

  writeLayer("eye_mask_left", left.maskBuf);
  writeLayer("eye_mask_right", right.maskBuf);
  writeLayer("iris_left", left.irisBuf);
  writeLayer("iris_right", right.irisBuf);
  writeLayer("eyelash_left", left.lashBuf);
  writeLayer("eyelash_right", right.lashBuf);
  writeLayer("eyelid_left", left.lidBuf);
  writeLayer("eyelid_right", right.lidBuf);

  // 3. Optional closed mouth cutout
  let mouthCenter = {
    x: Math.round((left.metrics.cx + right.metrics.cx) * 0.5),
    y: Math.round((left.metrics.cy + right.metrics.cy) * 0.5 + left.metrics.ry * 1.8)
  };
  if (opts.mouth) {
    const m = extractMouth(scleraImg, opts.mouth);
    writeLayer("mouth_closed", m.mouthBuf);
    mouthCenter = m.center;
  }

  const suggestedRig = {
    eyeLeft: {
      cx: left.metrics.cx,
      cy: left.metrics.cy,
      clipX: left.metrics.clipX,
      clipY: left.metrics.clipY,
      rx: left.metrics.rx,
      ry: left.metrics.ry
    },
    eyeRight: {
      cx: right.metrics.cx,
      cy: right.metrics.cy,
      clipX: right.metrics.clipX,
      clipY: right.metrics.clipY,
      rx: right.metrics.rx,
      ry: right.metrics.ry
    },
    browLeft: {
      x: left.metrics.cx - 3,
      y: left.metrics.cy - Math.round(left.metrics.ry * 2.25)
    },
    browRight: {
      x: right.metrics.cx + 2,
      y: right.metrics.cy - Math.round(right.metrics.ry * 2.25)
    },
    mouth: mouthCenter,
    blushLeft: {
      x: left.metrics.cx - 12,
      y: left.metrics.cy + Math.round(left.metrics.ry * 1.35)
    },
    blushRight: {
      x: right.metrics.cx + 10,
      y: right.metrics.cy + Math.round(right.metrics.ry * 1.35)
    },
    dynamicEyes: true,
    parametricMouth: true,
    proceduralBrows: true
  };

  console.log(
    `OK extracted ${opts.mouth ? 10 : 9} facial layers into ${outDir} (canvas=${W}x${H})`
  );
  console.log(
    `Eye masks: left=${left.metrics.maskPixels}px, right=${right.metrics.maskPixels}px`
  );
  console.log("Suggested rig JSON snippet:");
  console.log(JSON.stringify(suggestedRig, null, 2));
}

try {
  main();
} catch (err) {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
