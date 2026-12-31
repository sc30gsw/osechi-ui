import { parseArgs } from "node:util";
import { owedAt, unprinted } from "#/scripts/branch-receipts.ts";
import { failureProblemOf, notRunNoteOf } from "#/scripts/receipts-fresh.ts";
import { receiptLineOf } from "#/scripts/skill-receipt.ts";

const usage =
  "usage: check-receipts-fresh.ts --base <commit> --head <commit> --branch <name> [--print]";

function main(): number {
  const { values } = parseArgs({
    strict: false,
    options: {
      base: { type: "string" },
      head: { type: "string" },
      branch: { type: "string" },
      print: { type: "boolean" },
    },
  });
  const { base, head, branch } = values;
  const print = values.print === true;
  if (typeof base !== "string" || typeof head !== "string" || typeof branch !== "string") {
    console.error(usage);
    return 2;
  }
  try {
    const owed = owedAt(base, head);
    if (owed.length === 0) {
      const noneOwed = "No check skill's covered tree changed, so no receipt is owed.";
      if (print) console.error(noneOwed);
      else console.log(noneOwed);
      return 0;
    }
    const judgement = unprinted(owed, branch);
    const { left, failed, unreadable } = judgement;
    for (const line of unreadable) console.error(line);
    for (const failure of failed) console.error(failureProblemOf(failure));
    const notRun = notRunNoteOf(judgement, branch);
    if (print) {
      if (notRun !== undefined) console.error(notRun);
      if (left.length > 0) return 1;
      console.log(receiptLineOf(owed));
      return 0;
    }
    if (notRun !== undefined) console.log(`::notice title=Skill checks not run::${notRun}`);
    return failed.length > 0 ? 1 : 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
}

process.exitCode = main();
