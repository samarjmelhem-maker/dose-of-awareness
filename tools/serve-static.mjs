// A Dose of Awareness: a small local web server for the checks and the picture tool.
// What it does: serves the files of one folder on this computer only (127.0.0.1), on a free port. Nothing is sent anywhere.
// What it costs: nothing.
// Use:  import { serve } from "./serve-static.mjs";  const s = await serve(folder);  ... s.url ...  await s.close();
//       or, to look at the site by hand:  node tools/serve-static.mjs   (then open the address it prints)
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".mp4": "video/mp4", ".wasm": "application/wasm", ".glb": "model/gltf-binary", ".txt": "text/plain; charset=utf-8", ".md": "text/plain; charset=utf-8" };

export function serve(folder, port = 0) {
  const base = path.resolve(folder);
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400).end(); return; }
    let file = path.join(base, rel);
    if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403).end(); return; }
    fs.stat(file, (err, st) => {
      if (!err && st.isDirectory()) { file = path.join(file, "index.html"); }
      fs.readFile(file, (e, body) => {
        if (e) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found"); return; }
        res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" }).end(body);
      });
    });
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolve({ url: "http://127.0.0.1:" + server.address().port + "/", close: () => new Promise(done => { server.closeAllConnections && server.closeAllConnections(); server.close(() => done()); }) }));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const s = await serve(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), Number(process.argv[2]) || 8080);
  console.log("The site is open at " + s.url + "  (press Ctrl+C to stop)");
}
