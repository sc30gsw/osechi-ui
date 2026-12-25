import { readFileSync } from "node:fs";
import { pushesIn } from "#/scripts/git.ts";
import { source } from "#/scripts/pull-request-check/forge.ts";
import { keptFor } from "#/scripts/pull-request-check/kept.ts";

const cwd = process.cwd();
const pushes = process.argv[2] === source.remote ? pushesIn(readFileSync(0, "utf8")) : [];
for (const { remoteRef, localSha } of pushes) {
  try {
    const opened = source.openOn(cwd, remoteRef.replace(/^refs\/heads\//, ""));
    if (opened === undefined || keptFor(cwd, { head: localSha, base: opened.base }) !== undefined)
      continue;
    console.error(
      `Pull request ${opened.number} on Source: ${localSha.slice(0, 9)} has no record of its checks. Run node scripts/open-checked-pull-request.ts before you call it ready.`,
    );
  } catch (error) {
    console.error(
      `Whether a record is missing is unknown: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
