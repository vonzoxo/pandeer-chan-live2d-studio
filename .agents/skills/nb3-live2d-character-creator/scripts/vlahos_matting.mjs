#!/usr/bin/env node
/**
 * Cross-platform (Windows / macOS / Linux) zero-dependency Vlahos physical chroma-key
 * matting, bicubic resizing, avatar cropping, and bounding-box measurement utility
 * for Pandeer Live2D Studio character packs.
 *
 * Uses only Node.js built-ins (node:fs, node:path, node:os, node:zlib, node:child_process).
 * - PNG inputs & RGBA PNG outputs are decoded/encoded natively in pure Node.js.
 * - JPEG/WebP inputs are transparently converted via native OS tools (macOS sips,
 *   Windows System.Drawing, Linux python3-PIL / ffmpeg / ImageMagick).
 *
 * Examples:
 *   # Extract chroma-key layer to full-canvas 864x1152 transparent RGBA PNG
 *   node vlahos_matting.mjs --input raw/back_hair.jpg --output layers/back_hair.png --key green --width 864 --height 1152
 *
 *   # Extract one piece from a paired sheet (crop rect in target canvas coordinates)
 *   node vlahos_matting.mjs --input raw/ears_arms.jpg --output layers/arm_left.png --key green --width 864 --height 1152 --crop 210,540,180,300
 *
 *   # Create a 256x256 square avatar thumbnail from original illustration (no chroma-key)
 *   node vlahos_matting.mjs --input original.jpg --output avatar.png --no-matte --src-crop 180,120,440,440 --width 256 --height 256
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { spawnSync } from "node:child_process";

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// --------------------------- CLI Argument Parsing ---------------------------

function parseArgs(argv) {
  const opts = {
    input: "",
    output: "",
    key: "green",
    width: 864,
    height: 1152,
    alphaGamma: 0.85,
    crop: null, // target canvas mask rect [x, y, w, h]
    srcCrop: null, // source pixel crop rect [x, y, w, h] before resize
    shiftX: 0,
    shiftY: 0,
    noMatte: false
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
      case "--input":
      case "-i":
        opts.input = next();
        break;
      case "--output":
      case "-o":
        opts.output = next();
        break;
      case "--key":
      case "-k":
        opts.key = next().toLowerCase();
        break;
      case "--width":
      case "-w":
        opts.width = Number(next());
        break;
      case "--height":
      case "-h":
        opts.height = Number(next());
        break;
      case "--alpha-gamma":
        opts.alphaGamma = Number(next());
        break;
      case "--crop":
        opts.crop = parseRect(next(), "--crop");
        break;
      case "--src-crop":
        opts.srcCrop = parseRect(next(), "--src-crop");
        break;
      case "--shift-x":
        opts.shiftX = Math.round(Number(next()));
        break;
      case "--shift-y":
        opts.shiftY = Math.round(Number(next()));
        break;
      case "--no-matte":
        opts.noMatte = true;
        break;
      case "--help":
        console.log(
          "Usage: node vlahos_matting.mjs --input <file> --output <file.png> " +
            "[--key green|magenta|blue] [--width 864] [--height 1152] " +
            "[--alpha-gamma 0.85] [--crop x,y,w,h] [--src-crop x,y,w,h] " +
            "[--shift-x 0] [--shift-y 0] [--no-matte]"
        );
        process.exit(0);
      default:
        throw new Error(`Unknown argument: ${a}`);
    }
  }

  if (!opts.input || !opts.output) {
    throw new Error("Both --input and --output are required.");
  }
  if (!["green", "magenta", "blue"].includes(opts.key)) {
    throw new Error(`--key must be green, magenta, or blue (got: ${opts.key})`);
  }
  return opts;
}

// --------------------------- Cross-Platform Image Loader ---------------------------

function isPngFile(filePath) {
  const fd = fs.openSync(filePath, "r");
  try {
    const header = Buffer.alloc(8);
    const bytes = fs.readSync(fd, header, 0, 8, 0);
    return bytes === 8 && header.equals(PNG_SIG);
  } finally {
    fs.closeSync(fd);
  }
}

function tryCommand(cmd, args) {
  const res = spawnSync(cmd, args, { stdio: "pipe", encoding: "utf-8" });
  return res.status === 0 && !res.error;
}

function convertToTempPng(inputPath) {
  const tmpPath = path.join(
    os.tmpdir(),
    `live2d_matte_${process.pid}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.png`
  );
  const absIn = path.resolve(inputPath);
  const platform = process.platform;

  // 1. macOS built-in sips (zero dependencies)
  if (platform === "darwin") {
    if (tryCommand("sips", ["-s", "format", "png", absIn, "--out", tmpPath])) {
      return tmpPath;
    }
  }

  // 2. Windows built-in PowerShell + System.Drawing (zero dependencies)
  if (platform === "win32") {
    const psScript =
      "Add-Type -AssemblyName System.Drawing; " +
      "$img = [System.Drawing.Image]::FromFile($env:MATTE_IN); " +
      "$img.Save($env:MATTE_OUT, [System.Drawing.Imaging.ImageFormat]::Png); " +
      "$img.Dispose()";
    const res = spawnSync(
      "powershell",
      ["-NoProfile", "-NonInteractive", "-Command", psScript],
      {
        stdio: "pipe",
        env: { ...process.env, MATTE_IN: absIn, MATTE_OUT: tmpPath }
      }
    );
    if (res.status === 0 && fs.existsSync(tmpPath)) {
      return tmpPath;
    }
  }

  // 3. Cross-platform tools (Linux / macOS / Windows fallback): python3 PIL, ffmpeg, ImageMagick
  const pyCode =
    "import os; from PIL import Image; " +
    "Image.open(os.environ['MATTE_IN']).convert('RGBA').save(os.environ['MATTE_OUT'], 'PNG')";
  for (const pyBin of ["python3", "python"]) {
    const res = spawnSync(pyBin, ["-c", pyCode], {
      stdio: "pipe",
      env: { ...process.env, MATTE_IN: absIn, MATTE_OUT: tmpPath }
    });
    if (res.status === 0 && fs.existsSync(tmpPath)) {
      return tmpPath;
    }
  }

  if (tryCommand("ffmpeg", ["-y", "-loglevel", "error", "-i", absIn, tmpPath])) {
    return tmpPath;
  }
  if (tryCommand("magick", [absIn, tmpPath])) {
    return tmpPath;
  }
  if (tryCommand("convert", [absIn, tmpPath])) {
    return tmpPath;
  }

  throw new Error(
    `Cannot decode non-PNG image "${inputPath}" on ${platform}. ` +
      `Provide a PNG input directly, or ensure one of sips (macOS), PowerShell (Windows), ` +
      `python3 + Pillow, ffmpeg, or ImageMagick is available.`
  );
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
    throw new Error("Invalid PNG signature");
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idatChunks = [];

  let offset = 8;
  while (offset + 8 <= buf.length) {
    const len = buf.readUInt32BE(offset);
    const type = buf.toString("ascii", offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd + 4 > buf.length) break;

    if (type === "IHDR") {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      interlace = buf[dataStart + 12];
    } else if (type === "PLTE") {
      palette = buf.subarray(dataStart, dataEnd);
    } else if (type === "tRNS") {
      trns = buf.subarray(dataStart, dataEnd);
    } else if (type === "IDAT") {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === "IEND") {
      break;
    }
    offset = dataEnd + 4;
  }

  if (interlace !== 0) {
    throw new Error("Interlaced (Adam7) PNG is not supported; re-save as standard PNG.");
  }
  if (bitDepth !== 8 && bitDepth !== 16) {
    throw new Error(`Unsupported PNG bit depth: ${bitDepth} (expected 8 or 16)`);
  }

  const channelsMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const channels = channelsMap[colorType];
  if (!channels) throw new Error(`Unsupported PNG colorType: ${colorType}`);

  const bytesPerSample = bitDepth === 16 ? 2 : 1;
  const bpp = channels * bytesPerSample;
  const stride = width * bpp;
  const inflated = zlib.inflateSync(Buffer.concat(idatChunks));
  const raw = new Uint8Array(height * stride);

  let inPos = 0;
  for (let y = 0; y < height; y++) {
    const filter = inflated[inPos++];
    const rowStart = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = inflated[inPos++];
      const left = x >= bpp ? raw[rowStart + x - bpp] : 0;
      const up = y > 0 ? raw[rowStart - stride + x] : 0;
      const upLeft = y > 0 && x >= bpp ? raw[rowStart - stride + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + left) & 0xff;
      else if (filter === 2) recon = (val + up) & 0xff;
      else if (filter === 3) recon = (val + ((left + up) >>> 1)) & 0xff;
      else if (filter === 4) recon = (val + paethPredictor(left, up, upLeft)) & 0xff;
      else if (filter !== 0) throw new Error(`Unknown PNG filter type: ${filter}`);
      raw[rowStart + x] = recon;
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
        rgba[oi + 1] = raw[si + bytesPerSample];
        rgba[oi + 2] = raw[si + 2 * bytesPerSample];
        rgba[oi + 3] = raw[si + 3 * bytesPerSample];
      } else if (colorType === 2) {
        rgba[oi] = raw[si];
        rgba[oi + 1] = raw[si + bytesPerSample];
        rgba[oi + 2] = raw[si + 2 * bytesPerSample];
        rgba[oi + 3] = 255;
      } else if (colorType === 0) {
        const g = raw[si];
        rgba[oi] = g;
        rgba[oi + 1] = g;
        rgba[oi + 2] = g;
        rgba[oi + 3] = 255;
      } else if (colorType === 4) {
        const g = raw[si];
        rgba[oi] = g;
        rgba[oi + 1] = g;
        rgba[oi + 2] = g;
        rgba[oi + 3] = raw[si + bytesPerSample];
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

function makePngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const outRow = y * (stride + 1);
    const inRow = y * stride;
    raw[outRow] = 1; // Sub filter (fast & compresses RGBA cleanly)
    for (let x = 0; x < stride; x++) {
      const cur = rgba[inRow + x];
      const left = x >= 4 ? rgba[inRow + x - 4] : 0;
      raw[outRow + 1 + x] = (cur - left) & 0xff;
    }
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    PNG_SIG,
    makePngChunk("IHDR", ihdr),
    makePngChunk("IDAT", compressed),
    makePngChunk("IEND", Buffer.alloc(0))
  ]);
}

// --------------------------- Bicubic Resampling ---------------------------

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function cubicWeight(t) {
  const a = -0.5; // Catmull-Rom
  const x = Math.abs(t);
  if (x <= 1) return (a + 2) * x * x * x - (a + 3) * x * x + 1;
  if (x < 2) return a * x * x * x - 5 * a * x * x + 8 * a * x - 4 * a;
  return 0;
}

function cropRgba(src, rect) {
  const [rx, ry, rw, rh] = rect;
  const x0 = clamp(rx, 0, src.width - 1);
  const y0 = clamp(ry, 0, src.height - 1);
  const w = clamp(rw, 1, src.width - x0);
  const h = clamp(rh, 1, src.height - y0);
  const out = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const srcOff = ((y0 + y) * src.width + x0) * 4;
    out.set(src.data.subarray(srcOff, srcOff + w * 4), y * w * 4);
  }
  return { width: w, height: h, data: out };
}

function resizeBicubic(src, dstW, dstH) {
  if (src.width === dstW && src.height === dstH) {
    return { width: dstW, height: dstH, data: new Uint8Array(src.data) };
  }

  const sw = src.width;
  const sh = src.height;
  const sd = src.data;

  // Separable 2-pass bicubic (horizontal -> vertical) for speed & crisp quality
  const tmp = new Float32Array(dstW * sh * 4);
  const scaleX = sw / dstW;
  for (let dx = 0; dx < dstW; dx++) {
    const cx = (dx + 0.5) * scaleX - 0.5;
    const ix = Math.floor(cx);
    const fx = cx - ix;
    const wx = [
      cubicWeight(-1 - fx),
      cubicWeight(-fx),
      cubicWeight(1 - fx),
      cubicWeight(2 - fx)
    ];
    const sx = [
      clamp(ix - 1, 0, sw - 1),
      clamp(ix, 0, sw - 1),
      clamp(ix + 1, 0, sw - 1),
      clamp(ix + 2, 0, sw - 1)
    ];
    const wSum = wx[0] + wx[1] + wx[2] + wx[3];
    for (let y = 0; y < sh; y++) {
      let r = 0, g = 0, b = 0, a = 0;
      const rowOff = y * sw;
      for (let k = 0; k < 4; k++) {
        const wgt = wx[k];
        const idx = (rowOff + sx[k]) * 4;
        r += sd[idx] * wgt;
        g += sd[idx + 1] * wgt;
        b += sd[idx + 2] * wgt;
        a += sd[idx + 3] * wgt;
      }
      const ti = (y * dstW + dx) * 4;
      tmp[ti] = r / wSum;
      tmp[ti + 1] = g / wSum;
      tmp[ti + 2] = b / wSum;
      tmp[ti + 3] = a / wSum;
    }
  }

  const out = new Uint8Array(dstW * dstH * 4);
  const scaleY = sh / dstH;
  for (let dy = 0; dy < dstH; dy++) {
    const cy = (dy + 0.5) * scaleY - 0.5;
    const iy = Math.floor(cy);
    const fy = cy - iy;
    const wy = [
      cubicWeight(-1 - fy),
      cubicWeight(-fy),
      cubicWeight(1 - fy),
      cubicWeight(2 - fy)
    ];
    const sy = [
      clamp(iy - 1, 0, sh - 1),
      clamp(iy, 0, sh - 1),
      clamp(iy + 1, 0, sh - 1),
      clamp(iy + 2, 0, sh - 1)
    ];
    const wSum = wy[0] + wy[1] + wy[2] + wy[3];
    for (let x = 0; x < dstW; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let k = 0; k < 4; k++) {
        const wgt = wy[k];
        const ti = (sy[k] * dstW + x) * 4;
        r += tmp[ti] * wgt;
        g += tmp[ti + 1] * wgt;
        b += tmp[ti + 2] * wgt;
        a += tmp[ti + 3] * wgt;
      }
      const oi = (dy * dstW + x) * 4;
      out[oi] = Math.round(clamp(r / wSum, 0, 255));
      out[oi + 1] = Math.round(clamp(g / wSum, 0, 255));
      out[oi + 2] = Math.round(clamp(b / wSum, 0, 255));
      out[oi + 3] = Math.round(clamp(a / wSum, 0, 255));
    }
  }

  return { width: dstW, height: dstH, data: out };
}

// --------------------------- Vlahos Physical Chroma Matting ---------------------------

function applyVlahosMatte(img, opts) {
  const W = img.width;
  const H = img.height;
  const src = img.data;

  // 1. Sample 4 corners to verify background color
  let bgR = 0, bgG = 0, bgB = 0, bgCount = 0;
  const corners = [
    [4, 4],
    [W - 5, 4],
    [4, H - 5],
    [W - 5, H - 5]
  ];
  for (const [cx, cy] of corners) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const px = clamp(cx + dx, 0, W - 1);
        const py = clamp(cy + dy, 0, H - 1);
        const i = (py * W + px) * 4;
        bgR += src[i];
        bgG += src[i + 1];
        bgB += src[i + 2];
        bgCount++;
      }
    }
  }
  bgR /= bgCount;
  bgG /= bgCount;
  bgB /= bgCount;

  const out = new Uint8Array(W * H * 4);
  const cleanMask = new Uint8Array(W * H);
  const hasCrop = Array.isArray(opts.crop);
  const [cx0, cy0, cw, ch] = hasCrop ? opts.crop : [0, 0, W, H];
  const cx1 = cx0 + cw;
  const cy1 = cy0 + ch;

  // 2. Physical linear Vlahos un-mixing matte (preserves 1-3px hair wisps!)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (hasCrop && (x < cx0 || x >= cx1 || y < cy0 || y >= cy1)) continue;
      const p = y * W + x;
      const i = p * 4;
      const r = src[i];
      const g = src[i + 1];
      const b = src[i + 2];
      const inA = src[i + 3] / 255;

      let alpha = 1.0;
      let fr = r, fg = g, fb = b;

      if (opts.key === "green") {
        const expectedG = 0.52 * r + 0.48 * b;
        const spill = g - expectedG;
        const maxSpill = Math.max(180.0, bgG - (0.52 * bgR + 0.48 * bgB));
        alpha = clamp(1.0 - spill / maxSpill, 0.0, 1.0);
        if (alpha < 0.03) alpha = 0.0;
        else if (alpha > 0.96) alpha = 1.0;
        else alpha = Math.pow(alpha, opts.alphaGamma);

        if (alpha > 0.0) {
          const bgW = 1.0 - alpha;
          const denom = Math.max(0.18, alpha);
          fr = clamp((r - bgW * bgR) / denom, 0, 255);
          fb = clamp((b - bgW * bgB) / denom, 0, 255);
          const fgUnmix = (g - bgW * bgG) / denom;
          const fgCap = Math.max(fr, fb) * 0.96 + 4.0;
          fg = clamp(Math.min(fgUnmix, fgCap), 0, 255);
        }
      } else if (opts.key === "blue") {
        const expectedB = 0.50 * r + 0.50 * g;
        const spill = b - expectedB;
        const maxSpill = Math.max(180.0, bgB - (0.50 * bgR + 0.50 * bgG));
        alpha = clamp(1.0 - spill / maxSpill, 0.0, 1.0);
        if (alpha < 0.03) alpha = 0.0;
        else if (alpha > 0.96) alpha = 1.0;
        else alpha = Math.pow(alpha, opts.alphaGamma);

        if (alpha > 0.0) {
          const bgW = 1.0 - alpha;
          const denom = Math.max(0.18, alpha);
          fr = clamp((r - bgW * bgR) / denom, 0, 255);
          fg = clamp((g - bgW * bgG) / denom, 0, 255);
          const fbUnmix = (b - bgW * bgB) / denom;
          const fbCap = Math.max(fr, fg) * 0.96 + 4.0;
          fb = clamp(Math.min(fbUnmix, fbCap), 0, 255);
        }
      } else {
        // magenta (#FF00FF): high R & B, low G
        const spill = Math.min(r, b) - g;
        const maxSpill = Math.max(180.0, Math.min(bgR, bgB) - bgG);
        alpha = clamp(1.0 - spill / maxSpill, 0.0, 1.0);
        if (alpha < 0.065) alpha = 0.0;
        else if (alpha > 0.96) alpha = 1.0;
        else alpha = Math.pow(alpha, opts.alphaGamma);

        if (alpha > 0.0) {
          const bgW = 1.0 - alpha;
          const denom = Math.max(0.18, alpha);
          fg = clamp((g - bgW * bgG) / denom, 0, 255);
          fr = clamp((r - bgW * bgR) / denom, 0, 255);
          fb = clamp((b - bgW * bgB) / denom, 0, 255);
        }
      }

      const aByte = Math.round(clamp(alpha * inA * 255.0, 0, 255));
      if (aByte === 0) {
        out[i] = 0;
        out[i + 1] = 0;
        out[i + 2] = 0;
        out[i + 3] = 0;
      } else {
        out[i] = Math.round(fr);
        out[i + 1] = Math.round(fg);
        out[i + 2] = Math.round(fb);
        out[i + 3] = aByte;
        if (aByte >= 245) cleanMask[p] = 1;
      }
    }
  }

  // 3. Hue-locked interior color recovery for semi-transparent & thin wisp edges (never erodes alpha!)
  const finalBuf = new Uint8Array(out);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const i = p * 4;
      const a = out[i + 3];
      if (a === 0 || a >= 245) continue;

      let sumR = 0, sumG = 0, sumB = 0, sumW = 0;
      for (let dy = -4; dy <= 4; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= H) continue;
        for (let dx = -4; dx <= 4; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= W) continue;
          const np = ny * W + nx;
          if (!cleanMask[np]) continue;
          const wgt = 1.0 / (1.0 + dx * dx + dy * dy);
          const ni = np * 4;
          sumR += out[ni] * wgt;
          sumG += out[ni + 1] * wgt;
          sumB += out[ni + 2] * wgt;
          sumW += wgt;
        }
      }
      // Wider search for detached 1-3px floating hair wisps / fur tips
      if (sumW === 0) {
        for (let dy = -16; dy <= 16; dy += 2) {
          const ny = y + dy;
          if (ny < 0 || ny >= H) continue;
          for (let dx = -16; dx <= 16; dx += 2) {
            const nx = x + dx;
            if (nx < 0 || nx >= W) continue;
            const np = ny * W + nx;
            if (!cleanMask[np]) continue;
            const wgt = 1.0 / (1.0 + dx * dx + dy * dy);
            const ni = np * 4;
            sumR += out[ni] * wgt;
            sumG += out[ni + 1] * wgt;
            sumB += out[ni + 2] * wgt;
            sumW += wgt;
          }
        }
      }
      if (sumW > 0) {
        // Stronger hue lock for low-alpha wisps so residual key spill never turns olive/magenta/cyan
        const blend = clamp(1.12 - (a / 255.0) * 0.9, 0.35, 0.94);
        const nr = sumR / sumW;
        const ng = sumG / sumW;
        const nb = sumB / sumW;
        finalBuf[i] = Math.round(clamp(out[i] * (1 - blend) + nr * blend, 0, 255));
        finalBuf[i + 1] = Math.round(clamp(out[i + 1] * (1 - blend) + ng * blend, 0, 255));
        finalBuf[i + 2] = Math.round(clamp(out[i + 2] * (1 - blend) + nb * blend, 0, 255));
      }
    }
  }

  return { data: finalBuf, bgRGB: [bgR, bgG, bgB] };
}

function applyIntegerShift(data, W, H, shiftX, shiftY) {
  if (shiftX === 0 && shiftY === 0) return data;
  const shifted = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    const ty = y + shiftY;
    if (ty < 0 || ty >= H) continue;
    for (let x = 0; x < W; x++) {
      const tx = x + shiftX;
      if (tx < 0 || tx >= W) continue;
      const si = (y * W + x) * 4;
      const ti = (ty * W + tx) * 4;
      shifted[ti] = data[si];
      shifted[ti + 1] = data[si + 1];
      shifted[ti + 2] = data[si + 2];
      shifted[ti + 3] = data[si + 3];
    }
  }
  return shifted;
}

function measureBbox(data, W, H) {
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (data[(y * W + x) * 4 + 3] > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

// --------------------------- Main ---------------------------

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const absIn = path.resolve(opts.input);
  const absOut = path.resolve(opts.output);

  if (!fs.existsSync(absIn)) {
    throw new Error(`Input file not found: ${absIn}`);
  }

  let pngPath = absIn;
  let tempPng = null;
  if (!isPngFile(absIn)) {
    tempPng = convertToTempPng(absIn);
    pngPath = tempPng;
  }

  try {
    let img = decodePng(fs.readFileSync(pngPath));
    if (opts.srcCrop) {
      img = cropRgba(img, opts.srcCrop);
    }

    const targetW = opts.width > 0 ? opts.width : img.width;
    const targetH = opts.height > 0 ? opts.height : img.height;
    img = resizeBicubic(img, targetW, targetH);

    let outData;
    let bgInfo = "n/a";
    if (opts.noMatte) {
      outData = img.data;
    } else {
      const matted = applyVlahosMatte(img, opts);
      outData = matted.data;
      bgInfo = `(${matted.bgRGB.map((v) => v.toFixed(1)).join(",")})`;
    }

    outData = applyIntegerShift(outData, targetW, targetH, opts.shiftX, opts.shiftY);

    fs.mkdirSync(path.dirname(absOut), { recursive: true });
    fs.writeFileSync(absOut, encodePng(targetW, targetH, outData));

    const bbox = measureBbox(outData, targetW, targetH);
    if (bbox) {
      console.log(
        `OK saved=${absOut} canvas=${targetW}x${targetH} mode=${opts.noMatte ? "copy" : opts.key} bgRGB=${bgInfo} bbox=${JSON.stringify(bbox)}`
      );
    } else {
      console.log(`WARN output image is fully transparent: ${absOut}`);
    }
  } finally {
    if (tempPng && fs.existsSync(tempPng)) {
      try {
        fs.unlinkSync(tempPng);
      } catch {
        // ignore temp cleanup error
      }
    }
  }
}

try {
  main();
} catch (err) {
  console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
