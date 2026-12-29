export const title = "A nested provider owns the scheme, passes the outer one on, or throws";

type NestedVars = {
  decided: unknown;
  decision: unknown;
};

function decisionWords(decision: unknown): string {
  if (decision === "own") return "owns the scheme";
  if (decision === "pass") return "passes the outer scheme on";
  if (decision === "throw") return "throws";
  throw new Error(`${String(decision)} is no nested scheme decision.`);
}

export function state(vars: NestedVars): string {
  if (vars.decided !== true) return "Before the nested decision";
  return `The nested provider ${decisionWords(vars.decision)}`;
}

export function step(action: string, _from: NestedVars, to: NestedVars): string {
  if (action !== "decide") throw new Error(`${action} is no action of the nested scheme model.`);
  return `the nested provider ${decisionWords(to.decision)}`;
}
