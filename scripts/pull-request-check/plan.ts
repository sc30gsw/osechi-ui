import { basename } from "node:path";
import { storySpec } from "#/scripts/fails-first.ts";
import { isModelFile } from "#/scripts/formal-verification.ts";
import type { StoriesJudged } from "#/scripts/repository.ts";

export type CheckId =
  | "static"
  | "fix proofs"
  | "rules"
  | "structure"
  | "models"
  | "node tests"
  | "changed stories"
  | "changed tests"
  | "changed e2e"
  | "related tests"
  | "related e2e"
  | "story spec"
  | "shared code";

export type Check = StoriesJudged & {
  readonly id: CheckId;
  readonly files: readonly string[];
};

export type Facts = {
  readonly changed: readonly string[];
  readonly readByEveryTest: readonly string[];
  readonly readByEveryStory: readonly string[];
  readonly storiesAltered: readonly string[];
  readonly unreachedExports: readonly string[];
  readonly declaresSharedProps: ReadonlySet<string>;
  readonly vitest: ReadonlyMap<string, ReadonlySet<string>>;
  readonly e2e: readonly string[];
  readonly modelsReached: readonly string[];
  readonly reachedByBuild: readonly string[];
  readonly parts: ReadonlyMap<string, ReadonlySet<string>>;
};

type Shared = {
  readonly file: string;
  readonly reached: readonly string[];
};

const partsThatMakeAFileShared = 1 / 10;
const rulesTest = /^tests\/rules\//;
const structureTest = /^tests\/(?:repository-conventions|migration|roadmap)\.test\.ts$/;
const drawsEveryStory = /^apps\/storybook\/(?!tests\/)/;
const partOfStorybook = /^(?:apps\/storybook\/|e2e\.storybook\.config\.ts$)/;
const librarySource = /^packages\/[^/]+\/src\//;
const isStory = (file: string) => file.endsWith(".stories.tsx");
const isNodeTest = (file: string) =>
  /^(?:tests|packages)\//.test(file) && !/\.browser\.test\.tsx?$/.test(file);
const storyNameOf = (file: string) => basename(file, ".stories.tsx");
const libraryBrowserTest = /^packages\/.*\.browser\.test\.tsx?$/;

const repeatedOnSource: ReadonlySet<CheckId> = new Set([
  "static",
  "structure",
  "changed tests",
  "changed e2e",
  "shared code",
]);

export const onlyOnSource: CheckId = "shared code";

export function repeatsOnSource({ id }: Check, changed: readonly string[]): boolean {
  return repeatedOnSource.has(id) || (id === "story spec" && changed.includes(storySpec));
}

export const playsStories = (id: CheckId): boolean =>
  id === "changed stories" || id === "story spec";

export const narrowed: ReadonlySet<string> = new Set<CheckId>([
  "node tests",
  "changed stories",
  "changed tests",
  "changed e2e",
  "related tests",
  "related e2e",
  "story spec",
]);

function readsEveryFile(file: string): boolean {
  return rulesTest.test(file) || structureTest.test(file);
}

function packageOf(part: string): string {
  return part.split("/").slice(0, 2).join("/");
}

export function sharedIn({ changed, readByEveryTest, parts }: Facts): Shared[] {
  return changed.flatMap((file) => {
    const reached = [...parts].flatMap(([part, reads]) =>
      readByEveryTest.includes(file) || reads.has(file) ? [part] : [],
    );
    return parts.size > 0 && reached.length >= parts.size * partsThatMakeAFileShared
      ? [{ file, reached }]
      : [];
  });
}

function readsAChangeOf({ changed, reachedByBuild, readByEveryTest, vitest }: Facts) {
  return (file: string) =>
    reachedByBuild.includes(file) ||
    changed.some((path) => readByEveryTest.includes(path) || vitest.get(file)?.has(path));
}

function reachesEveryStory({ changed, readByEveryStory }: Facts): boolean {
  return changed.some(
    (file) => readByEveryStory.includes(file) || (drawsEveryStory.test(file) && !isStory(file)),
  );
}

function playsEveryStory(facts: Facts): boolean {
  const { changed, declaresSharedProps, readByEveryTest, storiesAltered, vitest } = facts;
  const readBySpec = changed.filter(
    (file) => readByEveryTest.includes(file) || vitest.get(storySpec)?.has(file),
  );
  return (
    reachesEveryStory(facts) ||
    changed.some((file) => declaresSharedProps.has(file)) ||
    storiesAltered.length > 0 ||
    readBySpec.some((file) => !librarySource.test(file))
  );
}

