import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const OBS_HOST = process.env.OBS_HOST || "127.0.0.1";
const OBS_PORT = Number(process.env.OBS_PORT || 5174);
const OBS_BASE_URL = `http://${OBS_HOST}:${OBS_PORT}/`;

function probeObsHttp(
  pathname: string,
  method: "GET" | "POST" = "GET",
  timeoutMs = 700
): Promise<boolean> {
  return new Promise((resolve) => {
    const req = http.request(
      {
        hostname: OBS_HOST,
        port: OBS_PORT,
        path: pathname,
        method,
        timeout: timeoutMs
      },
      (res) => {
        res.resume();
        resolve((res.statusCode ?? 0) >= 200 && (res.statusCode ?? 0) < 400);
      }
    );
    req.on("timeout", () => {
      req.destroy();
      resolve(false);
    });
    req.on("error", () => resolve(false));
    req.end();
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function runViteBuild(rootDir: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const viteBin = path.join(rootDir, "node_modules", "vite", "bin", "vite.js");
    const child = spawn(process.execPath, [viteBin, "build"], {
      cwd: rootDir,
      stdio: "ignore",
      windowsHide: true
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`vite build exited with code ${code}`));
    });
  });
}

/**
 * Exposes local `/api/obs-control/{status,start,stop}` endpoints on the Studio dev server (5173)
 * so the user can toggle the OBS transparent server (5174) directly from the webpage.
 */
function obsServerControllerPlugin(): Plugin {
  let obsChild: ChildProcess | null = null;
  let busy = false;

  const stopManagedChild = () => {
    if (!obsChild) return;
    try {
      obsChild.kill();
    } catch {
      // ignore
    }
    obsChild = null;
  };

  process.once("exit", stopManagedChild);

  return {
    name: "obs-server-controller",
    configureServer(server) {
      server.httpServer?.once("close", stopManagedChild);

      server.middlewares.use(async (req, res, next) => {
        const cleanUrl = (req.url || "").split("?")[0];
        if (!cleanUrl.startsWith("/api/obs-control/")) {
          next();
          return;
        }

        const sendJson = (status: number, body: Record<string, unknown>) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(body));
        };

        if (cleanUrl === "/api/obs-control/status" && req.method === "GET") {
          const online = await probeObsHttp("/api/obs/state", "GET");
          sendJson(200, {
            online,
            busy,
            managed: obsChild !== null && obsChild.exitCode === null,
            controllable: true,
            url: OBS_BASE_URL
          });
          return;
        }

        if (cleanUrl === "/api/obs-control/start" && req.method === "POST") {
          if (busy) {
            sendJson(409, { ok: false, busy: true, error: "OBS switch is busy" });
            return;
          }
          busy = true;
          try {
            if (await probeObsHttp("/api/obs/state", "GET")) {
              sendJson(200, {
                ok: true,
                online: true,
                managed: obsChild !== null && obsChild.exitCode === null,
                url: OBS_BASE_URL
              });
              return;
            }

            const rootDir = server.config.root;
            const distHtml = path.join(rootDir, "dist", "index.html");
            if (!fs.existsSync(distHtml)) {
              await runViteBuild(rootDir);
            }

            const obsScript = path.join(rootDir, "scripts", "obs-server.mjs");
            const child = spawn(process.execPath, [obsScript], {
              cwd: rootDir,
              stdio: "ignore",
              windowsHide: true,
              env: { ...process.env, OBS_HOST, OBS_PORT: String(OBS_PORT) }
            });
            obsChild = child;
            child.on("exit", () => {
              if (obsChild === child) obsChild = null;
            });

            let ready = false;
            for (let i = 0; i < 24; i++) {
              await sleep(160);
              if (await probeObsHttp("/api/obs/state", "GET", 450)) {
                ready = true;
                break;
              }
              if (child.exitCode !== null) break;
            }

            if (!ready) {
              stopManagedChild();
              sendJson(500, {
                ok: false,
                online: false,
                error: "Failed to start OBS server on port 5174"
              });
              return;
            }

            sendJson(200, {
              ok: true,
              online: true,
              managed: true,
              url: OBS_BASE_URL
            });
          } catch (err) {
            sendJson(500, {
              ok: false,
              online: false,
              error: err instanceof Error ? err.message : String(err)
            });
          } finally {
            busy = false;
          }
          return;
        }

        if (cleanUrl === "/api/obs-control/stop" && req.method === "POST") {
          if (busy) {
            sendJson(409, { ok: false, busy: true, error: "OBS switch is busy" });
            return;
          }
          busy = true;
          try {
            // Ask any running OBS server (managed or external `npm run obs`) to shut down gracefully
            await probeObsHttp("/api/obs/shutdown", "POST", 700);
            stopManagedChild();

            let stillOnline = true;
            for (let i = 0; i < 16; i++) {
              await sleep(140);
              stillOnline = await probeObsHttp("/api/obs/state", "GET", 350);
              if (!stillOnline) break;
            }

            sendJson(200, {
              ok: !stillOnline,
              online: stillOnline,
              managed: false,
              url: OBS_BASE_URL,
              error: stillOnline
                ? "Port 5174 is still occupied by an older OBS process. Restart npm run obs once to enable web shutdown."
                : undefined
            });
          } finally {
            busy = false;
          }
          return;
        }

        next();
      });
    }
  };
}

/**
 * Auto-merges any newly added `public/characters/<ID>/character.json` folders
 * into `/characters/index.json` during dev/preview so character packs are truly plug-and-play.
 */
function characterPackDiscoveryPlugin(): Plugin {
  const buildMergedIndex = (rootDir: string) => {
    const charsDir = path.join(rootDir, "public", "characters");
    let defaultId = "Pandeer-chan-Q";
    const ordered: string[] = [];
    const seen = new Set<string>();

    const indexPath = path.join(charsDir, "index.json");
    if (fs.existsSync(indexPath)) {
      try {
        const raw = JSON.parse(fs.readFileSync(indexPath, "utf-8")) as {
          defaultId?: string;
          characters?: string[];
        };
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
        // ignore invalid index.json and fall back to folder scan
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
  };

  let resolvedRoot = process.cwd();
  let resolvedOutDir = "dist";

  return {
    name: "character-pack-discovery",
    configResolved(config) {
      resolvedRoot = config.root;
      resolvedOutDir = config.build.outDir;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || "").split("?")[0];
        if (cleanUrl === "/characters/index.json" && req.method === "GET") {
          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(buildMergedIndex(server.config.root));
          return;
        }
        next();
      });
    },
    writeBundle() {
      const outCharsDir = path.resolve(resolvedRoot, resolvedOutDir, "characters");
      if (fs.existsSync(outCharsDir)) {
        fs.writeFileSync(
          path.join(outCharsDir, "index.json"),
          buildMergedIndex(resolvedRoot),
          "utf-8"
        );
      }
    }
  };
}

export default defineConfig({
  plugins: [react(), characterPackDiscoveryPlugin(), obsServerControllerPlugin()],
  server: {
    host: "127.0.0.1",
    port: 5173,
    watch: {
      ignored: ["**/.agents/**", "**/assets/**"]
    }
  }
});
