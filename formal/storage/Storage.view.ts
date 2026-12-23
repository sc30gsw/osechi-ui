export const title = "What two hooks of a page and one of another tab show for one storage key";

type StorageVars = { stored: unknown; waiting: unknown; phase: unknown; held: unknown };

const texts: Readonly<Record<string, string>> = {
  none: "nothing",
  a: "the default",
  b: "the second default",
  x: "this page's value",
  y: "the other tab's value",
};

const verbs: Readonly<Record<string, string>> = {
  start: "starts",
  settle: "stores what it started with",
  set: "sets a value",
  unset: "sets undefined",
  remove: "removes the value",
};

const names: Readonly<Record<string, string>> = {
  first: "the first hook",
  second: "the second hook",
  elsewhere: "the other tab",
};

function textOf(value: unknown): string {
  const text = texts[String(value)];
  if (text === undefined) throw new Error(`${String(value)} is no value of the storage model.`);
  return text;
}

function shownBy(vars: StorageVars, hook: string): string {
  const phase: unknown = Reflect.get(Object(vars.phase), hook);
  return phase === "off" ? "off" : textOf(Reflect.get(Object(vars.held), hook));
}

export function state(vars: StorageVars): string[] {
  const waits = Array.isArray(vars.waiting) && vars.waiting.length > 0;
  return [
    `The storage holds ${textOf(vars.stored)}${waits ? ", and a tab has yet to hear" : ""}`,
    `First shows ${shownBy(vars, "first")}, second ${shownBy(vars, "second")}`,
  ];
}

export function step(action: string): string {
  const [verb, name] = action.split("_");
  if (verb === "arrive") return `${name === "here" ? "this page" : "the other tab"} hears of it`;
  if (names[name] === undefined || verbs[verb] === undefined) {
    throw new Error(`${action} is no action of the storage model.`);
  }
  return `${names[name]} ${verbs[verb]}`;
}
