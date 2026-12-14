import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { receiptLine } from "#/scripts/pull-request-text.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { affectedSkills } from "#/scripts/run-skill-checks.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";

const receiptEntry = /^([a-z0-9-]+) ([0-9a-f]{12})$/;

function requestedSkills(requested: string): string[] {
  return [...new Set(requested.split(/[\s,]+/).filter(Boolean))];
}

export function matrixOf(root: string, requested: string, base = ""): { skill: string[] } {
  const known = checkSkillNames(root);
  const wanted = requestedSkills(requested);
  const unknown = wanted.filter((skill) => !known.includes(skill));
  if (unknown.length > 0) {
    throw new Error(
      `No check skill named ${unknown.join(", ")}. The check skills are ${known.join(", ")}.`,
    );
  }
  if (wanted.length > 0) return { skill: wanted.sort() };
  return { skill: base === "" ? known : affectedSkills(root, base) };
}

export function mergedReceiptLine(texts: readonly string[]): string {
  const digests = new Map<string, string>();
  for (const text of texts) {
    const line = text.trim();
    if (!line.startsWith(receiptLine)) throw new Error(`Not a receipt line: "${line}".`);
    for (const entry of line.slice(receiptLine.length).split(",")) {
      const match = receiptEntry.exec(entry.trim());
      if (match === null) throw new Error(`Not a receipt entry: "${entry.trim()}".`);
      const [, skill, digest] = match;
      if (digests.get(skill) !== undefined && digests.get(skill) !== digest) {
        throw new Error(`${skill} has two digests, ${digests.get(skill)} and ${digest}.`);
      }
      digests.set(skill, digest);
    }
  }
  if (digests.size === 0) throw new Error("No receipt to merge.");
  const entries = [...digests].sort(([left], [right]) => left.localeCompare(right));
  return `${receiptLine}${entries.map(([skill, digest]) => `${skill} ${digest}`).join(", ")}`;
}

function main(argv: readonly string[]): void {
  const [command, value = "", base = ""] = argv;
  if (command === "plan") {
    const matrix = matrixOf(repositoryRoot, value, base);
    console.log(`matrix=${JSON.stringify(matrix)}\ncount=${matrix.skill.length}`);
    return;
  }
  if (command === "merge" && value !== "") {
    const texts = readdirSync(value)
      .sort()
      .map((file) => readFileSync(join(value, file), "utf8"));
    console.log(mergedReceiptLine(texts));
    return;
  }
  console.error(
    "Usage: node scripts/skill-checks-ci.ts plan <skills> [<base ref>] | node scripts/skill-checks-ci.ts merge <receipt directory>",
  );
  process.exitCode = 1;
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename);
if (isEntrypoint) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
