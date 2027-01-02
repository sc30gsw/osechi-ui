import { matchesGlob } from "node:path";

type Position = { readonly line: number; readonly column: number };

type Mutant = {
  readonly status: string;
  readonly replacement: string;
  readonly location: { readonly start: Position; readonly end: Position };
};

export type MutationReport = {
  readonly config: { readonly mutate: readonly string[] };
  readonly files: {
    readonly [file: string]: { readonly source: string; readonly mutants: readonly Mutant[] };
  };
};

const missedByTheTests = new Set(["Survived", "NoCoverage"]);

function firstLine(text: string): string {
  const [line = "", ...rest] = text.split("\n");
  return rest.length === 0 ? line : `${line} …`;
}

function original(lines: readonly string[], { start, end }: Mutant["location"]): string {
  const line = lines[start.line - 1] ?? "";
  return start.line === end.line
    ? line.slice(start.column - 1, end.column - 1)
    : `${line.slice(start.column - 1)} …`;
}

function inOrderOfTheFile({ location: a }: Mutant, { location: b }: Mutant): number {
  return (
    a.start.line - b.start.line ||
    a.start.column - b.start.column ||
    a.end.line - b.end.line ||
    a.end.column - b.end.column
  );
}

export function survivorsIn({ files }: Pick<MutationReport, "files">): string[] {
  return Object.entries(files)
    .flatMap(([file, { source, mutants }]) => {
      const lines = source.split("\n");
      const nameOf = ({ location, replacement }: Mutant) => {
        const line = (lines[location.start.line - 1] ?? "").trim();
        return `${file}: ${line} | ${original(lines, location)} => ${firstLine(replacement)}`;
      };
      return [...Map.groupBy(mutants.toSorted(inOrderOfTheFile), nameOf)].flatMap(([name, alike]) =>
        alike
          .map(({ status }, at) => ({
            status,
            name: alike.length === 1 ? name : `${name} (${at + 1} of ${alike.length})`,
          }))
          .filter(({ status }) => missedByTheTests.has(status))
          .map((survivor) => survivor.name),
      );
    })
    .toSorted();
}

export function fileOf(survivor: string): string {
  return survivor.slice(0, survivor.indexOf(": "));
}

export function isMeasuredBy({ config, files }: MutationReport, survivor: string): boolean {
  const file = fileOf(survivor);
  if (file in files) return true;
  return (
    config.mutate.some((pattern) => matchesGlob(file, pattern)) &&
    !config.mutate.some((pattern) => pattern.startsWith("!") && matchesGlob(file, pattern.slice(1)))
  );
}

type Measure = { readonly mutate: readonly string[]; readonly ignoreStatic: boolean };

export function notMeasuredIn(name: string, { mutate, ignoreStatic }: Measure): string[] {
  const files = mutate
    .filter((pattern) => pattern.startsWith("!"))
    .map(
      (pattern) =>
        `${pattern.slice(1)}. No test of packages/${name} sees these files, and this job does not run the tests of other packages yet.`,
    );
  const whileLoading = `changes of packages/${name} that run only while a module loads.`;
  return ignoreStatic ? [...files, whileLoading] : files;
}

const placeAmongAlike = / \(\d+ of (\d+)\)$/;

const withoutPlace = (survivor: string) => survivor.replace(placeAmongAlike, "");
const alikeInFile = (survivor: string) => placeAmongAlike.exec(survivor)?.[1] ?? "1";

export function addedTo(known: readonly string[], found: readonly string[]): string[] {
  return [...Map.groupBy(found, withoutPlace)].flatMap(([name, survivors]) => {
    const listed = known.filter((survivor) => withoutPlace(survivor) === name);
    const [first = ""] = survivors;
    if (listed.some((survivor) => alikeInFile(survivor) === alikeInFile(first))) {
      return survivors.filter((survivor) => !listed.includes(survivor));
    }
    return survivors.length > listed.length ? survivors : [];
  });
}
