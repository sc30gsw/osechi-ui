import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, openSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const serversDirectory = join(repositoryRoot, ".app-servers");
const supervisor = join(repositoryRoot, "tests/support/server-supervisor.ts");
const serverName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const waitLimit = 10_000;
const pollInterval = 100;
const noSuchProcess = 1;
const usage =
  "Usage: node scripts/app-server.ts start <name> <command…> | node scripts/app-server.ts stop <name>";

function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

function pidfileOf(name: string | undefined): string {
  if (name === undefined || !serverName.test(name)) fail(usage);
  return join(serversDirectory, `${name}.pid`);
}

function supervisorIn(pidfile: string): number | undefined {
  if (!existsSync(pidfile)) return undefined;
  const pid = Number(readFileSync(pidfile, "utf8").trim());
  if (!Number.isInteger(pid) || pid <= 1) fail(`${pidfile} holds no pid. Remove it.`);
  let command: string;
  try {
    command = execFileSync("ps", ["-ww", "-o", "args=", "-p", String(pid)], { encoding: "utf8" });
  } catch (error) {
    if (Reflect.get(Object(error), "status") === noSuchProcess) return undefined;
    throw error;
  }
  return command.includes(`${supervisor} --pidfile ${pidfile}`) ? pid : undefined;
}

async function until(holds: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + waitLimit;
  while (!holds()) {
    if (Date.now() > deadline) fail(`${what} within ${waitLimit} ms.`);
    await delay(pollInterval);
  }
}

async function start(name: string | undefined, command: string[]): Promise<void> {
  const pidfile = pidfileOf(name);
  if (command.length === 0) fail(usage);
  const running = supervisorIn(pidfile);
  if (running !== undefined) {
    fail(
      `${name} already runs under pid ${running}. Stop it: node scripts/app-server.ts stop ${name}`,
    );
  }
  mkdirSync(serversDirectory, { recursive: true });
  const log = join(serversDirectory, `${name}.log`);
  const output = openSync(log, "w");
  const started = spawn(process.execPath, [supervisor, "--pidfile", pidfile, ...command], {
    detached: true,
    stdio: ["ignore", output, output],
  });
  started.unref();
  await until(() => supervisorIn(pidfile) === started.pid, `${name} wrote no pidfile`);
  process.stdout.write(
    `${name} runs under pid ${started.pid} and prints to ${log}. Stop it: node scripts/app-server.ts stop ${name}\n`,
  );
}

async function stop(name: string | undefined): Promise<void> {
  const pidfile = pidfileOf(name);
  const pid = supervisorIn(pidfile);
  if (pid === undefined) {
    process.stdout.write(`No server named ${name} runs.\n`);
    return;
  }
  process.kill(pid, "SIGTERM");
  await until(() => supervisorIn(pidfile) === undefined, `${name} (pid ${pid}) did not stop`);
  process.stdout.write(`${name} (pid ${pid}) stopped with its process group.\n`);
}

const [action, name, ...command] = process.argv.slice(2);
if (action === "start") await start(name, command);
else if (action === "stop") await stop(name);
else fail(usage);
