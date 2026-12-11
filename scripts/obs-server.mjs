import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const DIST_DIR = path.join(ROOT_DIR, "dist");
const PUBLIC_DIR = path.join(ROOT_DIR, "public");

const HOST = process.env.OBS_HOST || "127.0.0.1";
const PORT = Number(process.env.OBS_PORT || 5174);

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".wasm": "application/wasm",
  ".task": "application/octet-stream"
};

/** Latest synced state from Studio (http://127.0.0.1:5173/) */
let latestState = {};
/** Active OBS Browser Source SSE clients */
const sseClients = new Set();

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function broadcast(payload) {
  const line = `data: ${JSON.stringify(payload)}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(line);
    } catch {
      sseClients.delete(client);
    }
  }
}

function buildMergedCharacterIndex() {
  const charsDir = path.join(PUBLIC_DIR, "characters");
  let defaultId = "Pandeer-chan-Q";
  const ordered = [];
  const seen = new Set();

  const indexPath = path.join(charsDir, "index.json");
  if (fs.existsSync(indexPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
      if (raw.defaultId) defaultId = raw.defaultId;
      if (Array.isArray(raw.characters)) {
        for (const id of raw.characters) {
          if (
            typeof id === "string" &&
            fs.existsSync(path.join(charsDir, id, "character.json")) &&
            !seen.has(id)
          ) {
            seen.add(id);
            ordered.push(id);
          }
        }
      }
    } catch {
      // fall back to folder scan
    }
  }

  if (fs.existsSync(charsDir)) {
    for (const entry of fs.readdirSync(charsDir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const id = entry.name;
      if (seen.has(id)) continue;
      if (fs.existsSync(path.join(charsDir, id, "character.json"))) {
        seen.add(id);
        ordered.push(id);
      }
    }
  }

  if (!seen.has(defaultId) && ordered.length > 0) {
    defaultId = ordered[0];
  }
  return JSON.stringify({ defaultId, characters: ordered }, null, 2);
}

function resolveStaticFile(urlPathname) {
  let cleanPath = decodeURIComponent(urlPathname);
  if (cleanPath === "/" || cleanPath === "") {
    cleanPath = "/index.html";
  }
  const safeRel = path.normalize(cleanPath).replace(/^(\.\.(\/|\\|$))+/, "");
  const inPub = path.join(PUBLIC_DIR, safeRel);
  const inDist = path.join(DIST_DIR, safeRel);

  // For character packs, prefer live public/characters/ so adding or updating a pack needs zero rebuild!
  if (cleanPath.startsWith("/characters/")) {
    if (inPub.startsWith(PUBLIC_DIR) && fs.existsSync(inPub) && fs.statSync(inPub).isFile()) {
      return inPub;
    }
  }
  if (inDist.startsWith(DIST_DIR) && fs.existsSync(inDist) && fs.statSync(inDist).isFile()) {
    return inDist;
  }
  if (inPub.startsWith(PUBLIC_DIR) && fs.existsSync(inPub) && fs.statSync(inPub).isFile()) {
    return inPub;
  }
  return null;
}

const server = http.createServer((req, res) => {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsed = new URL(req.url || "/", `http://${HOST}:${PORT}`);
  const pathname = parsed.pathname;

  // 1. Studio -> OBS real-time sync endpoint
  if (pathname === "/api/obs/sync" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 131072) req.destroy();
    });
    req.on("end", () => {
      try {
        const patch = JSON.parse(body);
        latestState = { ...latestState, ...patch };
        broadcast(patch);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end('{"ok":true}');
      } catch {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end('{"ok":false}');
      }
    });
    return;
  }

  // 2. OBS Browser Source SSE live stream
  if (pathname === "/api/obs/stream" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    });
    res.write("retry: 1500\n\n");
    if (Object.keys(latestState).length > 0) {
      res.write(`data: ${JSON.stringify(latestState)}\n\n`);
    }
    sseClients.add(res);
    req.on("close", () => {
      sseClients.delete(res);
    });
    return;
  }

  // 3. Snapshot endpoint
  if (pathname === "/api/obs/state" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(latestState));
    return;
  }

  // 3.1 Graceful local shutdown endpoint (allows Studio's on-page OBS switch to stop 5174 cleanly)
  if (pathname === "/api/obs/shutdown" && req.method === "POST") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end('{"ok":true}');
    for (const client of sseClients) {
      try {
        client.end();
      } catch {
        // ignore
      }
    }
    sseClients.clear();
    setTimeout(() => {
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 600).unref();
    }, 40);
    return;
  }

  // 3.5 Auto-discovered character packs index (merges public/characters/*/character.json)
  if (pathname === "/characters/index.json" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    });
    res.end(buildMergedCharacterIndex());
    return;
  }

  // 4. Static files (injects window.__OBS_MODE__ = true into index.html automatically!)
  const filePath = resolveStaticFile(pathname);
  if (!filePath) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mime = MIME_TYPES[ext] || "application/octet-stream";

  if (ext === ".html") {
    let html = fs.readFileSync(filePath, "utf-8");
    const bgParam = (parsed.searchParams.get("bg") || "transparent").toLowerCase();
    const bgCss =
      bgParam === "green"
        ? "#00FF00"
        : bgParam === "blue"
          ? "#0000FF"
          : "transparent";
    const obsInject = `<script>window.__OBS_MODE__=true;</script><style>html,body,#root{background:${bgCss}!important;overflow:hidden!important;margin:0;padding:0;}</style>`;
    html = html.replace("</head>", `${obsInject}\n  </head>`);
    res.writeHead(200, {
      "Content-Type": mime,
      "Cache-Control": "no-cache"
    });
    res.end(html);
    return;
  }

  res.writeHead(200, {
    "Content-Type": mime,
    "Cache-Control": ext === ".json" ? "no-cache" : "public, max-age=3600"
  });
  fs.createReadStream(filePath).pipe(res);
});

// Keepalive ping for long-running OBS Browser Sources
setInterval(() => {
  for (const client of sseClients) {
    try {
      client.write(": ping\n\n");
    } catch {
      sseClients.delete(client);
    }
  }
}, 20000);

server.listen(PORT, HOST, () => {
  console.log(`\n  [Pandeer OBS 透明展示服务已启动]`);
  console.log(`  ➜ OBS 浏览器源地址: http://${HOST}:${PORT}/`);
  console.log(`  ➜ 绿幕模式 (可选):  http://${HOST}:${PORT}/?bg=green`);
  console.log(`  ➜ 半身特写 (可选):  http://${HOST}:${PORT}/?zoom=1.35&offsetY=120`);
  console.log(`  ➜ 控制端实时联动:   http://127.0.0.1:5173/ (自动同步表情、动作、风力与摄像头面捕)\n`);
});
