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
const conclusionsOfAWholeLog: readonly (string | null)[] = ["success", "failure"];

type Job = { id: number; name: string; conclusion: string | null };

export function secondsOfTestLogs(logs: readonly string[]): Seconds {
  const found: Seconds = {};
  for (const line of logs.flatMap((log) => log.split("\n"))) {
    const [, project, file, milliseconds] = finishedFile.exec(stripVTControlCharacters(line)) ?? [];
    if (project === undefined || file === undefined) continue;
    const seconds = Math.round(Number(milliseconds) / 1000);
    if (seconds >= shortFile) (found[project] ??= {})[file] = seconds;
  }
  return found;
}

export function testShardsOf(jobs: readonly Job[]): Job[] {
  const shards = jobs.filter(({ name }) => testShard.test(name));
  if (shards.length === 0) throw new Error("The run has no job that runs the tests.");
  const cut = shards.filter(({ conclusion }) => !conclusionsOfAWholeLog.includes(conclusion));
  if (cut.length > 0)
    throw new Error(
      `The log of ${cut.map(({ name }) => name).join(", ")} may lack test files, because the job did not run to its end.`,
    );
  return shards;
}

function measured(runId: string): Seconds {
  const pages = ghApiPages(`repos/{owner}/{repo}/actions/runs/${runId}/jobs?per_page=100`) as {
    jobs: Job[];
  }[];
  return secondsOfTestLogs(
    testShardsOf(pages.flatMap((page) => page.jobs)).map(({ id }) =>
      ghApiText(`repos/{owner}/{repo}/actions/jobs/${id}/logs`),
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
