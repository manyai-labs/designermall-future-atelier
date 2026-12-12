import { build } from "esbuild";
import { cp, mkdir } from "node:fs/promises";
await build({ entryPoints: ["worker/application.js"], outfile: "dist/server/index.js", bundle: true, platform: "neutral", format: "esm", target: "es2022", conditions: ["worker", "browser"], minify: true, legalComments: "none" });
await mkdir("dist/.openai/drizzle", { recursive: true });
await cp("drizzle", "dist/.openai/drizzle", { recursive: true });
console.log("Built persistent order service and staged D1 migrations.");
