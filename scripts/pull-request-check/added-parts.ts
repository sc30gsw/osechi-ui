import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  componentPropsOf,
  libraryComponentProps,
  libraryEntries,
} from "#/scripts/component-props.ts";
import { git, gitRun } from "#/scripts/git.ts";
import { composedPackages } from "#/scripts/libraries.ts";
import { type AddedPart, partsAdded } from "#/scripts/pull-request-parts.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { withFilesAs } from "#/scripts/syntax.ts";

const entries = [...libraryEntries, ...composedPackages.map(({ entry }) => entry)];
const librarySource = /^packages\/[^/]+\/src\/.+\.tsx?$/;

function textAt(commit: string, file: string): string | undefined {
  const { status, stdout } = gitRun(["show", `${commit}:${file}`]);
  return status === 0 ? stdout : undefined;
}

type Texts = ReadonlyMap<string, string | undefined>;

function matchesDisk(before: Texts): boolean {
  return [...before].every(([file, text]) =>
    text === undefined
      ? !existsSync(file)
      : existsSync(file) && readFileSync(file, "utf8") === text,
  );
}

function propsWith(before: Texts) {
  const existing = new Map(
    [...before].flatMap(([file, text]) => (text === undefined ? [] : [[file, text] as const])),
  );
  const known = entries.filter((entry) => !before.has(entry) || existing.has(entry));
  return withFilesAs(existing, () => componentPropsOf(known));
}

export function partsAddedOver(starts: readonly Texts[]): AddedPart[] {
  if (starts.some(matchesDisk)) return [];
  const now = libraryComponentProps(entries);
  const [first = [], ...others] = starts.map((before) => partsAdded(propsWith(before), now));
  return first.filter((part) =>
    others.every((added) =>
      added.some(({ component, prop }) => component === part.component && prop === part.prop),
    ),
  );
}

export function partsAddedSince(
  bases: readonly string[],
  head: string,
  files: readonly string[],
): AddedPart[] {
  const sources = files.filter((file) => librarySource.test(file));
  if (sources.length === 0) return [];
  const starts = new Set(bases.map((base) => git(["merge-base", base, head]).trim()));
  return partsAddedOver(
    [...starts].map(
      (start) => new Map(sources.map((file) => [join(repositoryRoot, file), textAt(start, file)])),
    ),
  );
}
