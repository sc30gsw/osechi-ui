import { field } from "#/scripts/github-api.ts";
import type { SkillCoverage } from "#/scripts/skill-coverage.ts";
import {
  failuresOfFailureLine,
  receiptsOfReceiptLine,
  type Receipt,
} from "#/scripts/skill-receipt.ts";
import { verificationSkillPrefix } from "#/scripts/verification-skills.ts";

export const skillChecksWorkflow = "skill-checks.yml";
export const askForSkillChecks = "Skill-Checks: run";
const receiptsJob = "receipts";
export const receiptsFreshWorkflow = "receipts-fresh.yml";

export function owedOf(coverage: readonly SkillCoverage[]): Receipt[] {
  return coverage
    .filter(({ base, head }) => base !== head)
    .map(({ skill, head }) => ({ skill, digest: head }));
}

export function receiptsInLog(log: string): Receipt[] {
  return log.split("\n").flatMap(receiptsOfReceiptLine);
}

export function failuresInLog(log: string): Receipt[] {
  return log.split("\n").flatMap(failuresOfFailureLine);
}

export function stillOwed(owed: readonly Receipt[], found: readonly Receipt[]): Receipt[] {
  return owed.filter(
    ({ skill, digest }) => !found.some((each) => each.skill === skill && each.digest === digest),
  );
}

export type Failure = Receipt & { readonly run: number };

export type Judgement = {
  readonly left: readonly Receipt[];
  readonly failed: readonly Failure[];
  readonly running: readonly number[];
  readonly unreadable: readonly string[];
};

export function failureProblemOf({ skill, digest, run }: Failure): string {
  return `${skill} failed its skill checks at ${digest} in run ${run} of ${skillChecksWorkflow}. Read the failed shard of that run. Fix what it found, and end the fix commit's message with a ${askForSkillChecks} line. When the run failed for a cause outside this branch, run its failed jobs again.`;
}

export function notRunNoteOf(
  { left, failed, running, unreadable }: Judgement,
  branch: string,
): string | undefined {
  const notRun = left.filter(({ skill }) => !failed.some((each) => each.skill === skill));
  if (notRun.length === 0) return undefined;
  const names = notRun.map(({ skill, digest }) => `${skill} (receipt at ${digest})`).join(", ");
  const next =
    running.length > 0
      ? `Run ${running.join(", ")} on ${branch} has not ended. This check runs again when that run has its results.`
      : `To run them, end the message of the commit you push with a ${askForSkillChecks} line, as step 3 of open-pull-request says. The daily run on main checks every skill.`;
  const count = unreadable.length;
  const unread =
    count === 0
      ? ""
      : ` ${count} run${count === 1 ? "" : "s"} could not be read, so a result may be missing here.`;
  return `The skill checks of this code have not run, or no result of them was found, for ${names}. A result of older code does not count. ${next}${unread}`;
}

export type Run = {
  readonly id: number;
  readonly title: unknown;
  readonly status: unknown;
  readonly conclusion: unknown;
};

export function runsIn(answer: unknown): Run[] {
  const list = field(answer, "workflow_runs");
  if (!Array.isArray(list)) return [];
  return list.flatMap((each) => {
    const id = field(each, "id");
    if (typeof id !== "number") return [];
    return [
      {
        id,
        title: field(each, "display_title"),
        status: field(each, "status"),
        conclusion: field(each, "conclusion"),
      },
    ];
  });
}

export function runTitleStartOf(ref: string): string {
  return `Skill checks for ${ref}: `;
}

export function checksBranch({ title }: Run, branch: string): boolean {
  return typeof title === "string" && title.startsWith(runTitleStartOf(branch));
}

function mayCheck({ title }: Run, skill: string, branch: string): boolean {
  const named = String(title)
    .slice(runTitleStartOf(branch).length)
    .split(/[\s,]+/)
    .filter((word) => word.startsWith(verificationSkillPrefix));
  return named.length === 0 || named.includes(skill);
}

export function notBeingChecked(
  failed: readonly Failure[],
  running: readonly Run[],
  branch: string,
): Failure[] {
  return failed.filter(
    ({ skill, run }) => !running.some((each) => each.id > run && mayCheck(each, skill, branch)),
  );
}

export function endedReceiptsJobOf(
  answer: unknown,
): { readonly id: number; readonly passed: boolean } | "running" | undefined {
  const list = field(answer, "jobs");
  if (!Array.isArray(list)) return undefined;
  const job = list.find((each) => field(each, "name") === receiptsJob);
  const id = field(job, "id");
  const conclusion = field(job, "conclusion");
  if (typeof id === "number" && (conclusion === "success" || conclusion === "failure"))
    return { id, passed: conclusion === "success" };
  if (typeof conclusion === "string") return undefined;
  const hasNotEnded = (each: unknown) => typeof field(each, "conclusion") !== "string";
  return list.some(hasNotEnded) ? "running" : undefined;
}
