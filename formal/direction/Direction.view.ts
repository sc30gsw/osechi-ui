import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the direction view";

export const title = "The direction a DirectionProvider holds, on a page with no dir at the start";

type Vars = {
  page: TlaValue;
  held: TlaValue;
  detects: TlaValue;
  mounted: TlaValue;
  waiting: TlaValue;
};

export function state({ held, detects, mounted, waiting }: Vars): string {
  if (mounted !== true) return "The provider is not on the page yet";
  const holds = `It holds ${stringIn(held, where)}`;
  if (detects !== true) return `${holds} and does not listen`;
  return waiting === true ? `${holds}, with a change still to hear` : `${holds} and listens`;
}

const alreadySaid = ", which the page already says";

const steps: Readonly<Record<string, (page: string, held: string) => string>> = {
  mount: (page) =>
    page === "rtl"
      ? "it goes on the page and reads rtl"
      : "it goes on the page and reads ltr or none",
  write_none: () => "the page changes dir",
  write_ltr: () => "the page changes dir",
  write_rtl: () => "the page changes dir",
  write_auto: () => "the page changes dir",
  look: (page, held) =>
    page === held ? `it hears ${held}` : "it hears a value that is no direction",
  set_ltr: (_, held) => `your code asks for ${held}`,
  set_rtl: (_, held) => `your code asks for ${held}`,
  toggle: (_, held) => `your code asks for ${held}`,
  detectOn: () => "detectDirection is turned on",
  detectOff: () => "detectDirection is turned off",
};

const controls = ["set_ltr", "set_rtl", "toggle"];

export function step(action: string, _: Vars, to: Vars): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the direction model.`);
  const said = told(stringIn(to.page, where), stringIn(to.held, where));
  const heardAlready = to.detects === true && to.waiting !== true;
  return controls.includes(action) && heardAlready ? `${said}${alreadySaid}` : said;
}
