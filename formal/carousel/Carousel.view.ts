import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";

type Vars = { count: TlaValue; index: TlaValue; focus: TlaValue };

export const title = "The slide a carousel shows, and what holds focus in it";

const holder: Readonly<Record<string, string>> = {
  elsewhere: "focus outside the slides",
  control: "focus outside the slides",
  slide: "focus in a slide",
  indicator: "focus on an indicator",
};

export function state({ count, index, focus }: Vars): string {
  const place = count === 0 ? "No slides" : index === 0 ? "The first slide" : "A later slide";
  return `${place}, ${holder[stringIn(focus, "Carousel")]}`;
}

export function step(action: string): string {
  const [verb] = action.split("_");
  if (verb === "pressNext" || verb === "pressPrevious") return "a control is pressed";
  if (verb === "pressIndicator") return "an indicator is pressed";
  if (verb === "callNext" || verb === "callPrevious") return "your code moves the carousel";
  if (verb === "focusSlide" || verb === "focusIndicator") return "Tab or a click moves focus";
  if (verb === "key") return "a key is pressed";
  if (verb === "give") return "your code changes the number of slides";
  throw new Error(`${action} is no action of the carousel model.`);
}
