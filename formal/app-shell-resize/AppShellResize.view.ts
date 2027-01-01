import { recordIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the app shell resize view";

export const title = "What createAppShellResize tells the app as a user resizes one section";

type Vars = {
  threshold: TlaValue;
  initially: TlaValue;
  held: TlaValue;
  drag: TlaValue;
  resized: TlaValue;
  ended: TlaValue;
  collapse: TlaValue;
};

const steps: Readonly<Record<string, string>> = {
  press: "the pointer goes down on the handle",
  dragTo: "the pointer asks for a size",
  release: "the user lets go",
  cancel: "Escape or the browser ends the drag",
  drop: "the handle leaves the page",
  asideIsDraggedMeanwhile: "a second pointer drags the other section",
  key: "the user presses a key",
  set: "the app sets a size",
  reset: "a double click or the app resets the size",
};

const isAbsent = (value: TlaValue) => value === "Undefined";

function isResized({ held, initially }: Vars): boolean {
  return isAbsent(held) ? initially !== 0 : held !== "configured";
}

export function state(vars: Vars): string {
  if (isAbsent(vars.drag)) {
    return isResized(vars) ? "At rest at a size of its own" : "At rest at its configured size";
  }
  const { to } = recordIn(vars.drag, where);
  if (isAbsent(to)) return "Pressed, not moved yet";
  return "Dragged";
}

export function step(action: string, _: Vars, { resized, ended, collapse }: Vars): string {
  const [name] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the app shell resize model.`);
  const told = (value: TlaValue) => typeof value === "number" || stringIn(value, where) !== "none";
  const calls = [
    told(resized) && "onResize",
    told(collapse) && "onCollapseChange",
    told(ended) && "onResizeEnd",
  ].filter(Boolean);
  return calls.length === 0 ? said : `${said} (calls ${calls.join(" and ")})`;
}
