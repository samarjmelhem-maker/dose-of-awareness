// Copies the 3D library into public/assets/vendor/three/ as two small, minified files.
// Run with: npm run vendor
// Needed only when the 3D library is upgraded. The results are committed, so the app
// itself never downloads anything.

import { build } from "esbuild";
import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.join(root, "node_modules", "three");
const out = path.join(root, "public", "assets", "vendor", "three");

// Anything that imports "three" is pointed at the local file beside it.
const localThree = {
  name: "local-three",
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: "./three.module.min.js", external: true }));
  },
};

await mkdir(out, { recursive: true });

// 1. The library itself, as one file.
await build({
  entryPoints: [path.join(src, "build", "three.module.js")],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  legalComments: "none",
  outfile: path.join(out, "three.module.min.js"),
});

// 2. The model loader, used only when a ready-made 3D model file is supplied.
await build({
  entryPoints: [path.join(src, "examples", "jsm", "loaders", "GLTFLoader.js")],
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2020",
  legalComments: "none",
  plugins: [localThree],
  outfile: path.join(out, "gltf-loader.min.js"),
});

// 3. The licence notice travels with the files.
const pkg = JSON.parse(await readFile(path.join(src, "package.json"), "utf8"));
const licence = await readFile(path.join(src, "LICENSE"), "utf8");
await writeFile(
  path.join(out, "NOTICES.txt"),
  `3D rendering library, version ${pkg.version}\n\n${licence}\n`
);

for (const f of ["three.module.min.js", "gltf-loader.min.js"]) {
  const s = await stat(path.join(out, f));
  console.log(`${f}  ${(s.size / 1024).toFixed(0)} KB`);
}
