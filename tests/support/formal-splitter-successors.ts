import {
  collapsedPane,
  expandedPane,
  gripAfter,
  type GripSignal,
  type PaneMemory,
  type PanesChange,
  resizedPanes,
} from "#/packages/primitives/src/internal-splitter-decisions.ts";
import type { SplitterPanel } from "#/packages/primitives/src/types.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  numberIn,
  numbersIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const inPanes = "SplitterPanes";
const inDrag = "SplitterDrag";
const pointers = [1, 2] as const;
const handles = [0, 1] as const;
const deltas = [-6, -2, -1, 1, 2, 6] as const;
const noPointer = 0;

const firstTaker = [2, 1, 2] as const;

const modelledPanes: readonly (readonly SplitterPanel[])[] = [
  [
    { defaultSize: 2, min: 1, max: 6, collapsible: true },
    { defaultSize: 2, min: 1, max: 6 },
    { defaultSize: 2, min: 1, max: 6, collapsible: true },
  ],
  [
    { defaultSize: 2, min: 1, max: 6, collapsible: true, collapseThreshold: 2 },
    { defaultSize: 3, min: 1, max: 6, collapsible: true, collapseThreshold: 2 },
    { defaultSize: 1, min: 0, max: 3 },
  ],
  [
    { defaultSize: 0, min: 2, max: 6, collapsible: true },
    { defaultSize: 4, min: 3, max: 6 },
    { defaultSize: 2, min: 2, max: 6, collapsible: true },
  ],
];

export function splitterPanesSuccessors(vars: Vars): Successor[] {
  const panels = modelledPanes[numberIn(vars.list, inPanes) - 1];
  const sizes = numbersIn(vars.sizes, inPanes);
  const before = numbersIn(vars.before, inPanes);
  const taker = numbersIn(vars.taker, inPanes);
  const redistribute = stringIn(vars.sharing, inPanes) === "nearest" ? "nearest" : undefined;
  const taken = (label: string, change: PanesChange | undefined): Successor => {
    if (change === undefined) return { label, to: { ...vars, told: [] } };
    const told = change.toggled.map(({ index, collapsed }): TlaValue => [index + 1, collapsed]);
    const isOpen = (pane: number) => change.sizes[pane] !== 0;
    const to = {
      sizes: [...change.sizes],
      before: before.map((size, pane) => (isOpen(pane) ? Number(panels[pane].defaultSize) : size)),
      taker: taker.map((held, pane) => (isOpen(pane) ? firstTaker[pane] : held)),
      told,
    };
    for (const memory of change.remembered) {
      to.before[memory.pane] = Number(memory.from[memory.pane]);
      to.taker[memory.pane] = memory.taker + 1;
    }
    return { label, to: { ...vars, ...to } };
  };
  const memoryOf = (pane: number): PaneMemory => ({
    pane,
    from: sizes.with(pane, before[pane]),
    pixels: undefined,
    taker: taker[pane] - 1,
  });

  return [
    ...handles.flatMap((handle) =>
      deltas.map((delta) =>
        taken(
          `resize(${handle + 1},${delta})`,
          resizedPanes(
            { from: sizes, current: sizes, panels, handle, ruler: undefined },
            delta,
            redistribute,
          ),
        ),
      ),
    ),
    ...panels.flatMap((_panel, index) => [
      taken(`collapse(${index + 1})`, collapsedPane(sizes, panels, index, undefined)),
      taken(`expand(${index + 1})`, expandedPane(sizes, panels, index, undefined, memoryOf(index))),
    ]),
  ];
}

export function splitterDragSuccessors(vars: Vars, step = gripAfter): Successor[] {
  const holder = numberIn(vars.holder, inDrag);
  const moved = booleanIn(vars.moved, inDrag);
  const at = numbersIn(vars.at, inDrag);
  const last = numberIn(vars.last, inDrag);
  const shown = numberIn(vars.shown, inDrag);
  const grip = holder === noPointer ? undefined : { pointer: holder, moved };

  const stepped = (label: string, signal: GripSignal, places = at): Successor => {
    const next = step(grip, signal);
    const pointer = "pointer" in signal ? signal.pointer : undefined;
    const isHoldersMove = signal.kind === "move" && pointer === holder;
    const lastMove = isHoldersMove ? places[signal.pointer - 1] : last;
    const position = { nothing: shown, lastMove: last, thisEvent: places[(pointer ?? 1) - 1] };
    return {
      label,
      to: {
        holder: next.grip?.pointer ?? noPointer,
        moved: next.grip?.moved ?? false,
        at: places,
        last: next.starts || next.ends ? 0 : lastMove,
        shown: position[next.resizesTo],
        ends: next.ends,
        starts: next.starts,
      },
    };
  };

  return [
    ...pointers.flatMap((pointer) => {
      const places = at.with(pointer - 1, 1 - at[pointer - 1]);
      return [
        stepped(`press_${pointer}`, { kind: "press", pointer }),
        stepped(`move_${pointer}`, { kind: "move", pointer }, places),
        stepped(`release_${pointer}`, { kind: "release", pointer }),
        stepped(`cancel_${pointer}`, { kind: "cancel", pointer }),
      ];
    }),
    ...(moved ? [stepped("frame", { kind: "frame" })] : []),
    stepped("letGo", { kind: "letGo" }),
  ];
}
