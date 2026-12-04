import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";

await build({
  entryPoints: ["src/entry.js"],
  bundle: true,
  format: "iife",
  target: ["es2020"],
  outfile: "dist/hym-pro.js",
  minify: true,
  legalComments: "none"
});

const bundled = await readFile("dist/hym-pro.js", "utf8");
await writeFile("dist/hym-pro.bookmarklet.txt", "javascript:" + bundled.trim() + "\n", "utf8");
console.log("Build complete: dist/hym-pro.js and dist/hym-pro.bookmarklet.txt");