function storySpecOf(facts: Facts): Check {
  const { changed, unreachedExports, vitest } = facts;
  const stories = [...vitest.keys()].filter(isStory).sort();
  const readsAChange = readsAChangeOf(facts);
  const id = "story spec";
  if (!vitest.has(storySpec)) return { id, files: [] };
  if (playsEveryStory(facts)) return { id, files: [...stories, storySpec] };
  if (!readsAChange(storySpec) && !changed.some(isStory)) return { id, files: [] };
  const played = stories.filter((file) => changed.includes(file) || readsAChange(file));
  return {
    id,
    files: [...played, storySpec],
    unreachedComponents: unreachedExports,
    playedStories: played,
  };
}

function changedStoriesOf({ changed, vitest }: Facts, { files }: Check): Check {
  const played = files.filter((file) => isStory(file) && changed.includes(file));
  const id = "changed stories";
  if (played.length === 0) return { id, files: [] };
  const others = [...vitest.keys()].filter((file) => isStory(file) && !played.includes(file));
  return {
    id,
    files: [...played, storySpec],
    playedStories: played,
    unreachedComponents: others.map(storyNameOf).toSorted(),
  };
}

function relatedE2e({ changed, e2e, reachedByBuild }: Facts) {
  const reached = e2e.filter((file) => reachedByBuild.includes(file) && !changed.includes(file));
  const editsStorybook = changed.some((file) => partOfStorybook.test(file) && !isStory(file));
  const { here = [], daily = [] } = Object.groupBy(reached.toSorted(), (file) =>
    partOfStorybook.test(file) && !editsStorybook ? "daily" : "here",
  );
  return { here, daily };
}

export const e2eLeftToTheDailyRun = (facts: Facts): readonly string[] => relatedE2e(facts).daily;

export function filesReached(facts: Facts): ReadonlySet<string> {
  const { changed, vitest } = facts;
  const tests = [...vitest.keys()];
  const reached = [
    ...changed,
    ...tests.filter(readsAChangeOf(facts)),
    ...(reachesEveryStory(facts) ? tests.filter(isStory) : []),
  ];
  return new Set([
    ...reached,
    ...(reached.some(isStory) ? [storySpec] : []),
    ...facts.reachedByBuild,
    ...checksFor(facts).flatMap(({ id, files }) => (id === "story spec" ? [] : files)),
  ]);
}

export function checksFor(facts: Facts): readonly Check[] {
  const { changed, vitest, e2e } = facts;
  const tests = [...vitest.keys()].sort();
  const isChanged = (file: string) => changed.includes(file);
  const readsAChange = readsAChangeOf(facts);
  const reachedParts = new Set(sharedIn(facts).flatMap(({ reached }) => reached));
  const reachedByPackage = [...Map.groupBy(reachedParts, packageOf).values()];
  const readsEveryReachedPart = (file: string) =>
    reachedByPackage.some((parts) => parts.every((part) => vitest.get(file)?.has(part)));
  const stories = storySpecOf(facts);
  const related = tests.filter(
    (file) =>
      !isChanged(file) &&
      !readsEveryFile(file) &&
      file !== storySpec &&
      !stories.files.includes(file) &&
      readsAChange(file),
  );
  const planned = tests.filter((file) => isChanged(file) || related.includes(file));
  const modelsRead = planned.flatMap((file) => [...(vitest.get(file) ?? [])].filter(isModelFile));
  const withFiles: readonly Check[] = [
    { id: "rules", files: tests.filter((file) => rulesTest.test(file)) },
    { id: "structure", files: tests.filter((file) => structureTest.test(file)) },
    { id: "models", files: [...new Set([...facts.modelsReached, ...modelsRead])].toSorted() },
    { id: "node tests", files: related.filter(isNodeTest) },
    changedStoriesOf(facts, stories),
    {
      id: "changed tests",
      files: tests.filter((file) => isChanged(file) && !readsEveryFile(file) && file !== storySpec),
    },
    { id: "changed e2e", files: e2e.filter(isChanged).toSorted() },
    { id: "related tests", files: related.filter((file) => !isNodeTest(file)) },
    { id: "related e2e", files: relatedE2e(facts).here },
    stories,
    {
      id: "shared code",
      files: tests.filter(
        (file) => libraryBrowserTest.test(file) && !isChanged(file) && readsEveryReachedPart(file),
      ),
    },
  ];
  return [
    { id: "static", files: [] },
    { id: "fix proofs", files: [] },
    ...withFiles.filter(({ files }) => files.length > 0),
  ];
}
