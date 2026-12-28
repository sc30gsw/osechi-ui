import { parseArgs } from "node:util";
import { kernelModules } from "#/scripts/formal-verification.ts";
import { guardedBy } from "#/scripts/formal/model-guards.ts";
import { typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";

const usage = `usage: check-model-guards.ts <model>${typeScriptModelSuffix}`;

const { positionals } = parseArgs({ allowPositionals: true });
const [model] = positionals;
if (positionals.length !== 1 || !model.endsWith(typeScriptModelSuffix)) {
  console.error(usage);
  process.exit(2);
}

const { breaks, unchanged, missed } = await guardedBy(model, kernelModules, repositoryRoot);

console.log(
  missed.length === 0
    ? `${model} refuses each of the ${breaks - unchanged} breaks that change a step. ${unchanged} more change none.`
    : [
        `${model} passes with its kernel broken in ${missed.length} ways that change a step. Add the rule each one breaks:`,
        ...missed.map((each) => `  ${each}`),
      ].join("\n"),
);
process.exitCode = missed.length === 0 ? 0 : 1;
