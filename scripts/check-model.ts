import { parseArgs } from "node:util";
import { modelSuffixes } from "#/scripts/formal/chart.ts";
import { reachedIn, reachedOf, unlikeTheChart } from "#/scripts/formal/reached.ts";
import { runTlc, type TlcRun, typeScriptModelSuffix } from "#/scripts/formal/tlc.ts";

const usage = `usage: check-model.ts <model>{${modelSuffixes.join(",")}}`;

async function countsProblemOf(
  { rule, graph }: TlcRun,
  model: string,
): Promise<string | undefined> {
  if (rule !== undefined || !model.endsWith(typeScriptModelSuffix)) return undefined;
  if (graph === undefined) return `${model} gave no state graph, so nothing counted its states.`;
  return unlikeTheChart(model, reachedIn(graph), await reachedOf(model));
}

const { positionals } = parseArgs({ allowPositionals: true });
const [model] = positionals;
if (model === undefined || positionals.length > 1) {
  console.error(usage);
  process.exit(2);
}

const run = await runTlc(model, { keepGraph: true });
const problem = await countsProblemOf(run, model);

console.log(
  run.rule === undefined
    ? `${model} holds every rule: ${run.distinct} distinct states, ${run.generated} generated.`
    : `${model} breaks ${run.rule}.\n${run.output}`,
);
if (problem !== undefined) console.error(problem);
process.exitCode = run.rule === undefined && problem === undefined ? 0 : 1;
