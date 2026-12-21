import { cp, mkdir, rm } from "node:fs/promises";

const output = new URL("../dist/", import.meta.url);
const files = [
  "index.html", "styles.css", "app.js", "recipes-data.js", "seasonal-recipes.js",
  "recipe-ocr.js", "local-backup.js", "sync-config.js", "sync.js", "initial-data.js", "sw.js", "manifest.webmanifest", "bubble-icon.svg", "bubble-icon.png"
];
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of files) await cp(new URL(`../${file}`, import.meta.url), new URL(file, output));
console.log(`Application locale préparée dans ${output.pathname}`);

