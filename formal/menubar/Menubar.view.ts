import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords, wordsFor } from "#/scripts/formal/view-words.ts";

const where = "the Menubar view";

export const title = "Which menu of one Menubar is open and where the focus is";

const places: Readonly<Record<string, string>> = {
  nowhere: "the focus is not in the bar",
  target: "the focus is on a target",
  item: "the focus is on an item of the open menu",
};

const nameOf = (menu: TlaValue) => `menu ${Number(menu) + 1}`;

type Vars = { open: TlaValue; place: TlaValue };

export function state({ open, place }: Vars): string[] {
  return [
    open === -1 ? "Every menu is closed" : `The ${nameOf(open)} is open`,
    wordsFor(places, stringIn(place, where), where),
  ];
}

const steps: Readonly<Record<string, string>> = {
  press: "you press a target",
  enter: "the pointer comes to a target",
  leave: "the pointer leaves the bar",
  delayEnds: "the delay ends",
  pressKey: "you press a key",
  blur: "the focus leaves the bar",
  write: "the app opens another menu or none",
  appOpens: "the app calls openMenu",
  appCloses: "the app calls closeMenu",
  appFocuses: "the app calls focusMenu",
  appSteps: "the app calls focusNextMenu or focusPreviousMenu",
};

export function step(action: string): string {
  return stepWords(steps, action, where);
}
