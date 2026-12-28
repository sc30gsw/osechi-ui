import {
  collapsedPane,
  expandedPane,
  fittedPanes,
  gripAfter,
  type GripSignal,
  type PanesChange,
  panesAtEnd,
  reachOfHandle,
  resetPanes,
  resizedPanes,
} from "#/packages/primitives/src/internal-splitter-decisions.ts";
import type { ShownPanes } from "#/packages/primitives/src/internal-splitter-sizes.ts";
import type { SplitterPanel, SplitterPaneSize } from "#/packages/primitives/src/types.ts";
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
const ends = ["first", "last"] as const;
const total = 6;
const deltas = [-6, -2, -1, 1, 2, 6] as const;
const noPointer = 0;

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
  const takers = panels.map((_panel, pane) =>
    numbersIn(Object.values(vars.takers ?? {})[pane], inPanes),
  );
  const redistribute = stringIn(vars.sharing, inPanes) === "nearest" ? "nearest" : undefined;
  const taken = (label: string, change: PanesChange | undefined): Successor => {
    if (change === undefined) return { label, to: { ...vars, told: [] } };
    const told = change.toggled.map(({ index, collapsed }): TlaValue => [index + 1, collapsed]);
    const to = { sizes: [...change.sizes], before: [...before], takers: [...takers], told };
    for (const toggle of change.toggled) {
      const { index } = toggle;
      to.before[index] = Number(
        toggle.collapsed ? toggle.memory.from[index] : panels[index].defaultSize,
      );
      to.takers[index] = toggle.collapsed ? toggle.memory.receivers.map((pane) => pane + 1) : [];
    }
    return { label, to: { ...vars, ...to } };
  };
  const memoryOf = (pane: number) => ({
    from: sizes.with(pane, before[pane]),
    wasShown: true,
    receivers: takers[pane].map((taker) => taker - 1),
  });

  const at = (handle: number) => ({
    from: sizes,
    current: sizes,
    panels,
    handle,
    ruler: undefined,
  });
  const shown: ShownPanes = {
    sizes,
    panels: panels.map((panel) => {
      const [defaultSize, min, max] = [panel.defaultSize, panel.min, panel.max].map(Number);
      const collapseThreshold = Number(panel.collapseThreshold ?? min);
      return { defaultSize, min, max, collapsible: panel.collapsible === true, collapseThreshold };
    }),
    collapsed: panels.map(({ collapsible }, pane) => collapsible === true && sizes[pane] === 0),
  };
  const hasWholeShare = (handle: number) => {
    const [before, after] = [panels[handle].defaultSize, panels[handle + 1].defaultSize].map(
      Number,
    );
    return ((sizes[handle] + sizes[handle + 1]) * before) % (before + after) === 0;
  };
  const toEnd = (handle: number, end: (typeof ends)[number]) => {
    const change = panesAtEnd(at(handle), end, redistribute);
    const { min, max } = reachOfHandle(shown, handle, redistribute);
    const told = end === "first" ? min : max;
    if (change.sizes[handle] !== told) {
      throw new Error(
        `The ${end} end is at ${change.sizes[handle]}, but the handle tells ${told}.`,
      );
    }
    return taken(`toEnd(${handle + 1},"${end}")`, change);
  };
  const pixels = (size: SplitterPaneSize | undefined) => `${Number(size)}px` as const;
  const inPixels = panels.map(({ defaultSize, min, max, collapsible }) => ({
    defaultSize: pixels(defaultSize),
    min: pixels(min),
    max: pixels(max),
    collapsible,
  }));
  const fitted = fittedPanes(sizes.map(pixels), inPixels, { container: total, rem: 16 });

  return [
    ...handles.flatMap((handle) => [
      ...deltas.map((delta) =>
        taken(`resize(${handle + 1},${delta})`, resizedPanes(at(handle), delta, redistribute)),
      ),
      ...ends.map((end) => toEnd(handle, end)),
      ...(hasWholeShare(handle) ? [taken(`reset(${handle + 1})`, resetPanes(at(handle)))] : []),
    ]),
    {
      label: "fit",
      to: { ...vars, sizes: fitted.map((size) => Number.parseFloat(String(size))), told: [] },
    },
    ...panels.flatMap((_panel, index) => [
      taken(`collapse(${index + 1})`, collapsedPane(sizes, panels, index, undefined)),
      taken(`expand(${index + 1})`, expandedPane(sizes, panels, index, undefined, memoryOf(index))),
    ]),
  ];
}

export function splitterDragSuccessors(vars: Vars, step = gripAfter): Successor[] {
  const holder = numberIn(vars.holder, inDrag);
  const from = numberIn(vars.from, inDrag);
  const resizing = booleanIn(vars.resizing, inDrag);
  const waits = booleanIn(vars.waits, inDrag);
  const at = numbersIn(vars.at, inDrag);
  const last = numberIn(vars.last, inDrag);
  const shown = numberIn(vars.shown, inDrag);
  const grip = holder === noPointer ? undefined : { pointer: holder, resizing, waits };

  const stepped = (kind: GripSignal["kind"], pointer = noPointer): Successor => {
    const places = kind === "move" ? at.with(pointer - 1, 1 - at[pointer - 1]) : at;
    const place = kind === "frame" ? last : (places[pointer - 1] ?? from);
    const signalled = { kind, pointer: kind === "frame" ? holder : pointer };
    const next = step(grip, { ...signalled, isAway: place !== from });
    const isPressed = kind === "press" && next.grip !== grip;
    const held = { from: isPressed ? place : from, last: isPressed ? place : last };
    if (kind === "move" && pointer === holder) held.last = place;
    return {
      label: pointer === noPointer ? kind : `${kind}_${pointer}`,
      to: {
        holder: next.grip?.pointer ?? noPointer,
        ...(next.grip ? held : { from: 0, last: 0 }),
        resizing: next.grip?.resizing ?? false,
        waits: next.grip?.waits ?? false,
        at: places,
        shown: next.resizes ? place : shown,
        starts: next.starts,
        ends: next.ends,
      },
    };
  };

  return [
    ...(["press", "move", "release", "cancel"] as const).flatMap((kind) =>
      pointers.map((pointer) => stepped(kind, pointer)),
    ),
    ...(waits ? [stepped("frame")] : []),
    stepped("letGo"),
  ];
}
