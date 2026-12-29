import { parseArgs } from "node:util";
import { modelSuffixes } from "#/scripts/formal/chart.ts";
import { runTlc } from "#/scripts/formal/tlc.ts";

const usage = `usage: check-model.ts <model>{${modelSuffixes.join(",")}}`;

const { positionals } = parseArgs({ allowPositionals: true });
const [model] = positionals;
if (model === undefined || positionals.length > 1) {
  console.error(usage);
  process.exit(2);
}

const run = await runTlc(model, { keepGraph: true });
const found = run.rule === undefined ? "holds every rule" : `breaks ${run.rule}`;

console.log(
  run.rule === undefined
    ? `${model} ${found}: ${run.distinct} distinct states, ${run.generated} generated.`
    : `${model} ${found}.\n${run.output}`,
);
process.exitCode = run.rule === undefined ? 0 : 1;
