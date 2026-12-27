import { writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { composeBody } from "#/scripts/pull-request-body.ts";
import { recordedReviewLines } from "#/scripts/review-record.ts";

const {
  title,
  body: folder,
  to,
} = parseArgs({
  options: {
    title: { type: "string" },
    body: { type: "string" },
    to: { type: "string" },
  },
}).values;

if (title === undefined || folder === undefined || to === undefined) {
  process.stderr.write(
    "usage: write-pull-request-body.ts --title <title> --body <folder> --to <file>\n",
  );
  process.exit(2);
}
const { body, problems } = await composeBody(title, folder, recordedReviewLines(process.cwd()));
if (problems.length > 0) {
  process.stderr.write(`${problems.join("\n")}\n`);
  process.exit(1);
}
writeFileSync(to, body);
