import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { tlcRelease } from "#/scripts/formal/tlc.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { actionOf, type Workflow, workflowAt } from "#/tests/support/workflows.ts";

const workflowsRoot = ".github/workflows";
const javaAction = "actions/setup-java";
const runsTlc = ["vp run verify", "vp test", "run-skill-checks.ts", "check-fails-first.ts"];

function javaProblems(
  file: string,
  workflow: Workflow,
): { problems: string[]; versions: string[] } {
  const problems: string[] = [];
  const versions: string[] = [];
  for (const [name, job] of Object.entries(workflow.jobs ?? {})) {
    const steps = job.steps ?? [];
    const firstRun = steps.findIndex((step) =>
      runsTlc.some((script) => step.run?.includes(script)),
    );
    if (firstRun === -1) continue;
    const at = steps.findIndex((step) => actionOf(step) === javaAction);
    const where = `${file} job ${name}`;
    if (at === -1 || at > firstRun) {
      problems.push(`${where} runs TLC without setting up Java first.`);
      continue;
    }
    const given = steps[at]?.with ?? {};
    if (given.distribution !== "temurin") problems.push(`${where} does not set up Temurin.`);
    const version = String(given["java-version"]);
    versions.push(version);
    if (!(Number(version) >= tlcRelease.minimumJava)) {
      problems.push(`${where} sets up Java ${version}, and TLC needs ${tlcRelease.minimumJava}.`);
    }
  }
  return { problems, versions };
}

function workflowFiles(): string[] {
  return readdirSync(join(repositoryRoot, workflowsRoot))
    .filter((name) => name.endsWith(".yml"))
    .sort()
    .map((name) => `${workflowsRoot}/${name}`);
}

test(
  "every job that runs TLC sets up the same Temurin Java, a release TLC runs on, before it runs",
  { tags: ["rule:ci-sets-up-java"] },
  () => {
    const found = workflowFiles().map((file) => javaProblems(file, workflowAt(file)));
    expect(found.flatMap(({ problems }) => problems)).toEqual([]);
    const versions = found.flatMap((result) => result.versions);
    expect(versions.length).toBeGreaterThanOrEqual(3);
    expect(new Set(versions).size).toBe(1);
  },
);

test.for([
  [
    "a job that runs verify with no Java step",
    { jobs: { verify: { steps: [{ run: "vp run verify" }] } } },
    ["f.yml job verify runs TLC without setting up Java first."],
  ],
  [
    "a Java step after the run",
    {
      jobs: {
        verify: {
          steps: [
            { run: "vp run verify" },
            {
              uses: "actions/setup-java@v6",
              with: { distribution: "temurin", "java-version": "25" },
            },
          ],
        },
      },
    },
    ["f.yml job verify runs TLC without setting up Java first."],
  ],
  [
    "a Java older than TLC runs on",
    {
      jobs: {
        verify: {
          steps: [
            {
              uses: "actions/setup-java@v6",
              with: { distribution: "temurin", "java-version": "8" },
            },
            { run: "node scripts/run-skill-checks.ts verify-formal-tabs" },
          ],
        },
      },
    },
    ["f.yml job verify sets up Java 8, and TLC needs 11."],
  ],
  [
    "another distribution",
    {
      jobs: {
        verify: {
          steps: [
            { uses: "actions/setup-java@v6", with: { distribution: "zulu", "java-version": "25" } },
            { run: "node scripts/check-fails-first.ts a b" },
          ],
        },
      },
    },
    ["f.yml job verify does not set up Temurin."],
  ],
] as const)("the Java rule, on %s, reports it", ([, workflow, expected]) => {
  expect(javaProblems("f.yml", workflow as unknown as Workflow).problems).toEqual(expected);
});
