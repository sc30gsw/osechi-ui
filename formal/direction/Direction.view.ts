import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

const where = "the direction view";

export const title = "The direction a DirectionProvider holds and the dir of <html>";

const pages: Readonly<Record<string, string>> = {
  none: "has no dir",
  ltr: "says ltr",
  rtl: "says rtl",
  auto: "says auto",
};

const steps: Readonly<Record<string, string>> = {
  mount: "the provider mounts",
  write_none: "the page removes dir",
  write_ltr: "the page writes ltr",
  write_rtl: "the page writes rtl",
  write_auto: "the page writes auto",
  look: "the provider hears of the change",
  set_ltr: "your code sets ltr",
  set_rtl: "your code sets rtl",
  toggle: "your code toggles the direction",
  detectOn: "detectDirection is turned on",
  detectOff: "detectDirection is turned off",
};

type Vars = {
  page: TlaValue;
  held: TlaValue;
  detects: TlaValue;
  mounted: TlaValue;
  waiting: TlaValue;
};

export function state({ page, held, detects, mounted, waiting }: Vars): Record<string, string> {
  const said = pages[stringIn(page, where)];
  if (said === undefined) throw new Error(`${where} knows no such page.`);
  const following = detects === true ? "follows <html>" : "does not follow <html>";
  return {
    "The page": `<html> ${said}`,
    "The provider": mounted === true ? `holds ${stringIn(held, where)}` : "is not on the page yet",
    Detection: waiting === true ? "a change is still to hear" : following,
  };
}

export function step(action: string): string {
  const told = steps[action];
  if (told === undefined) throw new Error(`${action} is no action of the direction model.`);
  return told;
}
