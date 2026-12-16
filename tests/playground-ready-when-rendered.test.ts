import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { stripVTControlCharacters } from "node:util";
import { expect, test } from "vite-plus/test";
import { installedVp } from "#/scripts/repository.ts";
import { localHost, supervisor, viteOnAFreePort } from "#/tests/support/server-process.ts";

const announcedUrl = /http:\/\/127\.0\.0\.1:(\d+)/;
const readinessPath = "@vite/client";
const sectionModule = "/src/sections/ButtonSection.tsx";
const clientEntry = "virtual:solid-ssr-entry-client.tsx";
const startupTimeout = 90_000;
const pollInterval = 50;

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

test.for(["/", "/demo/"])(
  "the development playground served under %s answers its readiness path only after it has rendered its page once, so a browser that arrives next finds the page's modules transformed",
  { tags: ["rule:playground-ready-when-rendered"], timeout: startupTimeout + 30_000 },
  async (base) => {
    const running = spawn(
      process.execPath,
      [supervisor, installedVp, "dev", "--bypass-lock", "--base", base, ...viteOnAFreePort],
      {
        cwd: "apps/playground",
        env: { ...process.env, NODE_ENV: "development", DEBUG: "vite:transform" },
        stdio: ["pipe", "pipe", "pipe"],
        detached: true,
      },
    );
    let printed = "";
    for (const stream of [running.stdout, running.stderr]) {
      stream.setEncoding("utf8");
      stream.on("data", (chunk: string) => {
        printed += stripVTControlCharacters(chunk);
      });
    }
    const closed = new Promise<void>((resolve) => running.once("close", () => resolve()));
    try {
      const deadline = Date.now() + startupTimeout;
      let origin: string | undefined;
      while (origin === undefined && Date.now() < deadline) {
        const port = announcedUrl.exec(printed)?.[1];
        origin = port === undefined ? undefined : `http://${localHost}:${port}`;
        if (origin === undefined) await delay(pollInterval);
      }
      expect(origin, `the server printed no address:\n${printed.slice(-2_000)}`).toBeDefined();
      let ready = await answers(`${origin}${base}${readinessPath}`);
      while (!ready && Date.now() < deadline) {
        await delay(pollInterval);
        ready = await answers(`${origin}${base}${readinessPath}`);
      }
      expect(ready, `${base}${readinessPath} never answered:\n${printed.slice(-2_000)}`).toBe(true);

      expect(printed).toContain(sectionModule);
      expect(printed).toContain(clientEntry);
    } finally {
      running.stdin.end();
      await closed;
    }
  },
);
