import { readFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cloudflareEnv = await readFile(
  "C:/Users/USER/.codex/secrets/creator-reply-pages-token.env",
  "utf8",
);
const aiEnv = await readFile(
  "C:/Users/USER/Desktop/經營生意/MY CIRCLE/.env",
  "utf8",
);
const readValue = (text, key) => {
  const line = text
    .split(/\r?\n/)
    .find((entry) => entry.startsWith(`${key}=`));
  return line?.slice(key.length + 1).trim() || "";
};
const cloudflareToken = readValue(cloudflareEnv, "CLOUDFLARE_API_TOKEN");
const deepseekKey = readValue(aiEnv, "DEEPSEEK_API_KEY");
if (!cloudflareToken || !deepseekKey) {
  throw new Error("Required provider credentials are unavailable.");
}

const child = spawn(
  "npx",
  [
    "--yes",
    "wrangler@4",
    "pages",
    "secret",
    "put",
    "DEEPSEEK_API_KEY",
    "--project-name",
    "persona-atlas",
  ],
  {
    cwd: root,
    env: {
      ...process.env,
      CLOUDFLARE_API_TOKEN: cloudflareToken,
      CLOUDFLARE_ACCOUNT_ID: "681209559ba33ed4c913f363c714d3b2",
    },
    shell: true,
    stdio: ["pipe", "inherit", "inherit"],
  },
);
child.stdin.end(deepseekKey);
child.on("exit", (code) => process.exit(code ?? 1));
