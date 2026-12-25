import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { git } from "#/scripts/git.ts";
import { type PullRequestRecord, recordIn } from "#/scripts/pull-request-check/record.ts";

type Checked = Pick<PullRequestRecord, "head" | "base">;

function placeOf(cwd: string, { head, base }: Checked): string {
  const shared = git(["rev-parse", "--git-common-dir"], { cwd }).trim();
  const name = `${encodeURIComponent(base)}.json`;
  return join(resolve(cwd, shared), "pull-request-check", head, name);
}

export function keep(cwd: string, record: PullRequestRecord): void {
  const place = placeOf(cwd, record);
  mkdirSync(dirname(place), { recursive: true });
  writeFileSync(place, JSON.stringify(record));
}

export function keptFor(cwd: string, checked: Checked): PullRequestRecord | undefined {
  const place = placeOf(cwd, checked);
  return existsSync(place) ? recordIn(readFileSync(place, "utf8")) : undefined;
}
