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
    .split(/\r?\n/)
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

function isExpectedHeader(cells: readonly string[] | undefined): boolean {
  return (
    cells !== undefined &&
    cells.length === 4 &&
    cells[0] === "Id" &&
    cells[1] === "Rule" &&
    cells[2] === "Level" &&
    cells[3] === "Enforced by"
  );
}

function headerProblem(header: TableLine, separator: TableLine): string | undefined {
  if (!isExpectedHeader(splitCells(header.text))) {
    return `AGENTS.md:${header.line}: header must be \`| Id | Rule | Level | Enforced by |\`.`;
  }
  const separatorCells = splitCells(separator.text);
  if (
    separatorCells === undefined ||
    separatorCells.length !== 4 ||
    !isSeparatorRow(separatorCells)
  ) {
    return `AGENTS.md:${separator.line}: separator row must have 4 \`---\` cells.`;
  }
  return undefined;
}

function parseRuleRow(
  { line, text }: TableLine,
  seen: Map<string, number>,
): { readonly rule?: Rule; readonly problem?: string } {
  const cells = splitCells(text);
  if (cells === undefined || cells.length !== 4) {
    return {
      problem: `AGENTS.md:${line}: expected 4 cells (\`| Id | Rule | Level | Enforced by |\`), got ${cells?.length ?? 0}.`,
    };
  }
  const [rawId = "", rule = "", rawLevel = "", enforcedBy = ""] = cells;
  if (!kebabCaseId.test(rawId)) {
    return {
      problem: `AGENTS.md:${line}: invalid rule id "${rawId}" (must be kebab-case, e.g. \`rule-name\`).`,
    };
  }
  const previous = seen.get(rawId);
  if (previous !== undefined) {
    return {
      problem: `AGENTS.md:${line}: duplicate rule id \`${rawId}\` (already used on line ${previous}).`,
    };
  }
  seen.set(rawId, line);
  if (!isLevel(rawLevel)) {
    return {
      problem: `AGENTS.md:${line} (\`${rawId}\`): invalid level "${rawLevel}" (expected one of ${levels.join(", ")}).`,
    };
  }
  if (rule.length === 0) {
    return { problem: `AGENTS.md:${line} (\`${rawId}\`): empty Rule cell.` };
  }
  if (enforcedBy.length === 0) {
    return { problem: `AGENTS.md:${line} (\`${rawId}\`): empty Enforced by cell.` };
  }
  return {
    rule: { id: rawId as RuleId, line, rule, level: rawLevel, enforcedBy },
  };
}

export function rulesOf(markdown: string): {
  readonly rules: readonly Rule[];
  readonly problems: readonly string[];
} {
  const lines = tableLinesOf(markdown);
  const [header, separator, ...body] = lines;
  if (header === undefined || separator === undefined) {
    return { rules: [], problems: ["AGENTS.md has no rules table."] };
  }
  const badHeader = headerProblem(header, separator);
  if (badHeader !== undefined) {
    return { rules: [], problems: [badHeader] };
  }

  const rules: Rule[] = [];
  const problems: string[] = [];
  const seen = new Map<string, number>();

  for (const row of body) {
    const parsed = parseRuleRow(row, seen);
    if (parsed.problem !== undefined) problems.push(parsed.problem);
    if (parsed.rule !== undefined) rules.push(parsed.rule);
  }

  return { rules, problems };
}
