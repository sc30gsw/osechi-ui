import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { closeSync, mkdirSync, openSync, readFileSync, rmSync, writeSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { stripVTControlCharacters } from "node:util";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { answeringUrl, supervisor, whatItPrinted } from "#/tests/support/server-process.ts";

const serversDirectory = join(repositoryRoot, ".app-servers");
const serverName = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const stopLimit = 10_000;
const pollInterval = 100;
const noSuchProcess = 1;
const alreadyThere = "EEXIST";
const absent = "ENOENT";
const usage =
  "Usage: node scripts/app-server.ts start <name> <command…> | node scripts/app-server.ts stop <name>";

class Refusal extends Error {}

function fail(message: string): never {
  throw new Refusal(message);
}

function serverNamed(name: string | undefined): string {
  if (name === undefined || !serverName.test(name)) fail(usage);
  return name;
}

function pidfileOf(name: string): string {
  return join(serversDirectory, `${name}.pid`);
}

function errorCode(error: unknown): unknown {
  return Reflect.get(Object(error), "code");
}

function supervisorIn(name: string, pidfile: string): number | undefined {
  let held: string;
  try {
    held = readFileSync(pidfile, "utf8").trim();
  } catch (error) {
    if (errorCode(error) === absent) return undefined;
    throw error;
  }
  const pid = Number(held);
  if (held === "" || !Number.isInteger(pid) || pid <= 1) {
    fail(`${pidfile} holds no pid: another start may be under way. Remove the file if none is.`);
  }
  let command: string;
  try {
    command = execFileSync("ps", ["-ww", "-o", "args=", "-p", String(pid)], { encoding: "utf8" });
  } catch (error) {
    if (Reflect.get(Object(error), "status") === noSuchProcess) return undefined;
    throw error;
  }
  return command.includes(`${supervisor} --until-signal ${name} `) ? pid : undefined;
}

function claim(name: string, pidfile: string): number {
  try {
    return openSync(pidfile, "wx");
  } catch (error) {
    if (errorCode(error) !== alreadyThere) throw error;
  }
  const lock = `${pidfile}.lock`;
  try {
    closeSync(openSync(lock, "wx"));
  } catch (error) {
    if (errorCode(error) !== alreadyThere) throw error;
    fail(`Another start of ${name} runs at once. Remove ${lock} if none does.`);
  }
  try {
    const running = supervisorIn(name, pidfile);
    if (running !== undefined) {
      fail(
        `${name} already runs under pid ${running}. Stop it: node scripts/app-server.ts stop ${name}`,
      );
    }
    rmSync(pidfile, { force: true });
    return claim(name, pidfile);
  } finally {
    rmSync(lock);
  }
}

async function start(name: string, command: string[]): Promise<void> {
  if (command.length === 0) fail(usage);
  const pidfile = pidfileOf(name);
  mkdirSync(serversDirectory, { recursive: true });
  const claimed = claim(name, pidfile);
  const log = join(serversDirectory, `${name}.log`);
  const output = openSync(log, "w");
  const started = spawn(process.execPath, [supervisor, "--until-signal", name, ...command], {
    detached: true,
    stdio: ["ignore", output, output],
  });
  writeSync(claimed, `${started.pid}\n`);
  closeSync(claimed);
  const printed = () => stripVTControlCharacters(readFileSync(log, "utf8"));
  const exited = () => started.exitCode !== null || started.signalCode !== null;
  const answer = await answeringUrl(printed, exited);
  if ("problem" in answer) {
    if (!exited()) {
      const exit = once(started, "exit");
      started.kill("SIGTERM");
      await exit;
    }
    rmSync(pidfile, { force: true });
    fail(`${name}: ${answer.problem}${whatItPrinted(printed())}`);
  }
  started.unref();
  process.stdout.write(
    `${name} answers at ${answer.url} under pid ${started.pid} and prints to ${log}. Stop it: node scripts/app-server.ts stop ${name}\n`,
  );
}

async function stop(name: string): Promise<void> {
  const pidfile = pidfileOf(name);
  const pid = supervisorIn(name, pidfile);
  if (pid === undefined) {
    process.stdout.write(`No server named ${name} runs.\n`);
    return;
  }
  process.kill(pid, "SIGTERM");
  const deadline = Date.now() + stopLimit;
  while (supervisorIn(name, pidfile) !== undefined) {
    if (Date.now() > deadline) fail(`${name} (pid ${pid}) did not stop within ${stopLimit} ms.`);
    await delay(pollInterval);
  }
  rmSync(pidfile, { force: true });
  process.stdout.write(`${name} (pid ${pid}) stopped with its process group.\n`);
}

const [action, name, ...command] = process.argv.slice(2);
try {
  if (action === "start") await start(serverNamed(name), command);
  else if (action === "stop") await stop(serverNamed(name));
  else fail(usage);
} catch (error) {
  if (!(error instanceof Refusal)) throw error;
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
