import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { flatPage, treePage } from "#/tests/tree-pages.tsx";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  numberIn,
  booleansIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const where = "the Tree replay";
const tags = ["rule:restated-model-tree-tied"];

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

type Modelled = Disposable & {
  readonly take: (action: string, on: string, key: string) => void | Promise<void>;
  readonly got: () => Vars;
  readonly told: (vars: Vars) => Vars;
};

async function replay(
  model: string,
  isPlayed: (vars: Vars) => boolean,
  open: () => Modelled,
  isAsked?: (label: string) => boolean,
) {
  const graph = await modelGraph(model);
  const starts = graph.initial.filter(({ vars }) => isPlayed(vars));
  expect(starts).toHaveLength(1);
  const [start] = starts;
  using page = open();
  const trail: string[] = [];
  const take = async ({ label, action, parameters, to }: GraphEdge) => {
    trail.push(label);
    const [on = "", key = ""] = parameters.map(String);
    await page.take(action, on, key);
    const seen = page.got();
    const told = page.told(varsOf(graph, to));
    if (JSON.stringify(seen) !== JSON.stringify(told)) {
      expect(seen, trail.slice(-12).join(", ")).toEqual(told);
    }
  };
  const isPlayedHere = ({ label }: GraphEdge) => isAsked === undefined || isAsked(label);
  expect([...graph.out.values()].flat().some(isPlayedHere)).toBe(true);
  await takeEveryStep(graph, start, take, isPlayedHere);
}

const node = (value: number, more: Partial<Library.TreeNodeData> = {}) => ({
  value: String(value),
  label: `Node ${value}`,
  ...more,
});

const ascending = (values: readonly string[]) =>
  values.map(Number).toSorted((one, other) => one - other);

const nodesIn = (value: TlaValue) =>
  booleansIn(value, where).flatMap((isIn, at) => (isIn ? [at + 1] : []));

const keysData = [node(1, { children: [node(2, { children: [node(3)] })] }), node(4)];

type Page = Pick<ReturnType<typeof treePage>, "get" | "labelOf" | "store" | "focused"> & Disposable;

function keysPage(page: Page): Modelled {
  page.get("1").focus();
  const { store } = page;
  const focused = () => page.focused() ?? "";
  const press = (key: string, shiftKey: boolean) =>
    page.get(focused()).dispatchEvent(
      new KeyboardEvent("keydown", {
        key: key === "Space" ? " " : key,
        shiftKey,
        bubbles: true,
        cancelable: true,
      }),
    );
  const click = (value: string, shiftKey: boolean) =>
    page
      .labelOf(value)
      .dispatchEvent(new MouseEvent("click", { shiftKey, bubbles: true, cancelable: true }));
  const steps: Readonly<Record<string, (on: string) => unknown>> = {
    click: (value) => click(value, false),
    shiftClick: (value) => click(value, true),
    press: (key) => press(key, false),
    shiftPress: (key) => press(key, true),
    appDeselects: () => store.deselect(focused()),
    appToggles: () => store.toggleSelected(focused()),
    appClears: () => store.clearSelected(),
  };
  return {
    take: async (action, on) => {
      steps[action](on);
      flush();
      await Promise.resolve();
      flush();
    },
    got: () => ({
      expanded: ascending(["1", "2"].filter((value) => store.expandedState()[value] === true)),
      selected: ascending(store.selectedState()),
      anchor: Number(store.anchorNode() ?? 0),
      focused: Number(focused()),
      stops: ["1", "2", "3", "4"].filter(
        (value) =>
          document.querySelector(`[role="treeitem"][data-value="${value}"][tabindex="0"]`) !== null,
      ),
    }),
    told: (vars) => ({
      expanded: nodesIn(vars.expanded),
      selected: nodesIn(vars.selected),
      anchor: numberIn(vars.anchor, where),
      focused: numberIn(vars.focused, where),
      stops: [String(numberIn(vars.focused, where))],
    }),
    [Symbol.dispose]: () => page[Symbol.dispose](),
  };
}

const keysPages = {
  Tree: (multiple: boolean) =>
    treePage({ store: { multiple }, tree: { data: keysData, selectOnClick: true } }),
  "a list of FlatTreeNode": () => flatPage({ data: keysData, node: { selectOnClick: true } }),
};

