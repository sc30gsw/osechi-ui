import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the focus within view";

export const title = "What createFocusWithin holds as focus moves in, inside and out of its region";

const places: Readonly<Record<string, string>> = {
  inside: "Focus is inside",
  outside: "Focus is on an element outside",
  nothing: "Focus is on nothing",
};

const steps: Readonly<Record<string, string>> = {
  enter: "focus comes in",
  moveInside: "focus moves inside",
  leaveForAnElement: "focus leaves for an element outside",
  leaveForNothing: "the focused element is blurred",
  removedWithNoEvent: "the focused element is removed, with no event",
  moveElsewhere: "an element outside takes focus",
  settle: "it looks at the page again",
};

const callbacks: Readonly<Record<string, string>> = {
  none: "",
  onFocus: ", and onFocus runs",
  onBlur: ", and onBlur runs",
};

type Vars = { focus: TlaValue; inside: TlaValue; waiting: TlaValue; called: TlaValue };

export function state({ focus, inside, waiting }: Vars): string {
  const place = wordsFor(places, stringIn(focus, where), where);
  const held = inside === true ? "focused is true" : "focused is false";
  return `${place}, ${held}${waiting === true ? ", and it will look again" : ""}`;
}

export function step(action: string, _from: Vars, to: Vars): string {
  const callback = wordsFor(callbacks, stringIn(to.called, where), where);
  return `${stepWords(steps, action, where)}${callback}`;
}
