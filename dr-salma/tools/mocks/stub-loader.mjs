// TEST ONLY. Lets tools/test-core.mjs run while a file of the app that another part provides is not on disk yet:
// a missing core/safety.js is answered by the small stand-in beside this file.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const STUBS = { "safety.js": "./stub-safety.js" };

export async function resolve(specifier, context, next) {
  const name = specifier.split("/").pop();
  if (STUBS[name] && context.parentURL && context.parentURL.includes("/assets/js/core/")) {
    const real = new URL(specifier, context.parentURL);
    if (!existsSync(fileURLToPath(real))) return { url: new URL(STUBS[name], import.meta.url).href, shortCircuit: true };
  }
  return next(specifier, context);
}
