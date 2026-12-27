type Position = { readonly line: number; readonly column: number };

type Mutant = {
  readonly status: string;
  readonly replacement: string;
  readonly location: { readonly start: Position; readonly end: Position };
};

export type MutationReport = {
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

export function survivorsIn({ files }: MutationReport): string[] {
  return Object.entries(files)
    .flatMap(([file, { source, mutants }]) => {
      const lines = source.split("\n");
      return mutants
        .filter(({ status }) => missedByTheTests.has(status))
        .map(({ location, replacement }) => {
          const line = (lines[location.start.line - 1] ?? "").trim();
          return `${file}: ${line} | ${original(lines, location)} => ${firstLine(replacement)}`;
        });
    })
    .toSorted();
}

export function addedTo(known: readonly string[], found: readonly string[]): string[] {
  const left = [...known];
  return found.filter((survivor) => {
    const at = left.indexOf(survivor);
    if (at !== -1) left.splice(at, 1);
    return at === -1;
  });
}
