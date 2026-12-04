import { spawn, spawnSync, type SpawnSyncReturns } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { expect, test } from "vite-plus/test";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const launcher = join(repositoryRoot, "scripts/app-server.ts");
const serversDirectory = join(repositoryRoot, ".app-servers");
const outlivesNoTest = 60_000;
const listens = [
  `setTimeout(() => process.exit(), ${outlivesNoTest});`,
  'if (process.env.TICKS) setInterval(() => console.log("tick"), 100);',
  'require("node:http").createServer((_, response) => { response.statusCode = Number(process.env.ANSWERS ?? 200); response.end("ok"); }).listen(0, "127.0.0.1", function () {',
  "  const url = `http://127.0.0.1:${this.address().port}/`;",
  "  console.log(`Listening on ${url}`);",
  '  if (process.argv[1] !== undefined) require("node:fs").appendFileSync(process.argv[1], `${url}\\n`);',
  "});",
].join("\n");
const servesFromAChild = `require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(listens)}, ...process.argv.slice(1)], { stdio: "inherit" });`;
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

function launchedAtOnce(args: string[], times: number): Promise<(number | null)[]> {
  return Promise.all(
    Array.from(
      { length: times },
      () =>
        new Promise<number | null>((resolve) => {
          spawn(process.execPath, [launcher, ...args], {
            cwd: repositoryRoot,
            stdio: "ignore",
          }).once("close", resolve);
        }),
    ),
  );
}

function pidfileOf(name: string): string {
  return join(serversDirectory, `${name}.pid`);
}

function removeFilesOf(name: string): void {
  for (const suffix of [".pid", ".log"]) {
    rmSync(join(serversDirectory, `${name}${suffix}`), { force: true });
  }
}

async function answers(url: string): Promise<boolean> {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

test(
  "start returns once the server answers and prints its address, the supervisor leads a session of its own, a second start of the name is refused, and stop ends the server's whole process group and removes its pidfile",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `started-${process.pid}`;
    try {
      const started = launch(["start", name, process.execPath, "-e", servesFromAChild]);
      expect(started.status).toBe(0);
      const url = announcedUrl.exec(started.stdout)?.[0] ?? "";
      expect(await answers(url)).toBe(true);
      expect(readFileSync(join(serversDirectory, `${name}.log`), "utf8")).toContain(url);
      const supervisor = readFileSync(pidfileOf(name), "utf8").trim();
      expect(
        spawnSync("ps", ["-o", "sid=", "-p", supervisor], { encoding: "utf8" }).stdout.trim(),
      ).toBe(supervisor);

      const again = launch(["start", name, process.execPath, "-e", servesFromAChild]);
      expect(again.status).toBe(1);
      expect(again.stderr).toContain(`${name} already runs under pid ${supervisor}`);

      expect(launch(["stop", name]).status).toBe(0);
      expect(await answers(url)).toBe(false);
      expect(existsSync(pidfileOf(name))).toBe(false);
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
      expect(launch(["start", name, process.execPath, "-e", servesFromAChild], narrow).status).toBe(
        0,
      );
      expect(launch(["stop", name], narrow).stdout).toContain(`${name} (pid `);
    } finally {
      launch(["stop", name]);
      removeFilesOf(name);
    }
  },
);

test.each([
  ["at once", 'console.error("no build to serve"); process.exit(3);'],
  [
    "before it answers",
    'setTimeout(() => { console.error("no build to serve"); process.exit(3); }, 300);',
  ],
])(
  "start fails with what the server printed and leaves no pidfile when the server exits %s",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  (_, exits) => {
    const name = `exits-${process.pid}`;
    try {
      const started = launch(["start", name, process.execPath, "-e", exits]);

      expect(started.status).toBe(1);
      expect(started.stderr).toContain("the server exited before it answered");
      expect(started.stderr).toContain("no build to serve");
      expect(existsSync(pidfileOf(name))).toBe(false);
    } finally {
      removeFilesOf(name);
    }
  },
);

test(
  "start fails with the status and stops the server's whole process group when the server answers with an error",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `errs-${process.pid}`;
    const scratch = mkdtempSync(join(tmpdir(), "app-server-"));
    const addresses = join(scratch, "addresses");
    try {
      const started = launch(["start", name, process.execPath, "-e", servesFromAChild, addresses], {
        ANSWERS: "500",
      });

      expect(started.status).toBe(1);
      expect(started.stderr).toContain("answered 500");
      expect(existsSync(pidfileOf(name))).toBe(false);
      const url = readFileSync(addresses, "utf8").trim();
      expect(url).toMatch(announcedUrl);
      await expect(fetch(url)).rejects.toThrow();
    } finally {
      launch(["stop", name]);
      removeFilesOf(name);
      rmSync(scratch, { recursive: true, force: true });
    }
  },
);

