import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { ghApiPages, ghApiText } from "#/scripts/github-api.ts";
import { type Seconds, renderSeconds } from "#/scripts/measure-skill-checks.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const testShard = /^test \(\d+\)$/;
const finishedFile =
  /^(?:\d{4}-\d{2}-\d{2}T\S+Z )? *[✓❯] {1,3}(\S.*?) {2}(\S+\.[jt]sx?) \(\d+ tests?[^)]*\) (\d+)ms/;
const shortFile = 5;
const summaryOfTheRun = /^(?:\d{4}-\d{2}-\d{2}T\S+Z )? *Test Files {2}.*\(\d+\)\s*$/m;

function secondsOfTestLogs(logs: readonly string[]): Seconds {
  const found: Seconds = {};
  for (const line of logs.flatMap((log) => log.split("\n"))) {
    const [, project, file, milliseconds] = finishedFile.exec(stripVTControlCharacters(line)) ?? [];
    if (project === undefined || file === undefined) continue;
    const seconds = Math.round(Number(milliseconds) / 1000);
    if (seconds >= shortFile) (found[project] ??= {})[file] = seconds;
  }
  return found;
}

export function secondsOfWholeLogs(logs: Readonly<Record<string, string>>): Seconds {
  const cut = Object.keys(logs).filter(
    (name) => !summaryOfTheRun.test(stripVTControlCharacters(logs[name] ?? "")),
  );
  if (cut.length > 0)
    throw new Error(
      `The log of ${cut.join(", ")} has no summary of its tests, so it may lack test files.`,
    );
  return secondsOfTestLogs(Object.values(logs));
}

function measured(runId: string): Seconds {
  const pages = ghApiPages(`repos/{owner}/{repo}/actions/runs/${runId}/jobs?per_page=100`) as {
    jobs: { id: number; name: string }[];
  }[];
  const jobs = pages.flatMap((page) => page.jobs).filter(({ name }) => testShard.test(name));
  if (jobs.length === 0) throw new Error(`Run ${runId} has no job that runs the tests.`);
  return secondsOfWholeLogs(
    Object.fromEntries(
      jobs.map(({ id, name }) => [name, ghApiText(`repos/{owner}/{repo}/actions/jobs/${id}/logs`)]),
    ),
  );
}

if (import.meta.main) {
  const runId = process.argv[2];
  if (runId === undefined || !/^\d+$/.test(runId)) {
    console.error("Usage: node scripts/measure-tests.ts <run-id>");
    process.exit(1);
  }
  writeFileSync(
    join(repositoryRoot, "scripts/test-seconds.ts"),
    renderSeconds("testSeconds", measured(runId)),
  );
}
