// Builds the extension: `dist/chromium` and `dist/firefox`, and the zip of each a store takes (pack.ts).
//
//   npm run build --workspace @dataxapi/extension
import { fileURLToPath } from "node:url";
import { ABOUT, NAMES } from "../src/about.js";
import { pack, sayPacked, shared, type Extension } from "./pack.js";

export const root = shared;
export const EXTENSION: Extension = { root, name: "dataxapi", about: ABOUT, names: NAMES, catalog: async () => (await import("./catalog.js")).extensionCatalog() };
// `service`: another address in place of the service's, for the browser tests' stand-in only (e2e.ts).
export const buildExtension = (out?: string, service?: string): Promise<void> => pack(EXTENSION, out, service);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildExtension();
  sayPacked(root);
}
