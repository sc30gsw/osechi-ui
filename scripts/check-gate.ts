import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import {
  type CheckRunReading,
  type GateInput,
  type StatusReading,
  referenceCoverage,
  waitForGate,
} from "#/scripts/gate.ts";

const usage =
  "usage: GITHUB_TOKEN=… GITHUB_REPOSITORY=<owner>/<repo> [GITHUB_API_URL=…] check-gate.ts <pull request number> <head sha>";

const [pullRequest, head, ...extra] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
if (
  pullRequest === undefined ||
  head === undefined ||
  extra.length > 0 ||
  token === undefined ||
  repository === undefined
) {
  console.error(usage);
  process.exit(2);
}

const cache = new Map<string, { etag: string; body: unknown }>();

async function get(path: string): Promise<unknown> {
  const url = `${process.env.GITHUB_API_URL ?? "https://api.github.com"}/repos/${repository}/${path}`;
  const cached = cache.get(url);
  const response = await fetch(url, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      ...(cached === undefined ? {} : { "if-none-match": cached.etag }),
    },
  });
  if (response.status === 304 && cached !== undefined) return cached.body;
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  const body: unknown = await response.json();
  const etag = response.headers.get("etag");
  if (etag !== null) cache.set(url, { etag, body });
  return body;
}

function member(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

function listOf(value: unknown, key: string): unknown[] {
  const found = member(value, key);
  return Array.isArray(found) ? found : [];
}

function checkRunOf(raw: unknown): CheckRunReading {
  const app = member(member(raw, "app"), "slug");
  const conclusion = member(raw, "conclusion");
  return {
    id: Number(member(raw, "id")),
    name: String(member(raw, "name")),
    status: String(member(raw, "status")),
    conclusion: typeof conclusion === "string" ? conclusion : null,
    app: typeof app === "string" ? app : undefined,
  };
}

function stringOf(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function statusOf(raw: unknown): StatusReading {
  return {
    context: String(member(raw, "context")),
    state: String(member(raw, "state")),
    description: stringOf(member(raw, "description")),
  };
}

function manifestHash(): string | undefined {
  try {
    return createHash("sha256").update(readFileSync(referenceCoverage.manifest)).digest("hex");
  } catch {
    return undefined;
  }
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

async function read(): Promise<GateInput | "superseded"> {
  const pull = await get(`pulls/${pullRequest}`);
  if (member(member(pull, "head"), "sha") !== head) return "superseded";
  const [runs, combined] = await Promise.all([
    checkRunPages(),
    get(`commits/${head}/status?per_page=${pageSize}`),
  ]);
  return {
    head: head ?? "",
    checkRuns: runs.map(checkRunOf),
    statuses: listOf(combined, "statuses").map(statusOf),
    manifestHash: manifestHash(),
    referenceRequired: referenceCoverage.required,
  };
}

const reading = await waitForGate({ read, sleep, now: Date.now });
for (const line of reading.lines) console.log(line);
console.log(
  reading.verdict === "pass" ? `gate: every required check passed on ${head}.` : "gate: red.",
);
process.exit(reading.verdict === "pass" ? 0 : 1);
