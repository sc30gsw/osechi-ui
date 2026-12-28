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

const { breaks, unchanged, missed, unfinished } = await guardedBy(
  model,
  kernelModules,
  repositoryRoot,
);

const refused = breaks - unchanged - missed.length - unfinished.length;
console.log(
  `${model} refuses ${refused} of the ${breaks} breaks of its kernel. ${unchanged} change no step.`,
);
if (missed.length > 0) {
  console.log(
    `${missed.length} change a step while each rule holds. Add the rule each one breaks:\n  ${missed.join("\n  ")}`,
  );
}
if (unfinished.length > 0) {
  console.log(
    `${unfinished.length} gave no verdict, so nothing is known of them. Run them on an idle machine, or read what the checker says:\n  ${unfinished.join("\n  ")}`,
  );
}
process.exitCode = missed.length + unfinished.length === 0 ? 0 : 1;
