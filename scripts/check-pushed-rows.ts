import { readFileSync } from "node:fs";
import { gitRun, pushesIn } from "#/scripts/git.ts";
import { rulesOf } from "#/scripts/rules-table.ts";

const tips = [...new Set(pushesIn(readFileSync(0, "utf8")).map(({ localSha }) => localSha))];
const problems = tips.flatMap((tip) => {
  const table = gitRun(["show", `${tip}:AGENTS.md`]);
  return rulesOf(table.status === 0 ? table.stdout : "").problems;
});
for (const problem of problems) console.error(`Refused: ${problem}`);
process.exit(problems.length === 0 ? 0 : 1);
