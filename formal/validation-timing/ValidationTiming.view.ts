export const title =
  "A form's validation timing with a debounce and two runs left, as idle, waiting, validating, superseded and submitting";

type Run = { scope: unknown; submit: unknown; valid: unknown; phase: unknown };

type TimingVars = {
  waiting: unknown;
  submitting: unknown;
  runs: unknown;
};

function runsOf(runs: unknown): Run[] {
  if (typeof runs !== "object" || runs === null) {
    throw new Error(`${String(runs)} is no list of validation runs.`);
  }
  return Object.entries(runs)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, run]) => run as Run);
}

const noSubmit = "No submit out";
const submitOut = "A submit is out";

function anyIn(vars: TimingVars, phase: string): boolean {
  return runsOf(vars.runs).some((run) => run.phase === phase);
}

export function state(vars: TimingVars): string[] {
  if (anyIn(vars, "handling")) return [submitOut, "onSubmit runs"];
  if (vars.submitting === true) return [submitOut, "its validation runs"];
  if (anyIn(vars, "current")) return [noSubmit, "Validating"];
  if (anyIn(vars, "stale")) return [noSubmit, "Only a superseded run is out"];
  return [noSubmit, vars.waiting === true ? "The debounce waits" : "Idle"];
}

function arrivalWords(from: TimingVars, to: TimingVars): string {
  const after = runsOf(to.runs);
  const before = runsOf(from.runs);
  const at = before.findIndex(({ phase }, index) => phase !== after[index].phase);
  if (at === -1) throw new Error("A result arrives, but no run changes its phase.");
  const run = before[at];
  if (run.submit === true) {
    return after[at].phase === "handling"
      ? "the submit's result arrives valid"
      : "the submit fails: its result arrives invalid";
  }
  return run.phase === "stale"
    ? "a superseded result arrives and is dropped"
    : "the current result arrives";
}

export function step(action: string, from: TimingVars, to: TimingVars): string | null {
  const [verb] = action.split("(");
  if (verb === "arrive") return arrivalWords(from, to);
  if (verb === "handled") return "onSubmit settles";
  if (verb === "validate" || verb === "validateField")
    return "your code asks for a check of the form or a field";
  if (verb === "submit") return "you send the form";
  if (verb === "edit" || verb === "blur") return "you type in a field or leave it";
  if (verb === "fire") return "the debounce ends";
  if (verb === "reset") return null;
  throw new Error(`${action} is no action of the validation timing model.`);
}
