import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the slider view";

export const title = "What Slider tells its app as its user drags and presses keys";

type Vars = { drag: TlaValue; isOff: TlaValue; changed: TlaValue; ended: TlaValue };

const steps: Readonly<Record<string, string>> = {
  press: "the pointer goes down on the track",
  dragTo: "the pointer gives a value",
  key: "the user presses a key",
  release: "the user lets go",
  switchOff: "the app switches disabled",
  appWrites: "the app writes a value",
};

export function state({ drag, isOff }: Vars): string {
  const dragged =
    drag === "resting"
      ? "At rest"
      : drag === "pressed"
        ? "Pressed, with no value yet"
        : "Dragged to a value";
  return isOff === true ? `${dragged}, disabled` : dragged;
}

export function step(action: string, _: Vars, { changed, ended }: Vars): string {
  const [name] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the slider model.`);
  const told = (value: TlaValue) => typeof value === "number" || stringIn(value, where) !== "none";
  const calls = [told(changed) && "onChange", told(ended) && "onChangeEnd"].filter(Boolean);
  return calls.length === 0 ? said : `${said}, and ${calls.join(" and ")} run`;
}
