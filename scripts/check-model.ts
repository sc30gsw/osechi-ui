import { parseArgs } from "node:util";
import { modelSuffixes } from "#/scripts/formal/chart.ts";
import { reachedIn, reachedOf, unlikeTheChart } from "#/scripts/formal/reached.ts";
import { runTlc, typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";

const usage = `usage: check-model.ts <model>{${modelSuffixes.join(",")}}`;

const { positionals } = parseArgs({ allowPositionals: true });
const [model] = positionals;
if (model === undefined || positionals.length > 1) {
  console.error(usage);
  process.exit(2);
}

const run = await runTlc(model, { keepGraph: true });
const unlike =
  run.graph === undefined || !model.endsWith(typeScriptModelSuffix)
    ? undefined
    : unlikeTheChart(model, reachedIn(run.graph), await reachedOf(model));

console.log(
  run.rule === undefined
    ? `${model} holds every rule: ${run.distinct} distinct states, ${run.generated} generated.`
    : `${model} breaks ${run.rule}.\n${run.output}`,
);
if (unlike !== undefined) console.error(unlike);
process.exitCode = run.rule === undefined && unlike === undefined ? 0 : 1;
