import { parseArgs } from "node:util";
import { formatValue, type CheckResult, type TraceStep } from "tla-ts";
import { checkCompiled, compileModel } from "#/scripts/formal/run.ts";

const usage = "usage: check-model.ts <model>.model.ts";

function stateLines(step: TraceStep, index: number): string[] {
  return [
    `State ${index + 1}: ${step.action ?? "<Initial predicate>"}`,
    ...Object.entries(step.state).map(([name, value]) => `/\\ ${name} = ${formatValue(value)}`),
    "",
  ];
}

function reportOf(model: string, result: CheckResult): string[] {
  const counts = `${result.generatedStates} states generated, ${result.distinctStates} distinct states found, depth ${result.depth}.`;
  if (result.status === "success") {
    return [`${model}: Model checking completed. No error has been found.`, counts];
  }
  const { violation, failure } = result;
  const said =
    result.status === "invariant-violation"
      ? `Invariant ${violation?.name} is violated.`
      : result.status === "deadlock"
        ? "Deadlock reached."
        : (failure?.message ?? `${result.status} of ${violation?.name}.`);
  return [
    `${model}: Error: ${said}`,
    ...(violation?.trace ?? failure?.trace ?? []).flatMap(stateLines),
    counts,
  ];
}

const { positionals } = parseArgs({ allowPositionals: true });
const [model] = positionals;
if (model === undefined || positionals.length > 1) throw new Error(usage);

const result = await checkCompiled(await compileModel(model));
console.log(reportOf(model, result).join("\n"));
process.exitCode = result.status === "success" ? 0 : 1;
