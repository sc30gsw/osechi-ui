import { parseArgs } from "node:util";
import { recordReview, reviewCheckoutRefusals, reviewNames } from "#/scripts/review-record.ts";

const usage =
  "usage: record-review.ts comment-sicko | record-review.ts Thermos --fixed <n> --follow-up <n> --dismissed <n>";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    fixed: { type: "string" },
    "follow-up": { type: "string" },
    dismissed: { type: "string" },
  },
});
const review = reviewNames.find((name) => name === positionals[0]);
const counts = [values.fixed, values["follow-up"], values.dismissed];
const asked =
  review === "Thermos"
    ? counts.every((count) => count !== undefined && /^\d+$/.test(count))
    : counts.every((count) => count === undefined);

if (review === undefined || positionals.length !== 1 || !asked) {
  process.stderr.write(`${usage}\n`);
  process.exit(2);
}
const refusals = reviewCheckoutRefusals(process.cwd());
if (refusals.length > 0) {
  process.stderr.write(`${refusals.join("\n")}\n`);
  process.exit(1);
}
const [fixed, followUp, dismissed] = counts;
const judged =
  review === "Thermos" ? ` (fixed ${fixed}, follow-up ${followUp}, dismissed ${dismissed})` : "";
process.stdout.write(`${recordReview(process.cwd(), review, judged)}\n`);
