import { stringIn, type TlaValue } from "#/scripts/formal/tla-value.ts";
import { stepWords } from "#/scripts/formal/view-words.ts";

const where = "the swipe actions view";

export const title =
  "Two rows of one SwipeActions, in an app that takes each request to open or close a row";

type Vars = {
  held: TlaValue;
  placeA: TlaValue;
  placeB: TlaValue;
  asked: TlaValue;
  heard: TlaValue;
};

const placeWords: Readonly<Record<string, string>> = {
  here: "is there",
  leaving: "leaves",
  gone: "is gone",
};

export function state({ held, placeA, placeB }: Vars): string {
  const open = stringIn(held, where);
  const rows = [
    ["a", stringIn(placeA, where)],
    ["b", stringIn(placeB, where)],
  ] as const;
  return rows
    .map(([row, place]) =>
      place === "here" && open === row
        ? `Row ${row} is open`
        : `Row ${row} ${placeWords[place] ?? place}`,
    )
    .join(", ");
}

const steps: Readonly<Record<string, string>> = {
  press: "a press on the content of a row",
  pullOpen: "a pull past half of the actions",
  pullShut: "a pull back of the open row",
  pullAllTheWay: "a pull past most of the row",
  gapCloses: "the gap of a row that left closes",
  pressAction: "a press on an action",
  arrowTowardTheActions: "the arrow that shows the actions",
  escape: "Escape",
  focusRow: "a row takes the focus",
  leavePage: "the focus leaves the list",
  appHolds: "the app holds another row open, or none",
  appRemoves: "the app takes a row out",
  appRemakes: "the app makes a row again from new data",
  appBringsBack: "the app puts a row back",
};

export function step(label: string, _: Vars, to: Vars): string {
  const told = stepWords(steps, label, where);
  const asked = stringIn(to.asked, where);
  const heard = stringIn(to.heard, where);
  const ran = heard === "full pull" ? ", and the app runs the main action" : "";
  if (asked === "nothing") return `${told}${ran}`;
  const request = asked === "none" ? "close it" : `open row ${asked}`;
  return `${told}${ran}, and the app is asked to ${request}`;
}
