import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the long press view";

export const title = "A press that createLongPress follows, with cancelOnMove on";

const phases: Readonly<Record<string, string>> = {
  idle: "Nothing is pressed",
  pressed: "Pressed, and waiting for the threshold",
  long: "A long press is going on",
};

const steps: Readonly<Record<string, string>> = {
  start: "a mouse button or a finger goes down",
  end: "it goes up, leaves or is cancelled",
  moveFar: "it moves further than cancelOnMove allows",
  moveNear: "it moves a little",
  list: "events changes",
  held: "the threshold passes",
};

type Vars = { phase: TlaValue; called: TlaValue };

export function state({ phase }: Vars): string {
  return wordsFor(phases, stringIn(phase, where), where);
}

export function step(action: string, _: Vars, to: Vars): string {
  const told = wordsFor(steps, action.split("(")[0], where);
  const called = stringIn(to.called, where);
  return called === "none" ? `${told}, and nothing runs` : `${told}, and ${called} runs`;
}
