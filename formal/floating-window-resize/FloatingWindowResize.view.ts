import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the floating window resize view";

export const title = "What a resize handle of FloatingWindow does and tells as it is dragged";

type Vars = {
  limits: TlaValue;
  grabbed: TlaValue;
  isOnThePage: TlaValue;
  hasStarted: TlaValue;
  sized: TlaValue;
  hasEnded: TlaValue;
};

const steps: Readonly<Record<string, string>> = {
  press: "the pointer goes down on the handle",
  dragTo: "the pointer moves",
  release: "the pointer goes up",
  key: "the user presses a key",
  limit: "the app gives other dimensions",
  leave: "the handle leaves the page",
  comeBack: "the handle comes back",
};

export function state({ limits, grabbed, isOnThePage }: Vars): string {
  if (isOnThePage !== true) return "Not on the page";
  const cannot = stringIn(limits, where) === "none" ? ", with nothing to resize" : "";
  if (grabbed !== "resting") return "Resizing";
  return `At rest${cannot}`;
}

export function step(action: string, _: Vars, { hasStarted, sized, hasEnded }: Vars): string {
  const [name = ""] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the resize model.`);
  const calls = [
    hasStarted === true && "onResizeStart",
    sized !== "none" && "onSizeChange",
    hasEnded === true && "onResizeEnd",
  ].filter(Boolean);
  return calls.length === 0 ? said : `${said}, and ${calls.join(" and ")} run`;
}
