import { join } from "node:path";
import {
  componentPropsOf,
  libraryComponentProps,
  libraryEntries,
} from "#/scripts/component-props.ts";
import { git, gitRun } from "#/scripts/git.ts";
import { type AddedPart, partsAdded } from "#/scripts/pull-request-parts.ts";
import { repositoryRoot } from "#/scripts/repository.ts";
import { withFilesAs } from "#/scripts/syntax.ts";

const librarySource = /^packages\/[^/]+\/src\/.+\.tsx?$/;

function textAt(commit: string, file: string): string | undefined {
  const { status, stdout } = gitRun(["show", `${commit}:${file}`]);
  return status === 0 ? stdout : undefined;
}

export function partsAddedOver(before: ReadonlyMap<string, string | undefined>): AddedPart[] {
  const existing = new Map(
    [...before].flatMap(([file, text]) => (text === undefined ? [] : [[file, text] as const])),
  );
  const entries = libraryEntries.filter((entry) => !before.has(entry) || existing.has(entry));
  const known = withFilesAs(existing, () => componentPropsOf(entries));
  return partsAdded(known, libraryComponentProps());
}

export function partsAddedSince(base: string, head: string, files: readonly string[]): AddedPart[] {
  const sources = files.filter((file) => librarySource.test(file));
  if (sources.length === 0) return [];
  const start = git(["merge-base", base, head]).trim();
  return partsAddedOver(
    new Map(sources.map((file) => [join(repositoryRoot, file), textAt(start, file)])),
  );
}
