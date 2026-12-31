import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { passedOn } from "#/scripts/branch-receipts.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { affectedSkills, askedTextOf, coveredDigestForSkill } from "#/scripts/run-skill-checks.ts";
import { plansOf, shardLoads, shardSecondsTarget } from "#/scripts/skill-check-costs.ts";
import { importChecks } from "#/scripts/skill-checks.ts";
import {
  failureLineOf,
  receiptLineOf,
  shardReceiptOf,
  type Receipt,
} from "#/scripts/skill-receipt.ts";
import { checkSkillNames } from "#/scripts/verification-skills.ts";

export type Leg = { skill: string; shard: number; shards: number; seconds: number };

type Machine = { readonly legs: readonly Leg[]; readonly seconds: number };

export function machinesOf(legs: readonly Leg[]): Machine[] {
  const machines: { legs: Leg[]; seconds: number }[] = [];
  for (const leg of legs) {
    const free = machines.find(({ seconds }) => seconds + leg.seconds <= shardSecondsTarget);
    if (free === undefined) machines.push({ legs: [leg], seconds: leg.seconds });
    else {
      free.legs.push(leg);
      free.seconds += leg.seconds;
    }
  }
  return machines;
}

function matrixOf(machines: readonly Machine[]): string {
  const include = machines.map(({ legs }) => ({
    legs: legs
      .map(({ skill, shard, shards }) => askedTextOf(skill, { index: shard, count: shards }))
      .join(" "),
  }));
  return JSON.stringify({ include });
}

function requestedSkills(requested: string): string[] {
  return [...new Set(requested.split(/[\s,]+/).filter(Boolean))];
}

export async function legsOf(
  root: string,
  requested: string,
  base = "",
  passed: readonly string[] = [],
  besideTests = false,
): Promise<Leg[]> {
  const known = checkSkillNames(root);
  const wanted = requestedSkills(requested);
  const unknown = wanted.filter((skill) => !known.includes(skill));
  if (unknown.length > 0) {
    throw new Error(
      `No check skill named ${unknown.join(", ")}. The check skills are ${known.join(", ")}.`,
    );
  }
  const skills =
    wanted.length > 0
      ? wanted.sort()
      : (base === "" ? known : affectedSkills(root, base)).filter(
          (skill) => !passed.includes(skill),
        );
  const loaded = await Promise.all(
    skills.map(async (skill) => {
      return { skill, checks: await importChecks(root, skill) };
    }),
  );
  return plansOf(loaded, besideTests)
    .flatMap(({ skill, tasks }) =>
      shardLoads(tasks).map((seconds, index, loads) => ({
        skill,
        shard: index + 1,
        shards: loads.length,
        seconds,
      })),
    )
    .sort((a, b) => b.seconds - a.seconds || a.skill.localeCompare(b.skill) || a.shard - b.shard);
}

type Found = [
  skill: string,
  { shards: number; digest: string; needs: readonly string[]; seen: Set<number> },
];

export function mergedReceipts(texts: readonly string[]): { line: string; leftOut: string[] } {
  const found = new Map<Found[0], Found[1]>();
  for (const text of texts) {
    const line = text.trim();
    const receipt = shardReceiptOf(line);
    if (receipt === undefined) throw new Error(`Not a shard receipt line: "${line}".`);
    const { shard, shards, skill, digest, needs } = receipt;
    const entry = found.get(skill) ?? { shards, digest, needs, seen: new Set<number>() };
    if (entry.shards !== shards || entry.digest !== digest) {
      throw new Error(`${skill} has shard receipts of different runs: "${line}".`);
    }
    if (entry.seen.has(shard)) throw new Error(`${skill} has two receipts for shard ${shard}.`);
    entry.seen.add(shard);
    found.set(skill, entry);
  }
  if (found.size === 0) throw new Error("No receipt to merge.");
  const everyShardPassed = (skill: string) => {
    const entry = found.get(skill);
    return entry !== undefined && entry.seen.size === entry.shards;
  };
  const lacking = ([skill, { shards, needs, seen }]: Found): string | undefined => {
    if (seen.size < shards) return `${skill} (${seen.size} of ${shards} shards passed)`;
    const failed = needs.filter((need) => !everyShardPassed(need));
    return failed.length === 0
      ? undefined
      : `${skill} (it shares a run with ${failed.join(", ")}, which did not pass whole)`;
  };
  const leftOut = [...found].flatMap((entry) => lacking(entry) ?? []);
  const passed = [...found].filter((entry) => lacking(entry) === undefined);
  if (passed.length === 0) throw new Error(`No skill passed whole: ${leftOut.join(", ")}.`);
  const entries = passed.sort(([left], [right]) => left.localeCompare(right));
  return {
    line: receiptLineOf(entries.map(([skill, { digest }]) => ({ skill, digest }))),
    leftOut,
  };
}

function shardLinesIn(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory)
    .sort()
    .flatMap((file) => readFileSync(join(directory, file), "utf8").split("\n").filter(Boolean));
}

function failuresOf(planned: readonly string[], texts: readonly string[]): Receipt[] {
  const receipts = texts.flatMap((text) => shardReceiptOf(text) ?? []);
  return planned
    .filter((skill) => {
      const [first, ...others] = receipts.filter((each) => each.skill === skill);
      return first === undefined || others.length + 1 < first.shards;
    })
    .map((skill) => ({ skill, digest: coveredDigestForSkill(repositoryRoot, skill).digest }));
}

async function main(argv: readonly string[]): Promise<void> {
  const besideTests = argv.includes("--beside-tests");
  const [command, value = "", base = "", branch = ""] = argv.filter(
    (argument) => argument !== "--beside-tests",
  );
  if (command === "plan") {
    const passed =
      value.trim() === "" && base !== "" && branch !== "" ? passedOn(branch, base) : [];
    const legs = await legsOf(repositoryRoot, value, base, passed, besideTests);
    const planned = [...new Set(legs.map(({ skill }) => skill))].sort().join(",");
    console.log(`matrix=${matrixOf(machinesOf(legs))}\ncount=${legs.length}\nplanned=${planned}`);
    return;
  }
  if (command === "merge" && value !== "") {
    const texts = shardLinesIn(value);
    const failures = failuresOf(requestedSkills(base), texts);
    if (failures.length > 0) console.log(failureLineOf(failures));
    const { line, leftOut } = mergedReceipts(texts);
    for (const skill of leftOut) console.error(`No receipt for ${skill}.`);
    console.log(line);
    return;
  }
  console.error(
    "Usage: node scripts/skill-checks-ci.ts plan <skills> [<base ref> [<branch>]] [--beside-tests] | node scripts/skill-checks-ci.ts merge <receipt directory> [<planned skills>]",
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