test(
  "of two starts of one name at once, one runs its server and the other starts nothing",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `twice-${process.pid}`;
    const scratch = mkdtempSync(join(tmpdir(), "app-server-"));
    const addresses = join(scratch, "addresses");
    try {
      const statuses = await launchedAtOnce(
        ["start", name, process.execPath, "-e", servesFromAChild, addresses],
        2,
      );
      expect(statuses).toEqual(expect.arrayContaining([0, 1]));

      expect(launch(["stop", name]).status).toBe(0);
      const urls = readFileSync(addresses, "utf8").trim().split("\n");
      expect(urls).toHaveLength(1);
      expect(await answers(urls[0])).toBe(false);
    } finally {
      launch(["stop", name]);
      removeFilesOf(name);
      rmSync(scratch, { recursive: true, force: true });
    }
  },
);

test(
  "of two starts of one name at once over a pidfile left behind, one runs its server and the other starts nothing",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `left-${process.pid}`;
    const scratch = mkdtempSync(join(tmpdir(), "app-server-"));
    const addresses = join(scratch, "addresses");
    const gone = spawnSync(process.execPath, ["-e", "process.stdout.write(String(process.pid))"], {
      encoding: "utf8",
    }).stdout;
    try {
      mkdirSync(serversDirectory, { recursive: true });
      writeFileSync(pidfileOf(name), `${gone}\n`);

      const statuses = await launchedAtOnce(
        ["start", name, process.execPath, "-e", servesFromAChild, addresses],
        2,
      );
      expect(statuses).toEqual(expect.arrayContaining([0, 1]));

      expect(launch(["stop", name]).status).toBe(0);
      const urls = readFileSync(addresses, "utf8").trim().split("\n");
      expect(urls).toHaveLength(1);
      expect(await answers(urls[0])).toBe(false);
    } finally {
      launch(["stop", name]);
      removeFilesOf(name);
      rmSync(scratch, { recursive: true, force: true });
    }
  },
);

test.each([
  ["holds no pid yet", "", false, "holds no pid"],
  ["was left behind while another start holds its lock", "999999999\n", true, "runs at once"],
])(
  "start runs nothing when the name's pidfile %s",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async (_, held, locked, refusal) => {
    const name = `refused-${process.pid}`;
    const scratch = mkdtempSync(join(tmpdir(), "app-server-"));
    const addresses = join(scratch, "addresses");
    try {
      mkdirSync(serversDirectory, { recursive: true });
      writeFileSync(pidfileOf(name), held);
      if (locked) writeFileSync(`${pidfileOf(name)}.lock`, "");

      const started = launch(["start", name, process.execPath, "-e", servesFromAChild, addresses]);

      expect(started.status).toBe(1);
      expect(started.stderr).toContain(refusal);
      expect(existsSync(addresses)).toBe(false);
      expect(readFileSync(pidfileOf(name), "utf8")).toBe(held);
    } finally {
      rmSync(`${pidfileOf(name)}.lock`, { force: true });
      removeFilesOf(name);
      rmSync(scratch, { recursive: true, force: true });
    }
  },
);

test(
  "stop of one name leaves alone the server of another name whose pid its pidfile holds",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const alpha = `alpha-${process.pid}`;
    const beta = `beta-${process.pid}`;
    try {
      const started = launch(["start", alpha, process.execPath, "-e", servesFromAChild]);
      expect(started.status).toBe(0);
      const url = announcedUrl.exec(started.stdout)?.[0] ?? "";
      copyFileSync(pidfileOf(alpha), pidfileOf(beta));

      const stopped = launch(["stop", beta]);

      expect(stopped.stdout).toContain(`No server named ${beta} runs.`);
      expect(await answers(url)).toBe(true);
    } finally {
      launch(["stop", alpha]);
      removeFilesOf(alpha);
      removeFilesOf(beta);
    }
  },
);

test(
  "a supervisor killed outright leaves its server answering and stop finding no server",
  { tags: ["rule:app-server-stops-by-pidfile"] },
  async () => {
    const name = `orphan-${process.pid}`;
    let serverGroup = 0;
    try {
      const started = launch(["start", name, process.execPath, "-e", servesFromAChild], {
        TICKS: "1",
      });
      const url = announcedUrl.exec(started.stdout)?.[0] ?? "";
      const supervisor = Number(readFileSync(pidfileOf(name), "utf8"));
      serverGroup = Number(
        spawnSync("ps", ["-A", "-o", "pid=,ppid="], { encoding: "utf8" })
          .stdout.split("\n")
          .map((line) => line.trim().split(/\s+/).map(Number))
          .find(([, parent]) => parent === supervisor)?.[0],
      );

      process.kill(supervisor, "SIGKILL");
      await delay(signalReachesIt);

      expect(launch(["stop", name]).stdout).toContain(`No server named ${name} runs.`);
      expect(existsSync(pidfileOf(name))).toBe(true);
      expect(await answers(url)).toBe(true);
    } finally {
      if (serverGroup > 1) process.kill(-serverGroup, "SIGKILL");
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
      writeFileSync(pidfileOf(name), `${bystander.pid}\n`);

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
