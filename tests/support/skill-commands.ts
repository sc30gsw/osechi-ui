import { enginesToVerify } from "#/scripts/browser-engines.mjs";
import { e2eSelectionOf } from "#/tests/support/e2e-listing.ts";
import { seedVariable } from "#/tests/support/property-seed.ts";

type Runner = "vitest" | "e2e";
export type TestCommand = { written: string; seed: number | undefined } & (
  | { runner: "vitest"; filters: string[] }
  | { runner: "e2e"; args: string[] }
);
type MutationEntry = { text: string; commands: TestCommand[] };

const word = /"[^"]*"|'[^']*'|\S+/g;
const item = /^(\s*)(?:[-*]|\d+\.)\s+/;
const mutationItem = new RegExp(
  `${item.source}(?:[^:\\n]*?\\s)?[Mm]utation(?: check)?\\b[^:\\n]*:`,
);
export const e2eRunCommand = "vp run e2e run";
const runnerOfCommand: Readonly<Record<string, Runner>> = {
  "vp test": "vitest",
  [e2eRunCommand]: "e2e",
};
const testCommand = new RegExp(
  `\`(?:${seedVariable}=(-?\\d+) )?(${Object.keys(runnerOfCommand).join("|")}) ([^\`]+)\``,
  "g",
);
const vitestOptionsWithAValue = ["--project", "-t", "--testNamePattern"];
const subcommand = "run";

const separator = /(&&|\|\||\||;|&)/;
const quoted = /^(["'])(.*)\1$/s;

export function commandsOf(line: string): string[][] {
  const commands: string[][] = [[]];
  for (const raw of line.match(word) ?? []) {
    const unquoted = quoted.exec(raw);
    if (unquoted !== null) {
      commands.at(-1)?.push(unquoted[2]);
      continue;
    }
    for (const piece of raw.split(separator).filter((each) => each !== "")) {
      if (separator.test(piece)) commands.push([]);
      else commands.at(-1)?.push(piece);
    }
  }
  return commands.filter((command) => command.length > 0);
}

function filtersOf(command: string): string[] {
  const words = commandsOf(command)[0] ?? [];
  return words.filter(
    (each, index) =>
      !(index === 0 && each === subcommand) &&
      !each.startsWith("-") &&
      !vitestOptionsWithAValue.includes(words[index - 1] ?? ""),
  );
}

function entryLines(lines: readonly string[], start: number): string[] {
  const indent = item.exec(lines[start])?.[1].length ?? 0;
  const end = lines.findIndex((line, index) => {
    if (index <= start) return false;
    if (line.trim() === "") return true;
    const leading = /^\s*/.exec(line)?.[0].length ?? 0;
    return leading <= indent;
  });
  return lines.slice(start, end === -1 ? undefined : end);
}

export function mutationEntriesOf(skill: string): MutationEntry[] {
  const lines = skill.split("\n");
  return lines.flatMap((line, start) => {
    if (!mutationItem.test(line)) return [];
    const text = entryLines(lines, start).join("\n");
    const commands = [...text.matchAll(testCommand)].map(
      ([written, seed, command, rest]): TestCommand => {
        const shared = {
          written: written.slice(1, -1),
          seed: seed === undefined ? undefined : Number(seed),
        };
        return runnerOfCommand[command] === "e2e"
          ? { ...shared, runner: "e2e", args: commandsOf(rest)[0] ?? [] }
          : { ...shared, runner: "vitest", filters: filtersOf(rest) };
      },
    );
    return [{ text, commands }];
  });
}

const runsAProperty = /\bassertProperty\(/;
const leadingDotSlash = /^\.\//;
const narrowingFlags = ["--changed", "--sinceLastRun", "--since-last-run"];

function givesFlag(written: string, flags: readonly string[]): string | undefined {
  return flags.find((flag) =>
    written.split(/\s+/).some((word) => word === flag || word.startsWith(`${flag}=`)),
  );
}

type Selection = { files: string[] } | { problem: string };

function selectionOf(
  command: TestCommand,
  runs: string,
  vitestFiles: readonly string[],
): Selection {
  const { written } = command;
  if (command.runner === "e2e") {
    const selection = e2eSelectionOf(command.args, enginesToVerify());
    return "why" in selection ? { problem: `${runs}, ${selection.why}` } : selection;
  }
  const narrowing = givesFlag(written, narrowingFlags);
  if (narrowing !== undefined) {
    return {
      problem: `${runs}, whose ${narrowing} runs only the tests Vitest links to a change. Drop it, so the check runs every test of the files it names.`,
    };
  }
  if (command.filters.length === 0) {
    return {
      problem: `${runs}, which names no file, so it runs every test of its projects. Name the files it runs.`,
    };
  }
  const resolved = command.filters.map((filter) => {
    const sought = filter.replace(leadingDotSlash, "").toLowerCase();
    return vitestFiles.filter((file) => file.toLowerCase().includes(sought));
  });
  const unmatched = command.filters.filter((_, index) => resolved[index].length === 0);
  return unmatched.length === 0
    ? { files: resolved.flat() }
    : {
        problem: `${runs}, whose ${unmatched.join(", ")} is in the path of no Vitest test or story file.`,
      };
}

export function mutationCommandProblems(
  name: string,
  text: string,
  vitestFiles: readonly string[],
  read: (file: string) => string,
): string[] {
  const where = `.agents/skills/${name}/SKILL.md`;
  return mutationEntriesOf(text).flatMap(({ text: entry, commands }) => {
    const named = `the mutation entry "${entry.trim().slice(0, 60)}…"`;
    if (commands.length === 0) {
      return [
        `${where}: ${named} gives no \`vp test <files>\` or \`${e2eRunCommand} <files>\` command. Write the command it runs.`,
      ];
    }
    return commands.flatMap((command) => {
      const { written, seed } = command;
      const selectedOrProblem = selectionOf(
        command,
        `${where}: ${named} runs \`${written}\``,
        vitestFiles,
      );
      if ("problem" in selectedOrProblem) return [selectedOrProblem.problem];
      const property = selectedOrProblem.files.some((file) => runsAProperty.test(read(file)));
      if (property && seed === undefined) {
        return [
          `${where}: ${named} runs \`${written}\`, which runs a generated property, with no \`${seedVariable}=<n>\`. Run it once without the variable, then write the command with a seed it failed with, so the check cannot pass by the luck of the draw.`,
        ];
      }
      if (!property && seed !== undefined) {
        return [
          `${where}: ${named} sets ${seedVariable} on \`${written}\`, which runs no generated property. Drop the variable.`,
        ];
      }
      return [];
    });
  });
}
