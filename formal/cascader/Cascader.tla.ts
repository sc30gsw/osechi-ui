import type { CascaderNode } from "#/packages/core/src/cascader-data.ts";
import { nodesAlong, parsedCascaderData } from "#/packages/core/src/cascader-nodes.ts";
import {
  answerToChoice,
  type CascaderMove,
  pathInto,
  pathOnceMoved,
  placeOf,
} from "#/packages/core/src/cascader-states.ts";
import { valueOnceSubmitted } from "#/packages/core/src/select-states.ts";

type Path = "none" | "a" | "a/x" | "a/x/p" | "a/x/q" | "a/y" | "a/z" | "b" | "c" | "c/w";

const nodes = parsedCascaderData([
  {
    value: "a",
    children: [
      { value: "x", children: [{ value: "p" }, { value: "q" }] },
      { value: "y", disabled: true },
      { value: "z" },
    ],
  },
  { value: "b" },
  { value: "c", disabled: true, children: [{ value: "w" }] },
]);

let changeOnSelect!: boolean;
let deselects!: boolean;
let takes!: boolean;
let path: Path = "none";
let held: Path = "none";

const valuesOf = (written: Path) => (written === "none" ? [] : written.split("/"));
const written = (values: readonly string[]) =>
  (values.length === 0 ? "none" : values.join("/")) as Path;
const nodeOf = (at: Path): CascaderNode | undefined => nodesAlong(nodes, valuesOf(at)).at(-1);
const placeNow = () => placeOf(nodes, valuesOf(path));
const isLeaf = (at: Path) => nodeOf(at)?.children.length === 0;

const enabledColumns: readonly (readonly Path[])[] = [
  ["a", "b"],
  ["a/x", "a/z"],
  ["a/x/p", "a/x/q"],
];
const columnWith = (at: Path) => enabledColumns.find((column) => column.includes(at));
const firstBelow = (at: Path) =>
  enabledColumns.flat().find((each) => valuesOf(each).slice(0, -1).join("/") === at) ?? at;

const move = (to: CascaderMove, expected: Path | undefined, rule: string) => {
  const before = path;
  path = written(pathOnceMoved(nodes, valuesOf(before), to));
  if (path !== (expected ?? before)) throw new Error(rule);
};

const choose = (at: Path) => {
  const node = nodeOf(at);
  if (node === undefined || node.disabled) return;
  const { path: next, submits } = answerToChoice(node, changeOnSelect);
  path = written(next);
  if (path !== firstBelow(at)) throw new Error("aChoiceGoesToTheFirstOptionOfTheNextColumn");
  if (path !== written(pathInto(node))) throw new Error("aChoiceAndThePointerOpenTheSameColumn");
  if (submits !== (isLeaf(at) || changeOnSelect)) {
    throw new Error("onlyAnOptionWithoutANextColumnIsChosenUnlessAsked");
  }
  if (!submits) return;
  const before = nodeOf(held)?.key ?? null;
  const after = valueOnceSubmitted(before, node.key, deselects);
  if (after !== (deselects && held === at ? null : node.key)) {
    throw new Error("aChosenOptionIsTheValueOrLeavesIt");
  }
  if (takes) held = after === null ? "none" : at;
};

export const next = () => {
  const column = columnWith(path);
  const below = column === undefined ? "a" : column[column.indexOf(path) + 1];
  move("next", below, "theNextOptionIsTheEnabledOneBelow");
};

export const previous = () => {
  const column = columnWith(path);
  const above = column === undefined ? "b" : column[column.indexOf(path) - 1];
  move("previous", above, "thePreviousOptionIsTheEnabledOneAbove");
};

export const first = () => {
  move("first", (columnWith(path) ?? ["a"])[0], "theFirstOptionIsTheFirstEnabledOneOfTheColumn");
};

export const last = () => {
  move("last", (columnWith(path) ?? ["b"]).at(-1), "theLastOptionIsTheLastEnabledOneOfTheColumn");
};

export const into = () => {
  const below = path === "none" ? path : firstBelow(path);
  move("into", below, "theNextColumnIsThatOfTheOption");
};

export const back = () => {
  const parent = valuesOf(path).slice(0, -1);
  const opener = parent.length === 0 ? path : written(parent);
  move("back", opener, "goingBackGivesTheOptionThatOpenedTheColumn");
};

export const enter = () => {
  if (path !== "none") choose(path);
};

export const press = (at: Exclude<Path, "none">) => {
  const { columns } = placeNow();
  if (columns.some((column) => column.some(({ key }) => key === nodeOf(at)?.key))) choose(at);
};

export const open = () => {
  path = held;
};

export const thePathIsInTheData = () =>
  path === "none" || nodesAlong(nodes, valuesOf(path)).length === valuesOf(path).length;

export const noStepStopsOnADisabledOption = () => nodeOf(path)?.disabled !== true;

export const noDisabledOptionIsChosen = () => nodeOf(held)?.disabled !== true;

export const onlyAnOptionWithoutANextColumnIsHeldUnlessAsked = () =>
  held === "none" || changeOnSelect || isLeaf(held);

export const thereIsAColumnForEachLevelOfThePath = () =>
  placeNow().columns.length === Math.max(1, valuesOf(path).length);
