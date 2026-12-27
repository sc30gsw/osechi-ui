import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { git, gitRun } from "#/scripts/git.ts";
import { recordsOfStoryFile } from "#/scripts/repository.ts";
import type { CheckId } from "#/scripts/pull-request-check/plan.ts";
import { type PullRequestRecord, recordIn } from "#/scripts/pull-request-check/record.ts";

type Checked = Pick<PullRequestRecord, "head" | "base">;

export type PassedFiles = Partial<Record<CheckId, readonly string[]>>;
export type Earlier = { readonly head: string; readonly passed: PassedFiles };

const commitsLookedBack = 200;

function folderOf(cwd: string): string {
  const shared = git(["rev-parse", "--git-common-dir"], { cwd }).trim();
  return join(resolve(cwd, shared), "pull-request-check");
}

function placeOf(cwd: string, { head, base }: Checked): string {
  return join(folderOf(cwd), head, `${encodeURIComponent(base)}.json`);
}

function placeOfPassed(cwd: string, head: string): string {
  return join(folderOf(cwd), head, "passed", "files.json");
}

export function storyRecordsOf(cwd: string, head: string): string {
  return join(folderOf(cwd), head, "passed", "stories");
}

export function keepOnlyStoryRecords(
  cwd: string,
  { from, to }: { readonly from: string; readonly to: string },
  stories: readonly string[],
): string[] {
  const [before, now] = [storyRecordsOf(cwd, from), storyRecordsOf(cwd, to)];
  const recorded = stories.filter((file) => existsSync(recordsOfStoryFile(before, file)));
  if (before === now) {
    const kept = new Set(recorded.map((file) => recordsOfStoryFile(now, file)));
    for (const name of existsSync(now) ? readdirSync(now) : [])
      if (!kept.has(join(now, name))) rmSync(join(now, name), { recursive: true });
    return recorded;
  }
  rmSync(now, { recursive: true, force: true });
  for (const file of recorded)
    cpSync(recordsOfStoryFile(before, file), recordsOfStoryFile(now, file), { recursive: true });
  return recorded;
}

function write(place: string, value: object): void {
  mkdirSync(dirname(place), { recursive: true });
  writeFileSync(place, JSON.stringify(value));
}

export function keep(cwd: string, record: PullRequestRecord): void {
  write(placeOf(cwd, record), record);
}

export function keepPassed(cwd: string, head: string, passed: PassedFiles): void {
  write(placeOfPassed(cwd, head), passed);
}

function isPassedFiles(value: unknown): value is PassedFiles {
  return (
    typeof value === "object" &&
    value !== null &&
    Object.values(value).every(
      (files) => Array.isArray(files) && files.every((file) => typeof file === "string"),
    )
  );
}

function passedIn(place: string): PassedFiles | undefined {
  if (!existsSync(place)) return undefined;
  try {
    const value: unknown = JSON.parse(readFileSync(place, "utf8"));
    return isPassedFiles(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function lastPassed(cwd: string): Earlier | undefined {
  const { stdout } = gitRun(["rev-list", `--max-count=${commitsLookedBack}`, "HEAD"], { cwd });
  for (const head of stdout.split("\n").filter(Boolean)) {
    const passed = passedIn(placeOfPassed(cwd, head));
    if (passed !== undefined) return { head, passed };
  }
  return undefined;
}

export function keptFor(cwd: string, checked: Checked): PullRequestRecord | undefined {
  const place = placeOf(cwd, checked);
  return existsSync(place) ? recordIn(readFileSync(place, "utf8")) : undefined;
}
