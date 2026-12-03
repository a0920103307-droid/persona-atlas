import { cp, mkdir, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "cloudflare", "public");
await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

const files = [
  "index.html",
  "styles.css",
  "privacy.html",
  "privacy.en.html",
  "terms.html",
  "terms.en.html",
  "legal.css",
  "extension.html",
  "paste.html",
  "paste.css",
  "social.html",
  "social.css",
  "analytics.html",
  "analytics.css",
  "manifest.webmanifest",
  "service-worker.js",
];
const directories = ["assets", "src"];

for (const file of files) {
  await cp(join(root, file), join(output, file));
}
for (const directory of directories) {
  await cp(join(root, directory), join(output, directory), { recursive: true });
}
await cp(
  join(root, "cloudflare", "_headers"),
  join(output, "_headers"),
);
await mkdir(join(output, "downloads"), { recursive: true });
await cp(
  join(root, "release", "persona-atlas-extension.zip"),
  join(output, "downloads", "persona-atlas-extension.zip"),
).catch(() => {});

console.log(`Built Cloudflare static assets in ${output}`);
