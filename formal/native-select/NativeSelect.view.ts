import { numberIn, stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the native select view";

export const title =
  "Which option one NativeSelect shows as its app, its user and its form change it";

type Vars = {
  page: TlaValue;
  value: TlaValue;
  options: TlaValue;
  shows: TlaValue;
  owed: TlaValue;
};

const states = {
  left: "The select has left the page",
  owed: "Something changed, and the select will check its value again",
  free: "The app holds no value, and the last choice shows",
  held: "The option of the app's value shows",
  away: "The app's value does not show: no option has it, or the form was reset",
} as const;

export function state({ page, value, options, shows, owed }: Vars): string {
  if (page === "left") return states.left;
  if (owed === true) return states.owed;
  if (value === "none") return states.free;
  const texts = Object.values(options as Record<string, { text: string }>).map(({ text }) => text);
  const place = texts.indexOf(stringIn(value, where)) + 1;
  return place > 0 && place === numberIn(shows, where) ? states.held : states.away;
}

const steps: Readonly<Record<string, string>> = {
  write: "the app gives another value",
  take: "the user chooses, and the app takes the choice",
  refuse: "the user chooses, and the app keeps its value",
  remake: "the options are made again",
  edit: "an option changes its value, or is switched on or off",
  resetTheForm: "the form is reset",
  look: "the select checks the app's value",
  leave: "the app takes the select away",
};

export function step(action: string, _from: Vars, to: Vars): string {
  if (action === "write" && to.value === "none") return "the app drops its value";
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the native select model.`);
  return told;
}
