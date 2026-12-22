import { numberIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

export const title =
  "A header fixed at 1 that hides over 2 steps, as the page scrolls and is resized";

type HeadroomVars = {
  y: TlaValue;
  fixedAt: TlaValue;
  settling: TlaValue;
  progress: TlaValue;
};

const where = "the headroom view";
const shown = ["header hidden", "header half shown", "header shown"] as const;

function inTheZone({ y, fixedAt }: HeadroomVars): boolean {
  return numberIn(y, where) <= numberIn(fixedAt, where);
}

export function state(vars: HeadroomVars): string[] {
  const progress = numberIn(vars.progress, where);
  const header = shown[progress];
  if (header === undefined) throw new Error(`${progress} is no progress of 2 steps.`);
  return [
    vars.settling === true ? "A resize is settling" : "No resize is settling",
    `${inTheZone(vars) ? "In the fixed zone" : "Past the fixed zone"}, ${header}`,
  ];
}

export function step(action: string, from: HeadroomVars, to: HeadroomVars): string {
  if (action === "resize") return "the window is resized";
  if (action === "settle") return "300 ms pass with no other resize";
  if (action === "scrollSideways") return "the page scrolls sideways";
  if (action !== "scroll") throw new Error(`${action} is no action of the headroom model.`);
  return numberIn(to.y, where) < numberIn(from.y, where)
    ? "the page scrolls up"
    : "the page scrolls down";
}
