import {
  type CascaderNode,
  keyOfPath,
  nodesAlong,
  parsedCascaderData,
} from "#/packages/core/src/cascader-data.ts";
import {
  answerToChoice,
  type CascaderMove,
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

const go = (move: CascaderMove) => {
  path = written(pathOnceMoved(nodes, valuesOf(path), move));
};

const choose = (at: Path) => {
  const node = nodeOf(at);
  if (node === undefined || node.disabled) return;
  const { path: next, submits } = answerToChoice(node, changeOnSelect);
  path = written(next);
  if (submits !== (isLeaf(at) || changeOnSelect)) {
    throw new Error("onlyAnOptionWithoutANextColumnIsChosenUnlessAsked");
  }
  if (!submits) return;
  const before = held === "none" ? null : keyOfPath(valuesOf(held));
  const after = valueOnceSubmitted(before, node.key, deselects);
  if (after !== (deselects && held === at ? null : node.key)) {
    throw new Error("aChosenOptionIsTheValueOrLeavesIt");
  }
  if (takes) held = after === null ? "none" : at;
};

export const next = () => {
  const { index } = placeNow();
  go("next");
  if (placeNow().index < index) throw new Error("theNextOptionIsNeverAbove");
};

export const previous = () => {
  const { index } = placeNow();
  go("previous");
  if (index !== -1 && placeNow().index > index) throw new Error("thePreviousOptionIsNeverBelow");
};

export const first = () => {
  go("first");
};

export const last = () => {
  go("last");
};

export const into = () => {
  const before = path;
  go("into");
  if (path !== before && !path.startsWith(`${before}/`)) {
    throw new Error("theNextColumnIsThatOfTheOption");
  }
};

export const back = () => {
  const before = path;
  go("back");
  const parent = valuesOf(before).slice(0, -1);
  if (path !== (parent.length === 0 ? before : written(parent))) {
    throw new Error("goingBackGivesTheOptionThatOpenedTheColumn");
  }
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
