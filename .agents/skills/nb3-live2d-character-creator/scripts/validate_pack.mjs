#!/usr/bin/env node
/**
 * Zero-dependency validator & helper for Pandeer Live2D Studio character packs.
 * Usage:
 *   node .agents/skills/nb3-live2d-character-creator/scripts/validate_pack.mjs <CharacterID> [--generate-manifest] [--register]
 */
import fs from "node:fs";
import path from "node:path";

const VALID_EXPRESSIONS = new Set([
  "default",
  "happy",
  "surprised",
  "confused",
  "thinking",
  "smug",
  "shy",
  "aggrieved",
  "sleepy",
  "serious",
  "angry",
  "delighted",
  "wink"
]);
const VALID_ACTIONS = new Set(["wave", "jump", "tail", "bell", "headpat", "ears"]);
const VALID_ZONES = new Set([
  "acc_left",
  "acc_right",
  "antlers",
  "ear_left",
  "ear_right",
  "cheek",
  "head",
  "headpat_rub",
  "bag",
  "tail",
  "arms",
  "body"
]);

const args = process.argv.slice(2);
const charId = args.find((a) => !a.startsWith("--"));
const doManifest = args.includes("--generate-manifest");
const doRegister = args.includes("--register");

const VALID_ID_RE = /^[A-Za-z_-]+$/;

if (!charId) {
  console.error(
    "Usage: node validate_pack.mjs <CharacterID> [--generate-manifest] [--register]"
  );
  process.exit(1);
}

if (!VALID_ID_RE.test(charId)) {
  console.error(
    `FAIL: Invalid CharacterID "${charId}". Only English letters (A-Z, a-z), '-' and '_' are allowed (^[A-Za-z_-]+$).`
  );
  process.exit(1);
}

const rootDir = process.cwd();
const charsRoot = path.join(rootDir, "public", "characters");
const packDir = path.join(charsRoot, charId);
const jsonPath = path.join(packDir, "character.json");
const avatarPath = path.join(packDir, "avatar.png");
const layersDir = path.join(packDir, "layers");
const manifestPath = path.join(layersDir, "manifest.json");

const errors = [];
const warnings = [];

function readPngInfo(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 26) {
    return { valid: false, reason: "file too small" };
  }
  const sig = buf.subarray(0, 8);
  const expected = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!sig.equals(expected)) {
    return { valid: false, reason: "invalid PNG signature" };
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const colorType = buf[25]; // 6 = RGBA, 4 = Gray+Alpha, 3 = Indexed
  return { valid: true, width, height, colorType };
}

if (!fs.existsSync(packDir)) {
  console.error(`FAIL: Pack directory not found: ${packDir}`);
  process.exit(1);
}

if (!fs.existsSync(jsonPath)) {
  errors.push(`Missing required character.json at ${jsonPath}`);
}

let pack = null;
if (fs.existsSync(jsonPath)) {
  try {
    pack = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
  } catch (e) {
    errors.push(`Invalid JSON in character.json: ${e.message}`);
  }
}

