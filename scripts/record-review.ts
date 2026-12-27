import { parseArgs } from "node:util";
import {
  type PassedReview,
  recordReview,
  reviewCheckoutRefusals,
} from "#/scripts/review-record.ts";

const usage =
  "usage: record-review.ts comment-sicko | record-review.ts Thermos --fixed <n> --follow-up <n> --dismissed <n>";
const count = /^\d+$/;

function passedIn(args: string[]): PassedReview | undefined {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      fixed: { type: "string" },
      "follow-up": { type: "string" },
      dismissed: { type: "string" },
    },
  });
  const { fixed = "", "follow-up": followUp = "", dismissed = "" } = values;
  const counted = [fixed, followUp, dismissed].every((each) => count.test(each));
  const [review, ...rest] = positionals;
  if (rest.length > 0) return undefined;
  if (review === "comment-sicko" && Object.keys(values).length === 0) return { review };
  if (review !== "Thermos" || !counted) return undefined;
  return {
    review,
    findings: {
      fixed: Number(fixed),
      followUp: Number(followUp),
      dismissed: Number(dismissed),
    },
  };
}

const passed = passedIn(process.argv.slice(2));
if (passed === undefined) {
  process.stderr.write(`${usage}\n`);
  process.exit(2);
}
const refusals = reviewCheckoutRefusals(process.cwd());
if (refusals.length > 0) {
  process.stderr.write(`${refusals.join("\n")}\n`);
  process.exit(1);
}
process.stdout.write(`${recordReview(process.cwd(), passed)}\n`);
