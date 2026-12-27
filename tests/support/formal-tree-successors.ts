import {
  noTreeDrag,
  type TreeDrag,
  treeDragAfter,
  type TreeDragEvent,
  treeDropOn,
} from "#/packages/core/src/tree-drag-states.ts";
import type { TreeDragDropPayload } from "#/packages/core/src/tree-data.ts";
import {
  treeKeyStep,
  treeRangeStarts,
  type TreeRow,
  treeSelectionAfter,
  type TreeSelectionEvent,
} from "#/packages/core/src/tree-key-states.ts";
import {
  loadsOnExpand,
  notLoaded,
  treeExpansionAfter,
  type TreeExpansionEvent,
  type TreeLoad,
  treeLoadAfter,
} from "#/packages/core/src/tree-load-states.ts";
import {
  type TreeMove,
  treeMoveAfter,
  treeMoveDrops,
  treeMoveFrom,
} from "#/packages/core/src/tree-move-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  numbersIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "Tree";
const none = 0;

const ascending = (values: readonly number[]) => values.toSorted((one, other) => one - other);
const numberOf = (value: string | null | undefined) => Number(value ?? none);

const keyNodes = [
  { value: "1", level: 1, hasChildren: true, above: [] },
  { value: "2", level: 2, hasChildren: true, above: [1] },
  { value: "3", level: 3, hasChildren: false, above: [1, 2] },
  { value: "4", level: 1, hasChildren: false, above: [] },
];

const keysKernel = { treeKeyStep, treeSelectionAfter };

export function treeKeysSuccessors(
  vars: Vars,
  changed: Partial<typeof keysKernel> = {},
): Successor[] {
  const code = { ...keysKernel, ...changed };
  const multiple = booleanIn(vars.multiple, where);
  const expanded = numbersIn(vars.expanded, where);
  const focused = numberIn(vars.focused, where);
  const anchorNode = numberIn(vars.anchor, where);
  const selection = {
    selected: numbersIn(vars.selected, where).map(String),
    anchor: anchorNode === none ? null : String(anchorNode),
  };
  const rows: TreeRow[] = keyNodes
    .filter(({ above }) => above.every((node) => expanded.includes(node)))
    .map((node) => ({ ...node, expanded: expanded.includes(Number(node.value)) }));
  const order = rows.map(({ value }) => value);
  const at = order.indexOf(String(focused));

  const step = (label: string, to: Vars): Successor => ({ label, to: { ...vars, ...to } });
  const selects = (event: TreeSelectionEvent): Vars => {
    const { selected, anchor } = code.treeSelectionAfter(selection, event, multiple);
    return { selected: ascending(selected.map(Number)), anchor: numberOf(anchor) };
  };
  const opens = (node: number, open: boolean): Vars => ({
    expanded: open ? ascending([...expanded, node]) : expanded.filter((each) => each !== node),
  });
  const toggles = ({ value, hasChildren, expanded: isOpen }: TreeRow): Vars =>
    hasChildren ? opens(Number(value), !isOpen) : {};
  const activates = (row: TreeRow): Vars => ({
    ...toggles(row),
    ...selects({ type: "select", value: row.value }),
    focused: Number(row.value),
  });
  const pressed = (key: string, shiftKey = false): Vars => {
    const asked = code.treeKeyStep(key, rows, at);
    if (asked === undefined) return {};
    if (typeof asked === "string") return opens(focused, asked === "expand");
    const row = rows[asked];
    if (row === undefined) return {};
    return {
      focused: Number(row.value),
      ...(treeRangeStarts({ shiftKey }, { multiple, anchor: selection.anchor })
        ? selects({ type: "range", value: row.value, order })
        : {}),
    };
  };

  return [
    ...rows.flatMap((row) => [
      step(`click_${row.value}`, activates(row)),
      step(
        `shiftClick_${row.value}`,
        treeRangeStarts({ shiftKey: true }, { multiple, anchor: selection.anchor })
          ? {
              ...selects({ type: "range", value: row.value, order }),
              focused: Number(row.value),
            }
          : activates(row),
      ),
    ]),
    ...["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft", "Home", "End"].map((key) =>
      step(`press_${key}`, pressed(key)),
    ),
    ...["ArrowDown", "ArrowUp"].map((key) => step(`shiftPress_${key}`, pressed(key, true))),
    step("press_Enter", activates(rows[at])),
    step("press_Space", toggles(rows[at])),
    ...(selection.selected.includes(String(focused))
      ? [step("appDeselects", selects({ type: "deselect", value: String(focused) }))]
      : []),
    step("appToggles", selects({ type: "toggle", value: String(focused) })),
    step("appClears", selects({ type: "clear" })),
  ];
}

const told = { onNodeExpand: "expand", onNodeCollapse: "collapse" } as const;

