import http from "node:http";
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  openSync,
  closeSync,
  unlinkSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const portArg = process.argv.find((arg) => arg.startsWith("--port="));
const port = portArg ? Number(portArg.slice(7)) : 3000;
if (!Number.isInteger(port) || port < 1024 || port > 65535)
  throw Error("Invalid port");
const verify = process.argv.includes("--verify");
const url = `http://localhost:${port}/`;
const data = path.join(root, "data");
mkdirSync(data, { recursive: true });
const lockPath = path.join(data, `desktop-${port}.lock`);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function status() {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };
    const req = http.get(
      { hostname: "127.0.0.1", port, path: "/", timeout: 2000 },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
          if (body.length > 200000) {
            finish("occupied");
            res.destroy();
          }
        });
        res.on("end", () =>
          finish(
            res.statusCode === 200 && /<title>MathOS/.test(body)
              ? "ready"
              : "occupied",
          ),
        );
        res.on("error", () => finish("offline"));
      },
    );
    req.on("timeout", () => req.destroy());
    req.on("error", () => finish("offline"));
  });
}
async function launch() {
  let current = await status();
  if (current === "occupied")
    throw Error(`Port ${port} belongs to another application.`);
  if (current !== "ready") {
    let lock;
    try {
      lock = openSync(lockPath, "wx");
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      if (Date.now() - statSync(lockPath).mtimeMs > 90000) {
        unlinkSync(lockPath);
        lock = openSync(lockPath, "wx");
      }
    }
    try {
      if (lock !== undefined) {
        current = await status();
        if (current === "occupied")
          throw Error(`Port ${port} belongs to another application.`);
        if (current !== "ready") {
          const cli = path.join(root, "node_modules/next/dist/bin/next");
          if (!existsSync(cli)) throw Error("MathOS dependencies are missing.");
          const mode = existsSync(path.join(root, ".next/BUILD_ID"))
            ? "start"
            : "dev";
          const stdout = openSync(
            path.join(data, `desktop-${port}.stdout.log`),
            "a",
          );
          const stderr = openSync(
            path.join(data, `desktop-${port}.stderr.log`),
            "a",
          );
          const child = spawn(
            process.execPath,
            [cli, mode, "--hostname", "0.0.0.0", "--port", String(port)],
            {
              cwd: root,
              detached: true,
              windowsHide: true,
              stdio: ["ignore", stdout, stderr],
            },
          );
          await new Promise((resolve, reject) => {
            child.once("spawn", resolve);
            child.once("error", reject);
          });
          child.unref();
          closeSync(stdout);
          closeSync(stderr);
          writeFileSync(
            path.join(data, `desktop-${port}.json`),
            JSON.stringify({
              pid: child.pid,
              port,
              mode,
              startedAt: new Date().toISOString(),
            }),
          );
        }
      }
      const deadline = Date.now() + 45000;
      while ((await status()) !== "ready") {
        if (Date.now() > deadline)
          throw Error(
            "MathOS did not start. Check the logs in the data folder.",
          );
        await delay(500);
      }
    } finally {
      if (lock !== undefined) {
        closeSync(lock);
        unlinkSync(lockPath);
      }
    }
  }
  if (!verify) {
    const browser = spawn(
      process.env.ComSpec || "cmd.exe",
      ["/d", "/c", "start", "", url],
      { windowsHide: true, stdio: "ignore" },
    );
    await new Promise((resolve, reject) => {
      browser.once("error", reject);
      browser.once("exit", (code) =>
        code === 0 ? resolve() : reject(Error("Could not open browser.")),
      );
    });
  }
  console.log(`MathOS ready: ${url}`);
}
launch().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
