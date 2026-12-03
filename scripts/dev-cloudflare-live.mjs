import { readFile, rm, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const sourceEnvPath =
  "C:/Users/USER/Desktop/經營生意/MY CIRCLE/.env";
const devVarsPath = resolve(root, ".dev.vars");
const source = await readFile(sourceEnvPath, "utf8");
const line = source
  .split(/\r?\n/)
  .find((entry) => entry.startsWith("DEEPSEEK_API_KEY="));
const key = line?.slice("DEEPSEEK_API_KEY=".length).trim();
if (!key) throw new Error("DEEPSEEK_API_KEY is not configured in MY CIRCLE/.env");

await writeFile(devVarsPath, `DEEPSEEK_API_KEY=${key}\n`, {
  encoding: "utf8",
  mode: 0o600,
});

const packageExtension = spawn("npm", ["run", "package:extension"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
});
const packageExitCode = await new Promise((resolveExit) => {
  packageExtension.on("exit", resolveExit);
});
if (packageExitCode !== 0) {
  await rm(devVarsPath, { force: true });
  process.exit(packageExitCode);
}

const build = spawn("npm", ["run", "build:site"], {
  cwd: root,
  stdio: "inherit",
  shell: true,
});
const buildExitCode = await new Promise((resolveExit) => {
  build.on("exit", resolveExit);
});
if (buildExitCode !== 0) {
  await rm(devVarsPath, { force: true });
  process.exit(buildExitCode);
}

const child = spawn(
  "npx",
  [
    "--yes",
    "wrangler@4",
    "dev",
    "--local",
    "--config",
    "wrangler.toml",
    "--var",
    "PUBLIC_SITE_URL:http://127.0.0.1:8787",
  ],
  { cwd: root, stdio: "inherit", shell: true },
);

const cleanup = async () => {
  await rm(devVarsPath, { force: true }).catch(() => {});
};
process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
child.on("exit", async (code) => {
  await cleanup();
  process.exit(code ?? 0);
});
