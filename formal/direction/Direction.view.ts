import { parseAction } from "#/scripts/formal/state-graph.ts";
import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the direction view";

export const title = "The direction a DirectionProvider holds, on a page with no dir at the start";

type Vars = { page: TlaValue; held: TlaValue; detects: TlaValue; mounted: TlaValue };

export function state({ held, detects, mounted }: Vars): string {
  if (mounted !== true) return "The provider is not on the page yet";
  return `It holds ${stringIn(held, where)} and ${detects === true ? "listens" : "does not listen"}`;
}

const steps: Readonly<Record<string, (page: string, held: string) => string>> = {
  mount: (page) =>
    page === "rtl"
      ? "it goes on the page and reads rtl"
      : "it goes on the page and reads ltr or none",
  write: () => "the page changes dir",
  look: (page, held) =>
    page === held ? `it hears ${held}` : "it hears a value that is no direction",
  set: (_, held) => `your code asks for ${held}`,
  toggle: (_, held) => `your code asks for ${held}`,
  detectOn: () => "detectDirection is turned on",
  detectOff: () => "detectDirection is turned off",
};

export function step(label: string, _: Vars, to: Vars): string {
  const { action } = parseAction(label);
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the direction model.`);
  return told(stringIn(to.page, where), stringIn(to.held, where));
}