test(
  "Tree with one node selected at most takes every step of its model of presses, keys and calls from the app",
  { tags, timeout: 120_000 },
  () =>
    replay(
      "formal/tree/TreeKeys.tla.ts",
      (vars) => !booleanIn(vars.multiple, where),
      () => keysPage(keysPages.Tree(false)),
    ),
);

const isNamed = (pattern: RegExp) => (label: string) => pattern.test(label);
const notNamed = (pattern: RegExp) => (label: string) => !pattern.test(label);

for (const [steps, isAsked] of [
  ["press of a key without Shift", isNamed(/^press\(/)],
  ["press of a key with Shift", isNamed(/^shiftPress\(/)],
  ["click", isNamed(/^(click|shiftClick)\(/)],
  ["call from the app", notNamed(/^(press|shiftPress|click|shiftClick)\(/)],
] as const) {
  test(
    `Tree with several nodes selected at most takes every ${steps} of its model`,
    { tags, timeout: 120_000 },
    () =>
      replay(
        "formal/tree/TreeKeys.tla.ts",
        (vars) => booleanIn(vars.multiple, where),
        () => keysPage(keysPages.Tree(true)),
        isAsked,
      ),
  );
}

test(
  "a list of FlatTreeNode takes every step that the model of Tree takes with one node selected at most",
  { tags, timeout: 120_000 },
  () =>
    replay(
      "formal/tree/TreeKeys.tla.ts",
      (vars) => !booleanIn(vars.multiple, where),
      () => keysPage(keysPages["a list of FlatTreeNode"]()),
    ),
);

test(
  "Tree asks for the children of a node, tells the app and shows a load and its failure as the model says",
  { tags, timeout: 120_000 },
  () =>
    replay(
      "formal/tree/TreeLoad.tla.ts",
      () => true,
      () => {
        const heard = { asked: false, told: "nothing", known: false };
        let load: { readonly done: () => void; readonly fail: (error: Error) => void } | undefined;
        const page = treePage({
          store: {
            onLoadChildren: () => {
              heard.asked = true;
              return new Promise((done, fail) => {
                load = { done, fail };
              });
            },
            onNodeExpand: () => {
              heard.told = "expand";
            },
            onNodeCollapse: () => {
              heard.told = "collapse";
            },
          },
          tree: { data: [node(1, { hasChildren: true })] },
        });
        const { store } = page;
        const steps: Readonly<Record<string, () => unknown>> = {
          expand: () => store.expand("1"),
          collapse: () => store.collapse("1"),
          toggle: () => page.labelOf("1").click(),
          expandAll: () => store.expandAllNodes(),
          load: () => void store.loadNode("1"),
          resolveWithChildren: async () => {
            heard.known = true;
            await page.setProps({ data: [node(1, { children: [node(2)] })] });
            load?.done();
          },
          resolveWithout: () => load?.done(),
          reject: () => load?.fail(new Error("offline")),
          invalidate: () => store.invalidateNode("1"),
        };
        return {
          take: async (action) => {
            Object.assign(heard, { asked: false, told: "nothing" });
            await steps[action]();
            await page.settled();
          },
          got: () => ({
            expanded: page.get("1").getAttribute("aria-expanded") === "true",
            loading: page.get("1").getAttribute("aria-busy") === "true",
            failed: store.getNodeLoadError("1") !== null,
            shown: page.find("2") !== null,
            asked: heard.asked,
            told: heard.told,
          }),
          told: (vars) => {
            const expanded = booleanIn(vars.expanded, where);
            const status = stringIn(vars.status, where);
            return {
              expanded,
              loading: status === "loading",
              failed: status === "failed",
              shown: expanded && booleanIn(vars.known, where),
              asked: booleanIn(vars.asked, where),
              told: stringIn(vars.told, where),
            };
          },
          [Symbol.dispose]: () => page[Symbol.dispose](),
        };
      },
    ),
);

const marksOf = (page: Page & { readonly host: HTMLElement }, dropped: readonly TlaValue[]) => {
  const over = page.host.querySelector("[data-drag-over]");
  return {
    dragged: Number(
      page.host.querySelector('[role="treeitem"][data-dragging]')?.getAttribute("data-value") ?? 0,
    ),
    target: Number(over?.getAttribute("data-value") ?? 0),
    position: over?.getAttribute("data-drag-over") ?? "none",
    dropped: [...dropped],
  };
};

const tupleOf = ({ draggedNode, targetNode, position }: Library.TreeDragDropPayload) => [
  Number(draggedNode),
  Number(targetNode),
  position,
];

for (const byHandle of [false, true]) {
  test(
    `Tree marks and drops a node dragged by ${byHandle ? "its handle" : "its row"} as the model says`,
    { tags, timeout: 120_000 },
    () =>
      replay(
        "formal/tree/TreeDrag.tla.ts",
        (vars) => booleanIn(vars.byHandle, where) === byHandle,
        () => {
          let refuses = false;
          let dropped: TlaValue[] = [];
          const page = treePage({
            store: { initialExpandedState: { "1": true } },
            tree: {
              data: [node(1, { children: [node(2)] }), node(3)],
              withDragHandle: byHandle,
              allowDrop: () => !refuses,
              onDragDrop: (payload) => {
                dropped = tupleOf(payload);
              },
              ...(byHandle
                ? {
                    renderNode: (row) => (
                      <div {...row.elementProps}>
                        <span {...row.dragHandleProps} data-handle="" />
                        {row.node.label}
                      </div>
                    ),
                  }
                : {}),
            },
          });
          const drag = (type: string, value: string, at = 0) => {
            const row = page.labelOf(value);
            const { top, height } = row.getBoundingClientRect();
            row.dispatchEvent(
              new DragEvent(type, {
                bubbles: true,
                cancelable: true,
                clientY: top + height * at,
                dataTransfer: new DataTransfer(),
              }),
            );
          };
          const steps: Readonly<Record<string, (value: string) => unknown>> = {
            grab: (value) =>
              page
                .labelOf(value)
                .querySelector("[data-handle]")
                ?.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })),
            release: () => window.dispatchEvent(new MouseEvent("mouseup")),
            start: (value) => drag("dragstart", value),
            over: (value) => drag("dragover", value, 0.1),
            overTheEnd: (value) => drag("dragover", value, 0.9),
            refused: (value) => {
              refuses = true;
              drag("dragover", value, 0.1);
              refuses = false;
            },
            leave: (value) => drag("dragleave", value),
            drop: (value) => drag("drop", value),
            end: () => drag("dragend", "3"),
          };
          return {
            take: (action, on) => {
              dropped = [];
              steps[action](on);
              flush();
            },
            got: () => marksOf(page, dropped),
            told: ({ dragged, target, position, dropped: fell }) => ({
              dragged,
              target,
              position,
              dropped: fell,
            }),
            [Symbol.dispose]: () => page[Symbol.dispose](),
          };
        },
      ),
  );
}

const refusedBy: Readonly<Record<string, string | undefined>> = {
  everything: undefined,
  nothingInside: "inside",
  nothingAfter: "after",
};

for (const [policy, refused] of Object.entries(refusedBy)) {
  test(
    `Tree moves a node with the keyboard as the model says when allowDrop refuses ${refused === undefined ? "no place" : `a drop ${refused} a node`}`,
    { tags, timeout: 120_000 },
    () =>
      replay(
        "formal/tree/TreeMove.tla.ts",
        (vars) => stringIn(vars.policy, where) === policy,
        () => {
          let dropped: TlaValue[] = [];
          const page = treePage({
            store: { initialExpandedState: { "1": true } },
            tree: {
              data: [node(1, { children: [node(2), node(3)] }), node(4, { hasChildren: true })],
              allowDrop: ({ position }) => position !== refused,
              onDragDrop: (payload) => {
                dropped = tupleOf(payload);
              },
            },
          });
          const press = (key: string, ctrlKey = false) =>
            document.activeElement?.dispatchEvent(
              new KeyboardEvent("keydown", { key, ctrlKey, bubbles: true, cancelable: true }),
            );
          const steps: Readonly<Record<string, (on: string, key: string) => unknown>> = {
            pickUp: (value, key) => {
              page.get(value).focus();
              press(key, true);
            },
            press: (key) => press(key),
            escape: () => press("Escape"),
            enter: () => press("Enter"),
            leave: () => {
              if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
            },
          };
          return {
            take: (action, on, key) => {
              dropped = [];
              steps[action](on, key);
              flush();
            },
            got: () => marksOf(page, dropped),
            told: ({ moved, target, position, dropped: fell }) => ({
              dragged: moved,
              target,
              position,
              dropped: fell,
            }),
            [Symbol.dispose]: () => page[Symbol.dispose](),
          };
        },
      ),
  );
}
