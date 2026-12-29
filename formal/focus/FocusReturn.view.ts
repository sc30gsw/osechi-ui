import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "Where focus goes when a surface closes with its element given";

const places: Readonly<Record<string, string>> = {
  nothing: "on nothing",
  body: "on the body",
  insideTheSurface: "inside the surface",
  elsewhere: "on an element the user chose",
};

type ReturnVars = {
  focus: TlaValue;
  shouldReturnFocus: TlaValue;
  closed: TlaValue;
  returned: TlaValue;
};

export function state(vars: ReturnVars): string {
  const focus = stringIn(vars.focus, "the focus return view");
  const place = places[focus];
  if (place === undefined) throw new Error(`${focus} is no place focus can be.`);
  const asked = vars.shouldReturnFocus === true ? "" : ", shouldReturnFocus off";
  if (vars.closed !== true) return `Open, focus ${place}${asked}`;
  return vars.returned === true ? "Closed, focus returned" : `Closed, focus left ${place}`;
}

export function step(action: string): string {
  if (action === "close") return "the app turns opened off";
  throw new Error(`${action} is no action of the focus return model.`);
}
