export const title =
  "A form's validations in flight while its list of two rows changes at most twice";

type Run = { phase: unknown; scope: unknown; spots: unknown };

type MovesVars = { runs: unknown; waiting: unknown };

function runsOf(runs: unknown): Run[] {
  if (typeof runs !== "object" || runs === null) {
    throw new Error(`${String(runs)} is no list of validation runs.`);
  }
  return Object.entries(runs)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, run]) => run as Run);
}

function outAs(vars: MovesVars, scope: string): boolean {
  return runsOf(vars.runs).some((run) => run.phase === "current" && run.scope === scope);
}

function out(vars: MovesVars): string {
  const form = outAs(vars, "form");
  const field = outAs(vars, "field");
  if (form && field) return "A form check and a row check are out";
  if (form) return "A form check is out";
  if (field) return "A row check is out";
  return runsOf(vars.runs).some((run) => run.phase === "stale")
    ? "Only a dropped check is out"
    : "No check is out";
}

export function state(vars: MovesVars): string[] {
  const waits = Array.isArray(vars.waiting) && vars.waiting.length > 0;
  return [waits ? "A debounce waits on a row" : "No debounce waits", out(vars)];
}

function arrivalWords(from: MovesVars, to: MovesVars): string {
  const after = runsOf(to.runs);
  const settled = runsOf(from.runs).find((run, at) => run.phase !== after[at].phase);
  if (settled === undefined) throw new Error("A result arrives, but no run changes its phase.");
  return settled.phase === "current"
    ? "a result arrives on the rows it judged"
    : "a dropped result arrives and writes nothing";
}

export function step(action: string, from: MovesVars, to: MovesVars): string {
  const [verb] = action.split("(");
  if (verb === "arrive") return arrivalWords(from, to);
  if (verb === "validate" || verb === "validateField") return "your code asks for a check";
  if (verb === "edit") return "you type in a row";
  if (verb === "fire") return "a debounce ends";
  if (["insert", "remove", "reorder", "replace"].includes(verb)) return "the list changes";
  throw new Error(`${action} is no action of the validation moves model.`);
}