export function treeLoadSuccessors(
  vars: Vars,
  loadAfter: typeof treeLoadAfter = treeLoadAfter,
): Successor[] {
  const expanded = booleanIn(vars.expanded, where);
  const known = booleanIn(vars.known, where);
  const load: TreeLoad = {
    ...notLoaded(),
    status: stringIn(vars.status, where) as TreeLoad["status"],
    stale: booleanIn(vars.stale, where),
  };
  const step = (label: string, next: TreeLoad, to: Vars): Successor => ({
    label,
    to: { ...vars, told: "nothing", asked: false, ...next, ...to },
  });
  const asks = (label: string, wanted: boolean, to: Vars): Successor => {
    const next = wanted ? loadAfter(load, "request") : load;
    return step(label, next, { ...to, asked: next !== load });
  };
  const moves = (event: TreeExpansionEvent): Successor => {
    const { expanded: open, calls } = treeExpansionAfter(expanded, event);
    return asks(event, open && loadsOnExpand(load, !known), {
      expanded: open,
      told: calls === null ? "nothing" : told[calls],
    });
  };
  return [
    moves("expand"),
    moves("collapse"),
    moves("toggle"),
    asks("expandAll", loadsOnExpand(load, !known), { expanded: true }),
    asks("load", true, {}),
    step("invalidate", loadAfter(load, "invalidate"), {}),
    ...(load.status === "loading"
      ? [
          step("resolveWithChildren", loadAfter(load, "resolve"), { known: true }),
          step("resolveWithout", loadAfter(load, "resolve"), {}),
          step("reject", loadAfter(load, "reject"), {}),
        ]
      : []),
  ];
}

const carriedBy = (node: string) => (node === "1" ? ["1", "2"] : [node]);

const tupleOf = (payload: TreeDragDropPayload | null | undefined): TlaValue[] =>
  !payload ? [] : [Number(payload.draggedNode), Number(payload.targetNode), payload.position];

export function treeDragSuccessors(
  vars: Vars,
  dragAfter: typeof treeDragAfter = treeDragAfter,
): Successor[] {
  const byHandle = booleanIn(vars.byHandle, where);
  const valueIn = (name: string) => {
    const node = numberIn(vars[name], where);
    return node === none ? null : String(node);
  };
  const target = valueIn("target");
  const drag: TreeDrag = {
    ...noTreeDrag(),
    handle: valueIn("handle"),
    dragged: valueIn("dragged"),
    over:
      target === null
        ? null
        : {
            value: target,
            position: stringIn(vars.position, where) as TreeDragDropPayload["position"],
          },
  };
  const step = (label: string, event: TreeDragEvent, dropped: TlaValue[] = []): Successor => {
    const { handle, dragged, over } = dragAfter(drag, event);
    return {
      label,
      to: {
        byHandle,
        handle: numberOf(handle),
        dragged: numberOf(dragged),
        target: numberOf(over?.value),
        position: over?.position ?? "none",
        dropped,
      },
    };
  };
  const over = (value: string, position: TreeDragDropPayload["position"] | "refused") =>
    ({
      type: "over",
      value,
      position,
      carried: drag.dragged !== null && carriedBy(drag.dragged).includes(value),
    }) as const;
  return [
    ...["1", "2", "3"].flatMap((value) => [
      ...(byHandle ? [step(`grab_${value}`, { type: "grab", value })] : []),
      step(`start_${value}`, { type: "start", value, byHandle }),
      step(`over_${value}`, over(value, "before")),
      step(`overTheEnd_${value}`, over(value, value === "1" ? "inside" : "after")),
      step(`refused_${value}`, over(value, "refused")),
      step(`leave_${value}`, { type: "leave", value }),
      step(`drop_${value}`, { type: "drop" }, tupleOf(treeDropOn(drag, value))),
    ]),
    ...(drag.handle === null ? [] : [step("release", { type: "release" })]),
    step("end", { type: "end" }),
  ];
}

const moveRows = [
  { value: "1", level: 1, hasChildren: true },
  { value: "2", level: 2, hasChildren: false },
  { value: "3", level: 2, hasChildren: false },
  { value: "4", level: 1, hasChildren: true },
];

export const refusedBy: Readonly<Record<string, TreeDragDropPayload["position"] | undefined>> = {
  everything: undefined,
  nothingInside: "inside",
  nothingAfter: "after",
};

const moveKernel = { treeMoveAfter, treeMoveDrops };

export function treeMoveSuccessors(
  vars: Vars,
  changed: Partial<typeof moveKernel> = {},
): Successor[] {
  const code = { ...moveKernel, ...changed };
  const refused = refusedBy[stringIn(vars.policy, where)];
  const allows = ({ position }: TreeDragDropPayload) => position !== refused;
  const moved = numberIn(vars.moved, where);
  const markNode = numberIn(vars.target, where);
  const step = (
    label: string,
    move: TreeMove | undefined,
    dropped: TreeDragDropPayload | null = null,
  ): Successor => ({
    label,
    to: {
      policy: vars.policy,
      moved: numberOf(move?.value),
      gap: move?.slot.gap ?? 0,
      depth: move?.slot.depth ?? 0,
      target: numberOf(move?.mark?.targetNode),
      position: move?.mark?.position ?? "none",
      dropped: tupleOf(dropped),
    },
  });
  if (moved === none) {
    return moveRows.flatMap(({ value }) => {
      const start = treeMoveFrom(moveRows, value);
      if (start === undefined) return [];
      return ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].map((key) =>
        step(`pickUp_${value}_${key}`, code.treeMoveAfter(start, key, moveRows, allows)),
      );
    });
  }
  const move: TreeMove = {
    value: String(moved),
    slot: { gap: numberIn(vars.gap, where), depth: numberIn(vars.depth, where) },
    mark:
      markNode === none
        ? null
        : {
            draggedNode: String(moved),
            targetNode: String(markNode),
            position: stringIn(vars.position, where) as TreeDragDropPayload["position"],
          },
  };
  return [
    ...["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].map((key) =>
      step(`press_${key}`, code.treeMoveAfter(move, key, moveRows, allows)),
    ),
    step("escape", undefined),
    step("leave", undefined),
    step("enter", undefined, code.treeMoveDrops(move, moveRows, allows)),
  ];
}
