import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

type Vars = { count: TlaValue; index: TlaValue; focus: TlaValue };

export const title = "The slide a carousel shows, and what holds focus in it";

const holder: Readonly<Record<string, string>> = {
  elsewhere: "focus elsewhere",
  control: "focus on a control",
  slide: "focus in a slide",
  indicator: "focus on an indicator",
};

export function state({ count, index, focus }: Vars): string {
  const place = count === 0 ? "No slides" : index === 0 ? "The first slide" : "A later slide";
  return `${place}, ${holder[stringIn(focus, "Carousel")]}`;
}

export function step(action: string): string {
  const [verb, what] = action.split("_");
  if (verb === "pressNext") return "the next control is pressed";
  if (verb === "pressPrevious") return "the previous control is pressed";
  if (verb === "pressIndicator") return "an indicator is pressed";
  if (verb === "callNext" || verb === "callPrevious") return "your code moves the carousel";
  if (verb === "focusSlide" || verb === "focusIndicator") return "focus moves in";
  if (verb === "key") return `${what} is pressed`;
  if (verb === "give") return "your code changes the number of slides";
  throw new Error(`${action} is no action of the carousel model.`);
}
