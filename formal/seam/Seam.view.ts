export const title =
  "A bound part, with the id the SDK is told, the id and class on the part, and the handlers that run";

type SeamVars = {
  decided: unknown;
  ran: unknown;
};

function heard(ran: unknown): string[] {
  if (Array.isArray(ran)) return ran.filter((each): each is string => typeof each === "string");
  if (typeof ran !== "object" || ran === null) return [];
  return Object.entries(ran)
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([, each]) => each)
    .filter((each): each is string => typeof each === "string");
}

export function state(vars: SeamVars): string {
  if (vars.decided !== true) return "Before the part is bound";
  const ran = heard(vars.ran);
  if (ran.includes("sdk")) return "After bind, the SDK heard the event";
  return "After bind, the SDK did not hear the event";
}

export function step(action: string): string {
  if (action !== "bind") throw new Error(`${action} is no action of the seam model.`);
  return "the part is bound";
}
