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

export const maxRuleCellLength = 1000;
export const maxEnforcedByCellLength = 600;

const idPattern = "[a-z0-9]+(?:-[a-z0-9]+)*";
const kebabCaseId = new RegExp(`^${idPattern}$`);
const tagPrefix = "rule:";
const quotedTag = new RegExp(`["'\`]${tagPrefix}(${idPattern})["'\`]`, "g");
const separatorCell = /^-{3,}$/;
const levelSet: ReadonlySet<string> = new Set(levels);

export function ruleTag(id: RuleId): `${typeof tagPrefix}${string}` {
  return `${tagPrefix}${id}`;
}

export function ruleTagsIn(line: string): RuleId[] {
  return [...line.matchAll(quotedTag)].map(([, id]) => id as RuleId);
}

export function ruleIdOfRow(line: string): RuleId | undefined {
  const [id] = splitCells(line) ?? [];
  return id !== undefined && kebabCaseId.test(id) ? (id as RuleId) : undefined;
}

function sourceLinesOf(markdown: string): readonly TableLine[] {
  return markdown.split(/\r?\n/).map((text, index) => ({ line: index + 1, text }));
}

export function tableLinesOf(markdown: string): readonly TableLine[] {
  return sourceLinesOf(markdown).filter(({ text }) => text.startsWith("|"));
}

function isEscapedPipe(text: string, index: number): boolean {
  let backslashes = 0;
  for (let position = index - 1; position >= 0 && text[position] === "\\"; position -= 1) {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
}

function unescapedPipeIndexesOf(text: string): readonly number[] {
  const indexes: number[] = [];
  for (let index = 0; index < text.length; index += 1) {
    if (text[index] === "|" && !isEscapedPipe(text, index)) indexes.push(index);
  }
  return indexes;
}

function hasOneSpaceBefore(text: string, index: number): boolean {
  return index === 0 || (text[index - 1] === " " && text[index - 2] !== " ");
}

function hasOneSpaceAfter(text: string, index: number): boolean {
  return index === text.length - 1 || (text[index + 1] === " " && text[index + 2] !== " ");
}

function hasCompactCellBorders(text: string): boolean {
  return unescapedPipeIndexesOf(text).every(
    (index) => hasOneSpaceBefore(text, index) && hasOneSpaceAfter(text, index),
  );
}

export function uncompactRowsOf(markdown: string, file: string): string[] {
  return tableLinesOf(markdown)
    .filter(({ text }) => !hasCompactCellBorders(text))
    .map(({ line }) => `${file}:${line}`);
}

function splitCells(row: string): string[] | undefined {
  if (!row.startsWith("|") || !row.endsWith("|")) return undefined;
  const pipes = unescapedPipeIndexesOf(row);
  if (pipes[0] !== 0 || pipes[pipes.length - 1] !== row.length - 1) return undefined;
  return pipes.slice(0, -1).map((start, index) => row.slice(start + 1, pipes[index + 1]).trim());
}

function contiguousTableLinesOf(markdown: string): {
  readonly table: readonly TableLine[];
  readonly afterTable: readonly TableLine[];
} {
  const lines = sourceLinesOf(markdown);
  const start = lines.findIndex(({ text }) => text.startsWith("|"));
  if (start === -1) return { table: [], afterTable: [] };
  let end = start;
  while (end < lines.length && lines[end]?.text.startsWith("|")) end += 1;
  return {
    table: lines.slice(start, end),
    afterTable: lines.slice(end).filter(({ text }) => text.startsWith("|")),
  };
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
): {
  readonly rule?: Rule;
  readonly problem?: string;
  readonly lengthProblems?: readonly string[];
} {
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
  const tooLong = (name: string, cell: string, limit: number): string | undefined =>
    cell.length > limit
      ? `AGENTS.md:${line} (\`${rawId}\`): the ${name} cell is ${cell.length} characters, over the limit of ${limit}. State what the check guards and what it does not see, and move any other detail into the title of a test tagged \`rule:${rawId}\`.`
      : undefined;
  const lengthProblems = [
    tooLong("Rule", rule, maxRuleCellLength),
    tooLong("Enforced by", enforcedBy, maxEnforcedByCellLength),
  ].filter((problem) => problem !== undefined);
  return {
    rule: { id: rawId as RuleId, line, rule, level: rawLevel, enforcedBy },
    lengthProblems,
  };
}

export function rulesOf(markdown: string): {
  readonly rules: readonly Rule[];
  readonly problems: readonly string[];
} {
  const { table, afterTable } = contiguousTableLinesOf(markdown);
  const [header, separator, ...body] = table;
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
    problems.push(...(parsed.lengthProblems ?? []));
    if (parsed.rule !== undefined) rules.push(parsed.rule);
  }
  for (const row of afterTable) {
    problems.push(`AGENTS.md:${row.line}: rule row is outside the contiguous rules table.`);
    const parsed = parseRuleRow(row, seen);
    if (parsed.problem !== undefined) problems.push(parsed.problem);
    problems.push(...(parsed.lengthProblems ?? []));
  }

  return { rules, problems };
}
