import { spawn, spawnSync, type SpawnSyncReturns } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const launcher = join(repositoryRoot, "scripts/app-server.ts");
const serversDirectory = join(repositoryRoot, ".app-servers");
const printsItsAddress = [
  'require("node:http").createServer((_, response) => response.end("ok"))',
  '.listen(0, "127.0.0.1", function () { console.log(`Listening on http://127.0.0.1:${this.address().port}/`); });',
].join("\n");
const announcedUrl = /http:\/\/127\.0\.0\.1:\d+\//;
const signalReachesIt = 1_000;

function launch(
  args: string[],
  environment: Record<string, string> = {},
): SpawnSyncReturns<string> {
  return spawnSync(process.execPath, [launcher, ...args], {
    cwd: repositoryRoot,
    env: { ...process.env, ...environment },
    encoding: "utf8",
  });
}

function removeFilesOf(name: string): void {
  for (const suffix of [".pid", ".log"]) {
    rmSync(join(serversDirectory, `${name}${suffix}`), { force: true });
  }
}

function logged(name: string): string {
  const log = join(serversDirectory, `${name}.log`);
  return existsSync(log) ? readFileSync(log, "utf8") : "";
}

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

test(
  "a server started through app-server outlives the start, refuses a second start of its name, and stop ends it and removes its pidfile",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `started-${process.pid}`;
    try {
      expect(launch(["start", name, process.execPath, "-e", printsItsAddress]).status).toBe(0);
      await expect.poll(() => announcedUrl.test(logged(name))).toBe(true);
      const url = announcedUrl.exec(logged(name))?.[0] ?? "";
      expect(await answers(url)).toBe(true);

      const again = launch(["start", name, process.execPath, "-e", printsItsAddress]);
      expect(again.status).toBe(1);
      expect(again.stderr).toContain(`${name} already runs under pid`);

      expect(launch(["stop", name]).status).toBe(0);
      expect(await answers(url)).toBe(false);
      expect(existsSync(join(serversDirectory, `${name}.pid`))).toBe(false);
    } finally {
      launch(["stop", name]);
      removeFilesOf(name);
    }
  },
);

test(
  "start and stop find the supervisor in a terminal too narrow for its command line",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  () => {
    const name = `narrow-${process.pid}`;
    const narrow = { COLUMNS: "40" };
    try {
      expect(launch(["start", name, process.execPath, "-e", printsItsAddress], narrow).status).toBe(
        0,
      );
      expect(launch(["stop", name], narrow).stdout).toContain(`${name} (pid `);
    } finally {
      launch(["stop", name]);
      removeFilesOf(name);
    }
  },
);

test(
  "stop signals nothing when its pidfile holds the pid of a process that is not its supervisor",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `reused-${process.pid}`;
    const bystander = spawn(process.execPath, ["-e", "setTimeout(() => {}, 30_000)"]);
    const exited = new Promise<string>((resolve) =>
      bystander.once("exit", () => resolve("exited")),
    );
    try {
      mkdirSync(serversDirectory, { recursive: true });
      writeFileSync(join(serversDirectory, `${name}.pid`), `${bystander.pid}\n`);

      const stopped = launch(["stop", name]);

      expect(stopped.stdout).toContain(`No server named ${name} runs.`);
      expect(await Promise.race([exited, delay(signalReachesIt, "still runs")])).toBe("still runs");
    } finally {
      bystander.kill();
      await exited;
      removeFilesOf(name);
    }
  },
);
