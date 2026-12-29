import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "Which stars a Rating shows, and what it tells its app";

type Vars = {
  isOff: TlaValue;
  pointed: TlaValue;
  previewed: TlaValue;
  hovered: TlaValue;
  changed: TlaValue;
};

const steps: Readonly<Record<string, string>> = {
  point: "the pointer comes to a star",
  leave: "the pointer goes off the stars",
  arrow: "an arrow key moves to a rating",
  blur: "the focus leaves",
  ask: "the user asks for a rating",
  switchOff: "the app turns disabled on or off",
  appWrites: "the app writes a value",
};

export function state({ isOff, pointed, previewed }: Vars): string {
  if (isOff === true) return "The stars of the value show, disabled";
  if (previewed === "none") return "The stars of the value show";
  return previewed === pointed
    ? "The stars under the pointer show"
    : "The stars of the arrow keys show";
}

export function step(action: string, _: Vars, { hovered, changed }: Vars): string {
  const [name = ""] = action.split("(");
  const said = steps[name];
  if (said === undefined) throw new Error(`${action} is no action of the rating model.`);
  const calls = [hovered !== "none" && "onHover", changed !== "none" && "onChange"].filter(Boolean);
  return calls.length === 0 ? said : `${said}, which calls ${calls.join(" and ")}`;
}
