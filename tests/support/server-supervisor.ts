import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { stripVTControlCharacters } from "node:util";

const gracePeriod = 5_000;
const groupAlreadyGone = "ESRCH";

if (process.platform === "win32") {
  process.stderr.write(
    "tests/support/server-supervisor.ts stops a server by its POSIX process group, which Windows does not have. Run the tests on Linux or macOS, or in WSL.\n",
  );
  process.exit(1);
}

const given = process.argv.slice(2);
const untilSignal = given[0] === "--until-signal";
const [program, ...args] = untilSignal ? given.slice(2) : given;
const server = spawn(program, args, {
  stdio: ["ignore", untilSignal ? "inherit" : "pipe", untilSignal ? "inherit" : "pipe"],
  detached: true,
});
const logBase = process.env.OSECHI_SERVER_LOG_BASE;

const combinedLog = logBase === undefined ? undefined : `${logBase}.lines.log`;
if (combinedLog !== undefined) {
  mkdirSync(dirname(combinedLog), { recursive: true });
  writeFileSync(combinedLog, "");
}
const unfinished: Record<"stdout" | "stderr", string> = { stdout: "", stderr: "" };

function clean(text: string): string {
  return stripVTControlCharacters(text).replace(/\r$/, "");
}

function writeLines(stream: "stdout" | "stderr", text: string): void {
  if (combinedLog === undefined || text === "") return;
  appendFileSync(combinedLog, `${JSON.stringify({ stream, text })}\n`);
}

function flushLines(stream: "stdout" | "stderr"): void {
  writeLines(stream, clean(unfinished[stream]));
  unfinished[stream] = "";
}

for (const stream of ["stdout", "stderr"] as const) {
  const output = server[stream];
  if (output === null) continue;
  const log = logBase === undefined ? undefined : `${logBase}.${stream}.log`;
  if (log !== undefined) {
    mkdirSync(dirname(log), { recursive: true });
    writeFileSync(log, "");
  }
  output.on("data", (chunk: Buffer) => {
    process[stream].write(chunk);
    if (log !== undefined) appendFileSync(log, chunk);
    const pieces = `${unfinished[stream]}${chunk.toString("utf8")}`.split("\n");
    unfinished[stream] = pieces.pop() ?? "";
    for (const piece of pieces) writeLines(stream, clean(piece));
  });
}

function signalTheServer(signal: NodeJS.Signals): void {
  try {
    process.kill(-Number(server.pid), signal);
  } catch (error) {
    if (Reflect.get(Object(error), "code") !== groupAlreadyGone) throw error;
  }
}

let stopping = false;

function stop(): void {
  if (stopping) return;
  stopping = true;
  signalTheServer("SIGTERM");
  setTimeout(() => {
    signalTheServer("SIGKILL");
    process.exit(1);
  }, gracePeriod);
}

if (!untilSignal && process.env.OSECHI_SERVER_IGNORE_STDIN !== "1") {
  process.stdin.on("end", stop);
  process.stdin.resume();
}
for (const signal of ["SIGINT", "SIGHUP", "SIGTERM"] as const) process.on(signal, stop);
server.on("exit", (code) => {
  flushLines("stdout");
  flushLines("stderr");
  signalTheServer("SIGKILL");
  process.exit(code ?? 1);
});
