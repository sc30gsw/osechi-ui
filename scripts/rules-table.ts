export const levels = ["type", "lint", "test", "verification", "prose"] as const;
export type Level = (typeof levels)[number];

declare const ruleIdBrand: unique symbol;
export type RuleId = string & { readonly [ruleIdBrand]: true };

export type Rule = {
  readonly id: RuleId;
  readonly line: number;
  readonly rule: string;
  readonly level: Level;
  readonly enforcedBy: string;
};

type TableLine = { readonly line: number; readonly text: string };

const kebabCaseId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const notOneSpaceAtACellBorder = /(?:[^ ]| {2,})\||\|(?:[^ ]| {2,})/;
const separatorCell = /^-{3,}$/;
const levelSet: ReadonlySet<string> = new Set(levels);

export function ruleTag(id: RuleId): `rule:${string}` {
  return `rule:${id}`;
}

export function tableLinesOf(markdown: string): readonly TableLine[] {
  return markdown
    .split("\n")
    .map((text, index) => ({ line: index + 1, text }))
    .filter(({ text }) => text.startsWith("|"));
}

export function uncompactRowsOf(markdown: string, file: string): string[] {
  return tableLinesOf(markdown)
    .filter(({ text }) => notOneSpaceAtACellBorder.test(text))
    .map(({ line }) => `${file}:${line}`);
}

function splitCells(row: string): string[] | undefined {
  if (!row.startsWith("|") || !row.endsWith("|")) return undefined;
  return row
    .slice(1, -1)
    .split("|")
    .map((cell) => cell.trim());
}

function isSeparatorRow(cells: readonly string[]): boolean {
  return cells.length > 0 && cells.every((cell) => separatorCell.test(cell));
}

function isLevel(value: string): value is Level {
  return levelSet.has(value);
}

export function rulesOf(markdown: string): {
  readonly rules: readonly Rule[];
  readonly problems: readonly string[];
} {
  const lines = tableLinesOf(markdown);
  if (lines.length < 2) {
    return { rules: [], problems: ["AGENTS.md has no rules table."] };
  }
  const [header, separator, ...body] = lines;
  const headerCells = header === undefined ? undefined : splitCells(header.text);
  const separatorCells = separator === undefined ? undefined : splitCells(separator.text);
  if (
    headerCells === undefined ||
    headerCells.length !== 4 ||
    headerCells[0] !== "Id" ||
    headerCells[1] !== "Rule" ||
    headerCells[2] !== "Level" ||
    headerCells[3] !== "Enforced by"
  ) {
    return {
      rules: [],
      problems: [
        `AGENTS.md:${header?.line ?? 1}: header must be \`| Id | Rule | Level | Enforced by |\`.`,
      ],
    };
  }
  if (
    separatorCells === undefined ||
    separatorCells.length !== 4 ||
    !isSeparatorRow(separatorCells)
  ) {
    return {
      rules: [],
      problems: [`AGENTS.md:${separator?.line ?? 2}: separator row must have 4 \`---\` cells.`],
    };
  }

  const rules: Rule[] = [];
  const problems: string[] = [];
  const seen = new Map<string, number>();

  for (const { line, text } of body) {
    const cells = splitCells(text);
    if (cells === undefined || cells.length !== 4) {
      problems.push(
        `AGENTS.md:${line}: expected 4 cells (\`| Id | Rule | Level | Enforced by |\`), got ${cells?.length ?? 0}.`,
      );
      continue;
    }
    const [rawId = "", rule = "", rawLevel = "", enforcedBy = ""] = cells;
    if (!kebabCaseId.test(rawId)) {
      problems.push(
        `AGENTS.md:${line}: invalid rule id "${rawId}" (must be kebab-case, e.g. \`rule-name\`).`,
      );
      continue;
    }
    const previous = seen.get(rawId);
    if (previous !== undefined) {
      problems.push(
        `AGENTS.md:${line}: duplicate rule id \`${rawId}\` (already used on line ${previous}).`,
      );
      continue;
    }
    seen.set(rawId, line);
    if (!isLevel(rawLevel)) {
      problems.push(
        `AGENTS.md:${line} (\`${rawId}\`): invalid level "${rawLevel}" (expected one of ${levels.join(", ")}).`,
      );
      continue;
    }
    if (rule.length === 0) {
      problems.push(`AGENTS.md:${line} (\`${rawId}\`): empty Rule cell.`);
      continue;
    }
    if (enforcedBy.length === 0) {
      problems.push(`AGENTS.md:${line} (\`${rawId}\`): empty Enforced by cell.`);
      continue;
    }
    rules.push({
      id: rawId as RuleId,
      line,
      rule,
      level: rawLevel,
      enforcedBy,
    });
  }

  return { rules, problems };
}
