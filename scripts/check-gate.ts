import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { field, numberAt, textAt } from "#/scripts/github-api.ts";
import {
  type CheckRunReading,
  type GateInput,
  type StatusReading,
  evaluateGate,
  gateCheckRun,
  referenceCoverage,
  retrying,
} from "#/scripts/gate.ts";

const usage =
  "usage: GITHUB_TOKEN=… GITHUB_REPOSITORY=<owner>/<repo> [GITHUB_API_URL=…] check-gate.ts <head sha>";

const [head, ...extra] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
if (head === undefined || extra.length > 0 || token === undefined || repository === undefined) {
  console.error(usage);
  process.exit(2);
}

const api = process.env.GITHUB_API_URL ?? "https://api.github.com";

const headers = {
  authorization: `Bearer ${token}`,
  "x-github-api-version": "2022-11-28",
};

async function get(path: string): Promise<unknown> {
  const url = `${api}/repos/${repository}/${path}`;
  const response = await fetch(url, {
    headers: { ...headers, accept: "application/vnd.github+json" },
  });
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return response.json();
}

function listOf(value: unknown, key: string): unknown[] {
  const found = field(value, key);
  return Array.isArray(found) ? found : [];
}

function checkRunOf(raw: unknown): CheckRunReading {
  const app = field(field(raw, "app"), "slug");
  const conclusion = field(raw, "conclusion");
  return {
    id: numberAt(raw, "id"),
    name: textAt(raw, "name"),
    status: textAt(raw, "status"),
    conclusion: typeof conclusion === "string" ? conclusion : null,
    app: typeof app === "string" ? app : undefined,
  };
}

function statusOf(raw: unknown): StatusReading {
  const description = field(raw, "description");
  return {
    context: textAt(raw, "context"),
    state: textAt(raw, "state"),
    description: typeof description === "string" ? description : "",
  };
}

async function manifestHash(): Promise<string | undefined> {
  const url = `${api}/repos/${repository}/contents/${referenceCoverage.manifest}?ref=${head}`;
  const response = await fetch(url, {
    headers: { ...headers, accept: "application/vnd.github.raw+json" },
  });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return createHash("sha256")
    .update(Buffer.from(await response.arrayBuffer()))
    .digest("hex");
}

const pageSize = 100;

async function checkRunPages(): Promise<unknown[]> {
  const runs: unknown[] = [];
  for (let page = 1; ; page += 1) {
    const found = listOf(
      await get(`commits/${head}/check-runs?filter=latest&per_page=${pageSize}&page=${page}`),
      "check_runs",
    );
    runs.push(...found);
    if (found.length < pageSize) return runs;
  }
}

async function read(): Promise<GateInput> {
  const required = referenceCoverage.required;
  const [runs, combined, hash] = await Promise.all([
    checkRunPages(),
    required ? get(`commits/${head}/status?per_page=${pageSize}`) : undefined,
    required ? manifestHash() : undefined,
  ]);
  return {
    head: head ?? "",
    checkRuns: runs.map(checkRunOf),
    statuses: listOf(combined, "statuses").map(statusOf),
    manifestHash: hash,
    referenceRequired: required,
  };
}

async function post(body: unknown): Promise<void> {
  const url = `${api}/repos/${repository}/check-runs`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      ...headers,
      accept: "application/vnd.github+json",
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`POST ${url} answered ${response.status}`);
}

const reading = evaluateGate(await retrying(read, sleep));
const checkRun = gateCheckRun(head, reading);
for (const line of reading.lines) console.log(line);
await retrying(() => post(checkRun), sleep);
console.log(`gate: ${reading.verdict} for ${head}, posted as ${checkRun.status}.`);
