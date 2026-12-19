import { createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { field, textAt } from "#/scripts/github-api.ts";
import {
  type GateInput,
  type StatusReading,
  referenceCoverage,
  waitForGate,
} from "#/scripts/gate.ts";

const usage =
  "usage: GITHUB_TOKEN=… GITHUB_REPOSITORY=<owner>/<repo> [GITHUB_API_URL=…] NEEDS=<toJSON(needs)> check-gate.ts <pull request number> <head sha>";

const [pullRequest, head, ...extra] = process.argv.slice(2);
const token = process.env.GITHUB_TOKEN;
const repository = process.env.GITHUB_REPOSITORY;
const needsJson = process.env.NEEDS;
if (
  pullRequest === undefined ||
  head === undefined ||
  extra.length > 0 ||
  token === undefined ||
  repository === undefined ||
  needsJson === undefined
) {
  console.error(usage);
  process.exit(2);
}

function needsOf(json: string): Record<string, string> {
  const parsed: unknown = JSON.parse(json);
  const results: Record<string, string> = {};
  if (typeof parsed === "object" && parsed !== null) {
    for (const name of Object.keys(parsed)) results[name] = textAt(field(parsed, name), "result");
  }
  return results;
}

let needs: Record<string, string>;
try {
  needs = needsOf(needsJson);
} catch (error) {
  console.error(
    `NEEDS is not toJSON(needs): ${error instanceof Error ? error.message : String(error)}`,
  );
  process.exit(2);
}

const cache = new Map<string, { etag: string; body: unknown }>();

const api = process.env.GITHUB_API_URL ?? "https://api.github.com";

async function get(path: string): Promise<unknown> {
  const url = `${api}/repos/${repository}/${path}`;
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

function listOf(value: unknown, key: string): unknown[] {
  const found = field(value, key);
  return Array.isArray(found) ? found : [];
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
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github.raw+json",
      "x-github-api-version": "2022-11-28",
    },
  });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
  return createHash("sha256")
    .update(Buffer.from(await response.arrayBuffer()))
    .digest("hex");
}

const pageSize = 100;

async function read(): Promise<GateInput | "superseded"> {
  const required = referenceCoverage.required;
  if (required) {
    const pull = await get(`pulls/${pullRequest}`);
    if (field(field(pull, "head"), "sha") !== head) return "superseded";
  }
  const [combined, hash] = await Promise.all([
    required ? get(`commits/${head}/status?per_page=${pageSize}`) : undefined,
    required ? manifestHash() : undefined,
  ]);
  return {
    head: head ?? "",
    needs,
    statuses: listOf(combined, "statuses").map(statusOf),
    manifestHash: hash,
    referenceRequired: required,
  };
}

const reading = await waitForGate({ read, sleep, now: Date.now });
for (const line of reading.lines) console.log(line);
console.log(
  reading.verdict === "pass" ? `gate: every gated check passed on ${head}.` : "gate: red.",
);
process.exit(reading.verdict === "pass" ? 0 : 1);
