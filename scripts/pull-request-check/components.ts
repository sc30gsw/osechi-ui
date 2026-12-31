import { basename, extname, posix } from "node:path";

type ComponentReads = {
  readonly components: ReadonlyMap<string, string>;
  readonly playedByComponent: readonly string[];
  readonly cases: readonly string[];
  readonly textOf: (file: string) => string;
  readonly closureOf: (file: string) => ReadonlySet<string>;
  readonly closureWithTypesOf: (file: string) => ReadonlySet<string>;
  readonly besideTheCases: (test: string) => ReadonlySet<string>;
};

const playsAShareOfTheComponents =
  /^import (?:[^;]* from "[^"]*\/reached-components\.ts"|\{ playTheComponentsOf \} from "[^"]*");/m;
export const scenes = "apps/configurator/scenes";
export const caseFiles: readonly string[] = [
  "packages/core/tests/fixtures/*.ts",
  "packages/core/spec/registry/*.ts",
  `${scenes}/*.tsx`,
  "apps/configurator/tests/support/initials/*.ts",
];
const tables = /^(?:tests\/support\/contrast-exceptions(?:\.ts$|\/)|packages\/core\/spec\/gaps\/)/;
const source = /^packages\/[^/]+\/src\//;
const componentName = /\b[A-Z]\w*(?:\.[A-Z]\w*)*\b/g;

export function isCase(file: string): boolean {
  return caseFiles.some((pattern) => posix.matchesGlob(file, pattern));
}

export function isPlayedByComponent(text: string): boolean {
  return playsAShareOfTheComponents.test(text);
}

export function unreachedComponents(
  {
    components,
    playedByComponent,
    cases,
    textOf,
    closureOf,
    closureWithTypesOf,
    besideTheCases,
  }: ComponentReads,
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
  const shared = playedByComponent.map(besideTheCases);
  if (
    !changed.every(isExplained) ||
    shared.some(
      (files) =>
        holdsAChange(files) ||
        namesAReached([...files].filter((file) => !playedByComponent.includes(file))),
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
