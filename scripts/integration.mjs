import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
const directory = mkdtempSync(resolve(tmpdir(), "mathos-test-"));
const port = 3100,
  base = `http://localhost:${port}`;
const env = {
  ...process.env,
  MATHOS_STORAGE: "local",
  MATHOS_DATA_DIR: directory,
  NEXT_TELEMETRY_DISABLED: "1",
  MATHOS_TEST_URL: base,
};
const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "--port", String(port)],
  { env, stdio: ["ignore", "pipe", "pipe"] },
);
let log = "";
server.stdout.on("data", (chunk) => (log += chunk));
server.stderr.on("data", (chunk) => (log += chunk));
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      ready = (await fetch(base + "/api/auth")).ok;
    } catch {}
    if (ready) break;
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!ready) throw new Error(`Server unavailable: ${log}`);
  const test = spawn(
    process.execPath,
    ["node_modules/tsx/dist/cli.mjs", "--test", "tests/api.test.ts"],
    { env, stdio: "inherit" },
  );
  const code = await new Promise((resolve) => test.once("exit", resolve));
  if (code !== 0) process.exitCode = 1;
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  server.kill();
  await new Promise((r) => server.once("exit", r));
  const path = resolve(directory);
  if (
    path.startsWith(resolve(tmpdir()) + "\\mathos-test-") ||
    path.startsWith(resolve(tmpdir()) + "/mathos-test-")
  )
    rmSync(path, { recursive: true, force: true });
}
