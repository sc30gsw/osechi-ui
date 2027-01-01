import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the close guard view";

export const title = "What a Modal or a Drawer does while its close guards are asked";

type Vars = {
  opened: TlaValue;
  turn: TlaValue;
  forgotten: TlaValue;
  left: TlaValue;
  told: TlaValue;
};

const waits: Readonly<Record<string, string>> = {
  none: "No guard is asked",
  first: "The first guard is asked",
  second: "The second guard is asked",
};

const steps: Readonly<Record<string, string>> = {
  askToClose: "the user asks to close it",
  guardAllows: "the guard allows it",
  guardRefuses: "the guard refuses",
  forgottenGuardAllows: "the forgotten guard allows it",
  forgottenGuardRefuses: "the forgotten guard refuses",
  askedGuardLeaves: "both guards leave the page and new ones take their place",
  appCloses: "the app closes it",
  appOpens: "the app opens it",
};

export function state({ opened, turn, forgotten, left }: Vars): string {
  const shown = opened === true ? "Open" : "Closed";
  const late = stringIn(forgotten, where) === "none" ? "" : ", and an old answer is still to come";
  const gone = left === true ? " and has left the page" : "";
  return `${shown}. ${waits[stringIn(turn, where)] ?? ""}${gone}${late}`;
}

export function step(action: string, _: Vars, to: Vars): string {
  const said = steps[action];
  if (said === undefined) throw new Error(`${action} is no action of the close guard model.`);
  return to.told === true ? `${said}, and onClose runs` : said;
}