if (pack) {
  if (!pack.id || typeof pack.id !== "string") {
    errors.push("character.json: missing string 'id'");
  } else if (!VALID_ID_RE.test(pack.id)) {
    errors.push(
      `character.json: 'id' ("${pack.id}") may only contain English letters, '-' and '_' (^[A-Za-z_-]+$)`
    );
  } else if (pack.id !== charId) {
    errors.push(`character.json: 'id' ("${pack.id}") must match folder name ("${charId}")`);
  }
  if (!pack.name || typeof pack.name !== "string") {
    errors.push("character.json: missing string 'name'");
  }
  if (!Array.isArray(pack.layers) || pack.layers.length === 0) {
    errors.push("character.json: 'layers' must be a non-empty array");
  }

  const canvasW = pack.canvas?.width ?? 864;
  const canvasH = pack.canvas?.height ?? 1152;

  if (Array.isArray(pack.expressions)) {
    for (const e of pack.expressions) {
      if (!VALID_EXPRESSIONS.has(e.id)) {
        errors.push(`Invalid expression id "${e.id}"`);
      }
    }
  }
  if (Array.isArray(pack.actions)) {
    for (const a of pack.actions) {
      if (!VALID_ACTIONS.has(a.id)) {
        errors.push(`Invalid action id "${a.id}"`);
      }
    }
  }
  if (Array.isArray(pack.hitZones)) {
    for (const hz of pack.hitZones) {
      if (!VALID_ZONES.has(hz.zone)) {
        errors.push(`Invalid hitZone "${hz.zone}"`);
      }
    }
  }

  // Check default 4-language bundles (zh top-level + locales.en / ja / ko)
  const expectedLocales = ["en", "ja", "ko"];
  const missingLocales = expectedLocales.filter((loc) => !pack.locales?.[loc]);
  if (missingLocales.length > 0) {
    warnings.push(
      `Missing default locale bundle(s) in character.json -> locales: ${missingLocales.join(", ")} (expected zh top-level + en, ja, ko)`
    );
  }

  // Check avatar.png
  if (!fs.existsSync(avatarPath)) {
    warnings.push(`Missing avatar.png at ${avatarPath}`);
  } else {
    const info = readPngInfo(avatarPath);
    if (!info.valid) {
      errors.push(`avatar.png is not a valid PNG (${info.reason})`);
    }
  }

  // Check layers directory & optional manifest generation
  if (!fs.existsSync(layersDir)) {
    errors.push(`Missing layers directory at ${layersDir}`);
  } else {
    const pngFiles = fs
      .readdirSync(layersDir)
      .filter((f) => f.toLowerCase().endsWith(".png"))
      .sort();

    if (pngFiles.length === 0) {
      errors.push(`No PNG layer files found in ${layersDir}`);
    }

    const stemsOnDisk = new Set(pngFiles.map((f) => f.slice(0, -4)));
    for (const file of pngFiles) {
      const full = path.join(layersDir, file);
      const info = readPngInfo(full);
      if (!info.valid) {
        errors.push(`layers/${file}: invalid PNG (${info.reason})`);
      } else {
        if (info.width !== canvasW || info.height !== canvasH) {
          errors.push(
            `layers/${file}: size ${info.width}x${info.height} does not match canvas ${canvasW}x${canvasH}`
          );
        }
        if (info.colorType !== 6 && info.colorType !== 4 && info.colorType !== 3) {
          warnings.push(
            `layers/${file}: colorType=${info.colorType} has no alpha channel (expected RGBA colorType=6)`
          );
        }
      }
    }

    if (Array.isArray(pack.layerFiles)) {
      for (const stem of pack.layerFiles) {
        if (!stemsOnDisk.has(stem)) {
          errors.push(`layerFiles references missing PNG: layers/${stem}.png`);
        }
      }
    }

    if (!stemsOnDisk.has("body_base")) {
      warnings.push("No layers/body_base.png found (expected for standard standing characters)");
    }
    if (!stemsOnDisk.has("head_sclera") && !stemsOnDisk.has("head")) {
      errors.push("Missing head layer: expected layers/head_sclera.png or layers/head.png");
    }

    const dynamicEyesEnabled = pack.rig?.dynamicEyes !== false;
    const exprCount = Array.isArray(pack.expressions) ? pack.expressions.length : 0;
    if (dynamicEyesEnabled && exprCount >= 6) {
      const requiredDynamicFace = [
        "head_sclera",
        "iris_left",
        "iris_right",
        "eye_mask_left",
        "eye_mask_right",
        "eyelash_left",
        "eyelash_right",
        "eyelid_left",
        "eyelid_right"
      ];
      const missingFace = requiredDynamicFace.filter((s) => !stemsOnDisk.has(s));
      if (missingFace.length > 0) {
        warnings.push(
          `Dynamic 12-expression mode is enabled (rig.dynamicEyes !== false) with ${exprCount} expressions, ` +
            `but these facial layers are missing: ${missingFace.join(", ")}. ` +
            `Run extract_face_parts.mjs or set rig.dynamicEyes=false for static-face packs.`
        );
      }
    }

    if (doManifest && errors.length === 0) {
      const manifestLayers = {};
      for (const file of pngFiles) {
        const stem = file.slice(0, -4);
        manifestLayers[stem] = {
          file: `/characters/${charId}/layers/${file}`
        };
      }
      const manifestObj = {
        canvas: { width: canvasW, height: canvasH },
        layers: manifestLayers
      };
      fs.writeFileSync(manifestPath, JSON.stringify(manifestObj, null, 2) + "\n", "utf-8");
      console.log(`Generated ${manifestPath} (${pngFiles.length} layers)`);
    }
  }
}

// Optional registration in public/characters/index.json
if (doRegister && errors.length === 0) {
  const indexPath = path.join(charsRoot, "index.json");
  let indexObj = { defaultId: charId, characters: [] };
  if (fs.existsSync(indexPath)) {
    try {
      indexObj = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
      if (!Array.isArray(indexObj.characters)) indexObj.characters = [];
    } catch {
      indexObj = { defaultId: charId, characters: [] };
    }
  }
  if (!indexObj.characters.includes(charId)) {
    indexObj.characters.push(charId);
    fs.writeFileSync(indexPath, JSON.stringify(indexObj, null, 2) + "\n", "utf-8");
    console.log(`Registered "${charId}" in ${indexPath}`);
  } else {
    console.log(`"${charId}" is already registered in ${indexPath}`);
  }
}

if (warnings.length > 0) {
  console.log("\nWarnings:");
  for (const w of warnings) console.log(`  - ${w}`);
}

if (errors.length > 0) {
  console.error("\nValidation FAILED:");
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const exprTotal = Array.isArray(pack?.expressions) ? pack.expressions.length : 1;
const presentLocales = ["zh", ...["en", "ja", "ko"].filter((loc) => Boolean(pack?.locales?.[loc]))];
console.log(
  `\nPASS: Character pack "${charId}" is valid! (expressions=${exprTotal}${exprTotal >= 12 ? " [full 12-expr set]" : ""}, locales=[${presentLocales.join(",")}])`
);
