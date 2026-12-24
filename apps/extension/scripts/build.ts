// Builds the extension: `dist/chromium` and `dist/firefox`, each a directory a browser loads unpacked, and the zip of
// each a store takes. No code is fetched when it runs: everything is in the package.
//
//   npm run build --workspace @dataxapi/extension
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { manifest, NAMES } from "../src/manifest.js";
import { zip } from "../src/zip.js";

export const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8")) as { version: string };

const files = (directory: string): string[] => readdirSync(directory, { recursive: true, withFileTypes: true }).filter((each) => each.isFile()).map((each) => join(each.parentPath, each.name)).sort();

// `service`: another address in place of the service's, for the browser tests' stand-in only (scripts/e2e.ts).
export async function buildExtension(out = join(root, "dist"), service?: string): Promise<void> {
  rmSync(out, { recursive: true, force: true });
  // The table of endpoints and prices: made from the definitions, or as it was made where they are not (source.ts).
  const made = join(root, "catalog.json");
  const catalog = existsSync(made) ? readFileSync(made, "utf8") : JSON.stringify((await import("./catalog.js")).extensionCatalog());
  for (const target of ["chromium", "firefox"] as const) {
    const directory = join(out, target);
    mkdirSync(join(directory, "icons"), { recursive: true });
    await build({
      entryPoints: [join(root, "src/background.ts"), join(root, "src/panel.ts")],
      outdir: directory,
      bundle: true,
      format: "esm",
      target: "es2022",
      // Readable: a store's reviewer reads it.
      minifySyntax: true,
      define: { __CATALOG__: catalog, __SERVICE__: JSON.stringify(service ?? "https://api.dataxapi.com") },
      logLevel: "warning",
    });
    for (const file of ["panel.html", "panel.css"]) cpSync(join(root, "src", file), join(directory, file));
    cpSync(join(root, "assets/fonts"), join(directory, "fonts"), { recursive: true });
    cpSync(join(root, "assets/mark.svg"), join(directory, "icons/mark.svg"));
    // Drawn from the mark by scripts/shots.ts: a picture drawn anew could differ by a byte from one machine to the next.
    cpSync(join(root, "assets/icons"), join(directory, "icons"), { recursive: true });
    for (const [locale, { name, description }] of Object.entries(NAMES)) {
      mkdirSync(join(directory, "_locales", locale), { recursive: true });
      writeFileSync(join(directory, "_locales", locale, "messages.json"), JSON.stringify({ name: { message: name }, description: { message: description } }, null, 2));
    }
    const own = manifest(target, version) as { host_permissions: string[]; content_security_policy: { extension_pages: string } };
    if (service) {
      own.host_permissions = [`${service}/*`];
      own.content_security_policy.extension_pages = own.content_security_policy.extension_pages.replace("https://api.dataxapi.com", service);
    }
    writeFileSync(join(directory, "manifest.json"), JSON.stringify(own, null, 2));
    if (!service) writeFileSync(join(out, `dataxapi-${target}-${version}.zip`), await zip(files(directory).map((file) => [relative(directory, file), readFileSync(file)] as const)));
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await buildExtension();
  for (const each of readdirSync(join(root, "dist")).filter((name) => name.endsWith(".zip"))) console.log(`dist/${each}  ${(readFileSync(join(root, "dist", each)).length / 1024).toFixed(0)} KB`);
}
