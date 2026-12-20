import { setTimeout as sleep } from "node:timers/promises";
import { field, githubRest, textAt } from "#/scripts/github-api.ts";
import { readGateInput, referenceCoverage, waitForGate } from "#/scripts/gate.ts";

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

const github = githubRest({ api: process.env.GITHUB_API_URL, token, repository });

const reading = await waitForGate({
  read: () =>
    readGateInput(github, {
      pullRequest,
      head,
      needs,
      required: referenceCoverage.required,
    }),
  sleep,
  now: Date.now,
});
for (const line of reading.lines) console.log(line);
if (reading.verdict !== "pass") console.log("gate: red.");
process.exit(reading.verdict === "pass" ? 0 : 1);
