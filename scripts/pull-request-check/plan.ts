import { storySpec } from "#/scripts/fails-first.ts";

export type CheckId =
  | "static"
  | "fix proofs"
  | "rules"
  | "structure"
  | "changed tests"
  | "changed e2e"
  | "related tests"
  | "story spec"
  | "shared code";

export type Check = {
  readonly id: CheckId;
  readonly files: readonly string[];
  readonly unreachedComponents?: readonly string[];
};

export type Facts = {
  readonly changed: readonly string[];
  readonly readByEveryTest: readonly string[];
  readonly readByEveryStory: readonly string[];
  readonly vitest: ReadonlyMap<string, ReadonlySet<string>>;
  readonly e2e: readonly string[];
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
const drawsEveryStory = /^apps\/(?:storybook\/(?!tests\/)|configurator\/scenes\/)/;
const isStory = (file: string) => file.endsWith(".stories.tsx");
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

export const narrowed: ReadonlySet<string> = new Set<CheckId>([
  "changed tests",
  "changed e2e",
  "related tests",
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
  const playsEveryStory =
    tests.includes(storySpec) &&
    (isChanged(storySpec) || readsAChange(storySpec) || reachesEveryStory(facts));
  const withFiles: readonly Check[] = [
    { id: "rules", files: tests.filter((file) => rulesTest.test(file)) },
    { id: "structure", files: tests.filter((file) => structureTest.test(file)) },
    {
      id: "changed tests",
      files: tests.filter((file) => isChanged(file) && !readsEveryFile(file) && file !== storySpec),
    },
    { id: "changed e2e", files: e2e.filter(isChanged).toSorted() },
    {
      id: "related tests",
      files: tests.filter(
        (file) =>
          !isChanged(file) &&
          !readsEveryFile(file) &&
          file !== storySpec &&
          !(playsEveryStory && isStory(file)) &&
          readsAChange(file),
      ),
    },
    { id: "story spec", files: playsEveryStory ? [...tests.filter(isStory), storySpec] : [] },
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
