import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { receiptLine } from "#/scripts/pull-request-text.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { affectedSkills } from "#/scripts/run-skill-checks.ts";
import { shardLoads } from "#/scripts/skill-check-costs.ts";
import { importChecks } from "#/scripts/skill-checks.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";

const shardReceipt = /^- Skill checks shard (\d+)\/(\d+): ([a-z0-9-]+) ([0-9a-f]{12})$/;

export type Leg = { skill: string; shard: number; shards: number };

function requestedSkills(requested: string): string[] {
  return [...new Set(requested.split(/[\s,]+/).filter(Boolean))];
}

export async function legsOf(root: string, requested: string, base = ""): Promise<Leg[]> {
  const known = checkSkillNames(root);
  const wanted = requestedSkills(requested);
  const unknown = wanted.filter((skill) => !known.includes(skill));
  if (unknown.length > 0) {
    throw new Error(
      `No check skill named ${unknown.join(", ")}. The check skills are ${known.join(", ")}.`,
    );
  }
  const skills =
    wanted.length > 0 ? wanted.sort() : base === "" ? known : await affectedSkills(root, base);
  const loaded = await Promise.all(
    skills.map(async (skill) => ({
      skill,
      loads: shardLoads(skill, await importChecks(root, skill)),
    })),
  );
  return loaded
    .flatMap(({ skill, loads }) =>
      loads.map((seconds, index) => ({ skill, shard: index + 1, shards: loads.length, seconds })),
    )
    .sort((a, b) => b.seconds - a.seconds || a.skill.localeCompare(b.skill) || a.shard - b.shard)
    .map(({ skill, shard, shards }) => ({ skill, shard, shards }));
}

export function mergedReceiptLine(texts: readonly string[]): string {
  const found = new Map<string, { shards: number; digest: string; seen: Set<number> }>();
  for (const text of texts) {
    const line = text.trim();
    const match = shardReceipt.exec(line);
    if (match === null) throw new Error(`Not a shard receipt line: "${line}".`);
    const shard = Number(match[1]);
    const shards = Number(match[2]);
    const [, , , skill, digest] = match;
    const entry = found.get(skill) ?? { shards, digest, seen: new Set<number>() };
    if (entry.shards !== shards || entry.digest !== digest) {
      throw new Error(`${skill} has shard receipts of different runs: "${line}".`);
    }
    if (entry.seen.has(shard)) throw new Error(`${skill} has two receipts for shard ${shard}.`);
    entry.seen.add(shard);
    found.set(skill, entry);
  }
  if (found.size === 0) throw new Error("No receipt to merge.");
  const incomplete = [...found].filter(([, { shards, seen }]) => seen.size !== shards);
  if (incomplete.length > 0) {
    throw new Error(
      `Shards are missing for ${incomplete.map(([skill, { shards, seen }]) => `${skill} (${seen.size} of ${shards})`).join(", ")}.`,
    );
  }
  const entries = [...found].sort(([left], [right]) => left.localeCompare(right));
  return `${receiptLine}${entries.map(([skill, { digest }]) => `${skill} ${digest}`).join(", ")}`;
}

async function main(argv: readonly string[]): Promise<void> {
  const [command, value = "", base = ""] = argv;
  if (command === "plan") {
    const legs = await legsOf(repositoryRoot, value, base);
    console.log(`matrix=${JSON.stringify({ include: legs })}\ncount=${legs.length}`);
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
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
