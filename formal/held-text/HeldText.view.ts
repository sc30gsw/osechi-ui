import type { TlaValue } from "#/scripts/formal/tla-value.ts";

export const title = "What a text field shows as its user types and its app takes or refuses it";

type Vars = {
  page: TlaValue;
  hears: TlaValue;
  held: TlaValue;
  shows: TlaValue;
  composing: TlaValue;
  owedNow: TlaValue;
  owedLater: TlaValue;
};

const states = {
  left: "The field has left the page",
  composing: "Text is being composed, and the field leaves it alone",
  owed: "The field will check its app's text again",
  free: "The app holds no text, and what the user typed shows",
  held: "The app's text shows",
  typed: "Text shows that the app hears of when the user leaves the field",
} as const;

export function state({ page, held, shows, composing, owedNow, owedLater }: Vars): string {
  if (page === "left") return states.left;
  if (composing === true) return states.composing;
  if (owedNow === true || owedLater === true) return states.owed;
  if (held === "none") return states.free;
  return held === shows ? states.held : states.typed;
}

const steps: Readonly<Record<string, string>> = {
  take: "the user types, and the app takes the text",
  refuse: "the user types, and the app keeps its text",
  commitTaken: "the user leaves the field, and the app takes the text",
  commitRefused: "the user leaves the field, and the app keeps its text",
  startComposing: "a composition starts",
  endComposing: "the composition ends",
  look: "the field checks the app's text",
  lookLater: "the field checks the app's text once the event is over",
  write: "the app gives another text",
  leave: "the app takes the field away",
};

export function step(action: string): string {
  const [name] = action.split("_");
  const told = steps[name];
  if (told === undefined) throw new Error(`${action} is no action of the held text model.`);
  return told;
}
