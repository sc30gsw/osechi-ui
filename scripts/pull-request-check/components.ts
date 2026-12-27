import { basename, extname } from "node:path";

const playsEachComponent: readonly string[] = [
  "apps/configurator/tests/configurator.browser.test.tsx",
  "apps/configurator/tests/round-trip.browser.test.tsx",
  "packages/core/tests/component-contract.test.tsx",
  "packages/core/tests/component-spec.browser.test.ts",
  "packages/core/tests/visual-spec.browser.test.ts",
];

type ComponentReads = {
  readonly components: ReadonlyMap<string, string>;
  readonly cases: readonly string[];
  readonly textOf: (file: string) => string;
  readonly closureOf: (file: string) => ReadonlySet<string>;
  readonly closureWithTypesOf: (file: string) => ReadonlySet<string>;
  readonly besideTheCases: (test: string) => ReadonlySet<string>;
};

const casesFolder =
  /^(?:packages\/core\/(?:tests\/fixtures|spec\/registry)|apps\/configurator\/(?:scenes|tests\/support\/initials))\/\w+\.tsx?$/;
const tables = /^(?:tests\/support\/contrast-exceptions\.ts$|packages\/core\/spec\/gaps\/)/;
const source = /^packages\/[^/]+\/src\//;
const componentName = /\b[A-Z]\w*(?:\.[A-Z]\w*)*\b/g;

export function isCase(file: string): boolean {
  return casesFolder.test(file);
}

export function isPlayedByComponent(test: string): boolean {
  return playsEachComponent.includes(test);
}

export function unreachedComponents(
  { components, cases, textOf, closureOf, closureWithTypesOf, besideTheCases }: ComponentReads,
  changed: readonly string[],
): readonly string[] {
  const holdsAChange = (files: ReadonlySet<string>) => changed.some((file) => files.has(file));
  const namesIn = (file: string) =>
    [...textOf(file).matchAll(componentName)].flatMap(([name]) => {
      const parts = name.split(".");
      return parts.map((_, at) => parts.slice(0, at + 1).join(""));
    });
  const closures = [...components].map(([name, file]) => ({
    name,
    reads: closureWithTypesOf(file),
  }));
  const reached = new Set(
    closures.filter(({ reads }) => holdsAChange(reads)).map(({ name }) => name),
  );
  const namesAReached = (files: Iterable<string>) =>
    [...files].some(
      (file) =>
        !source.test(file) && !tables.test(file) && namesIn(file).some((name) => reached.has(name)),
    );
  const isExplained = (file: string) =>
    !source.test(file) || closures.some(({ reads }) => reads.has(file));
  const shared = playsEachComponent.map((test) => ({ test, files: besideTheCases(test) }));
  if (
    !changed.every(isExplained) ||
    shared.some(
      ({ test, files }) =>
        holdsAChange(files) || namesAReached([...files].filter((file) => file !== test)),
    )
  )
    return [];
  const played = new Set([
    ...reached,
    ...cases
      .filter((file) => {
        const reads = closureOf(file);
        return holdsAChange(reads) || namesAReached(reads);
      })
      .flatMap((file) => [basename(file, extname(file)), ...namesIn(file)]),
  ]);
  return [...components.keys()].filter((name) => !played.has(name)).toSorted();
}
