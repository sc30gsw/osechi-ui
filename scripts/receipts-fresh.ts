import { field } from "#/scripts/github-api.ts";
import { receiptLine, type SkillCoverage } from "#/scripts/pull-request-text.ts";

export type Receipt = { skill: string; digest: string };

export const skillChecksWorkflow = "skill-checks.yml";
const receiptsJob = "receipts";
export const receiptsFreshWorkflow = "receipts-fresh.yml";

const entry = /^(\S+) ([0-9a-f]{12})$/;

export function owedOf(coverage: readonly SkillCoverage[]): Receipt[] {
  return coverage
    .filter(({ base, head }) => base !== head)
    .map(({ skill, head }) => ({ skill, digest: head }));
}

export function receiptsInLog(log: string): Receipt[] {
  return log.split("\n").flatMap((line) => {
    const at = line.indexOf(receiptLine);
    if (at === -1) return [];
    return line
      .slice(at + receiptLine.length)
      .split(",")
      .flatMap((text) => {
        const match = entry.exec(text.trim());
        return match === null ? [] : [{ skill: match[1] ?? "", digest: match[2] ?? "" }];
      });
  });
}

export function stillOwed(owed: readonly Receipt[], found: readonly Receipt[]): Receipt[] {
  return owed.filter(
    ({ skill, digest }) => !found.some((each) => each.skill === skill && each.digest === digest),
  );
}

export function problemOf({ skill, digest }: Receipt, branch: string, unreadable = 0): string {
  return `${skill} owes a skill-check receipt at ${digest}, and no run of ${skillChecksWorkflow} whose ${receiptsJob} job passed printed it, on ${branch} or started by hand. Push the last code commit with a Skill-Checks: run line at the end of its message, or run the workflow by hand for the skill with the branch as its ref input, as step 3 of open-pull-request says.${unreadable === 0 ? "" : ` ${unreadable} run${unreadable === 1 ? "" : "s"} could not be read, so run this job again first: a run that printed the digest may be among them.`}`;
}

export function runIdsOf(
  answer: unknown,
  keep: (conclusion: unknown) => boolean = () => true,
): number[] {
  const list = field(answer, "workflow_runs");
  if (!Array.isArray(list)) return [];
  return list.flatMap((each) => {
    const id = field(each, "id");
    return typeof id === "number" && keep(field(each, "conclusion")) ? [id] : [];
  });
}

export function mayHoldReceipts(conclusion: unknown): boolean {
  return conclusion !== "skipped";
}

export function receiptsJobIdOf(answer: unknown): number | undefined {
  const list = field(answer, "jobs");
  if (!Array.isArray(list)) return undefined;
  const job = list.find(
    (each) => field(each, "name") === receiptsJob && field(each, "conclusion") === "success",
  );
  const id = field(job, "id");
  return typeof id === "number" ? id : undefined;
}
