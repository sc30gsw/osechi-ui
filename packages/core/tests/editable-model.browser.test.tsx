import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { modelGraph, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { type GraphEdge, parseAction } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  recordIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";

const { createEditable, Editable } = (await import("#/dist/index.js")) as typeof Library;

const values = await modelGraph("formal/editable/EditableValue.tla.ts");
const focuses = await modelGraph("formal/editable/EditableFocus.tla.ts");
const where = "the editable replay";
const nothing = -1;

type ModelGraph = Awaited<ReturnType<typeof modelGraph>>;

type Page = {
  readonly take: (label: string) => void;
  readonly shows: () => unknown;
  readonly modelled: (to: Vars) => unknown;
  readonly dispose: () => void;
};

function pathsFrom(graph: ModelGraph, start: string): ReadonlyMap<string, readonly GraphEdge[]> {
  const paths = new Map<string, readonly GraphEdge[]>([[start, []]]);
  for (const [id, path] of paths) {
    for (const edge of graph.out.get(id) ?? []) {
      if (!paths.has(edge.to)) paths.set(edge.to, [...path, edge]);
    }
  }
  return paths;
}

function differenceAfter(graph: ModelGraph, edge: GraphEdge, page: Page): string[] {
  page.take(edge.label);
  const got = JSON.stringify(page.shows());
  const says = JSON.stringify(page.modelled(varsOf(graph, edge.to)));
  return got === says
    ? []
    : [
        `from ${keyOf(varsOf(graph, edge.from))}, ${edge.label}: got ${got}, the model says ${says}`,
      ];
}

function replayed(graph: ModelGraph, open: (start: Vars) => Page): string[] {
  const left = new Map([...graph.out].map(([id, edges]) => [id, [...edges]]));
  const next = (id: string) => left.get(id)?.pop();
  const walk = (page: Page, first: GraphEdge): string[] => {
    const wrong: string[] = [];
    for (let edge: GraphEdge | undefined = first; edge !== undefined; edge = next(edge.to)) {
      wrong.push(...differenceAfter(graph, edge, page));
    }
    return wrong;
  };
  const wrong: string[] = [];
  for (const start of graph.initial) {
    for (const [id, path] of pathsFrom(graph, start.id)) {
      for (let edge = next(id); edge !== undefined; edge = next(id)) {
        const page = open(start.vars);
        for (const { label } of path) page.take(label);
        wrong.push(...walk(page, edge));
        page.dispose();
      }
    }
  }
  expect([...left.values()].flat(), "the steps not taken").toEqual([]);
  return wrong;
}

const calledNothing = () => ({
  onChange: nothing,
  onEditingChange: "none",
  commits: nothing,
  reverts: nothing,
});

function valuePage(start: Vars): Page {
  const valueKeeper = stringIn(start.valueKeeper, where);
  const editingKeeper = stringIn(start.editingKeeper, where);
  const firstValue = String(numberIn(start.value, where));
  const firstEditing = booleanIn(start.editing, where);
  const [value, setValue] = createSignal(firstValue);
  const [editing, setEditing] = createSignal(firstEditing);
  const [locked, setLocked] = createSignal(booleanIn(start.locked, where));
  let called = calledNothing();
  let editable: Library.EditableController | undefined;
  const host = document.createElement("div");
  const dispose = render(() => {
    editable = createEditable({
      ...(valueKeeper === "own" ? { defaultValue: firstValue } : { value }),
      ...(editingKeeper === "own" ? { defaultEditing: firstEditing } : { editing }),
      disabled: locked,
      onChange: (next) => {
        called.onChange = Number(next);
        if (valueKeeper === "takes") setValue(next);
      },
      onEditingChange: (next) => {
        called.onEditingChange = String(next);
        if (editingKeeper === "takes") setEditing(next);
      },
      onValueCommit: (next) => {
        called.commits = Number(next);
      },
      onValueRevert: (next) => {
        called.reverts = Number(next);
      },
    });
    return undefined;
  }, host);
  flush();
  const page = () => {
    if (editable === undefined) throw new Error("the page did not render.");
    return editable;
  };
  const steps: Readonly<Record<string, (value: string) => void>> = {
    edit: () => page().edit(),
    submit: () => page().submit(),
    cancel: () => page().cancel(),
    lockFlip: () => setLocked((held) => !held),
    set: (next) => page().setValue(next),
    setThenSubmit: (next) => {
      page().setValue(next);
      page().submit();
    },
    write: (next) => setValue(next),
    appOpens: () => setEditing(true),
    appCloses: () => setEditing(false),
  };
  return {
    dispose,
    take: (label) => {
      const { action, parameters } = parseAction(label);
      const step = steps[action];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      called = calledNothing();
      step(parameters.map(String).join());
      flush();
    },
    shows: () => [Number(page().value()), page().editing(), called],
    modelled: (to) => {
      const says = recordIn(to.called, where);
      return [
        numberIn(to.value, where),
        booleanIn(to.editing, where),
        {
          onChange: says.onChange,
          onEditingChange: says.onEditingChange,
          commits: says.commits,
          reverts: says.reverts,
        },
      ];
    },
  };
}

function focusPage(start: Vars): Page {
  const locked = booleanIn(start.locked, where);
  const withFinal = booleanIn(start.final, where);
  const host = document.createElement("div");
  document.body.append(host);
  let ended = "none";
  let final: HTMLElement | undefined;
  let outside: HTMLElement | undefined;
  const disposeTree = render(
    () => (
      <>
        <button ref={(element) => (outside = element)}>Outside</button>
        <button ref={(element) => (final = element)}>Final</button>
        <Editable
          defaultValue="Tea"
          defaultEditing={booleanIn(start.editing, where)}
          activationMode={stringIn(start.activation, where) as Library.EditableActivationMode}
          submitMode={stringIn(start.submitMode, where) as Library.EditableSubmitMode}
          readOnly={locked}
          onValueCommit={() => (ended = "submit")}
          onValueRevert={() => (ended = "cancel")}
          {...(withFinal ? { finalFocusRef: () => final } : {})}
        >
          <Editable.Input data-testid="field" />
          <Editable.Preview data-testid="preview" />
          <Editable.EditTrigger data-testid="edit">Edit</Editable.EditTrigger>
          <Editable.SubmitTrigger data-testid="submit">Save</Editable.SubmitTrigger>
          <Editable.CancelTrigger data-testid="cancel">Cancel</Editable.CancelTrigger>
        </Editable>
      </>
    ),
    host,
  );
  flush();
  if (!booleanIn(start.editing, where)) outside?.focus();
  const part = (name: string) => {
    const element = host.querySelector<HTMLElement>(`[data-testid="${name}"]`);
    if (element === null) throw new Error(`the page shows no ${name}.`);
    return element;
  };
  const presses = (element: HTMLElement) => {
    const goesOn = element.dispatchEvent(
      new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
    );
    if (goesOn) {
      const takes = element.closest<HTMLElement>("button, input, [tabindex]");
      if (takes === null) (document.activeElement as HTMLElement | null)?.blur();
      else takes.focus();
      flush();
    }
    if (element.isConnected) element.click();
  };
  const key = (element: HTMLElement, name: string) =>
    element.dispatchEvent(
      new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }),
    );
  const steps: Readonly<Record<string, () => void>> = {
    tabToPreview: () => part("preview").focus(),
    clickPreview: () => presses(part("preview")),
    dblclickPreview: () =>
      part("preview").dispatchEvent(new MouseEvent("dblclick", { bubbles: true })),
    keyOnPreview: () => key(part("preview"), "Enter"),
    pressEdit: () => presses(part("edit")),
    tabToTrigger: () => part("submit").focus(),
    tabToField: () => part("field").focus(),
    leave: () => outside?.focus(),
    keyEnter: () => key(part("field"), "Enter"),
    keyEscape: () => key(part("field"), "Escape"),
    pressSubmit: () => presses(part("submit")),
    pressCancel: () => presses(part("cancel")),
  };
  const placeOf = (focused: Element | null) => {
    if (focused === outside) return "outside";
    if (focused === final) return "final";
    const id = focused?.getAttribute("data-testid") ?? "nowhere";
    return ["edit", "submit", "cancel"].includes(id) ? "trigger" : id;
  };
  return {
    dispose: () => {
      disposeTree();
      host.remove();
    },
    take: (label) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      ended = "none";
      step();
      flush();
    },
    shows: () => [
      host.querySelector('[data-testid="field"]') !== null,
      placeOf(document.activeElement),
      ended,
    ],
    modelled: (to) => [
      booleanIn(to.editing, where),
      stringIn(to.focus, where),
      stringIn(to.ended, where),
    ],
  };
}

test(
  "every step the editable value model takes gives the value, the editing state and the callbacks it says",
  { tags: ["rule:restated-model-editable-tied"] },
  () => {
    expect(replayed(values, valuePage).slice(0, 5)).toEqual([]);
  },
);

test(
  "every step the editable focus model takes leaves the focus where it says, in the edit it says",
  { tags: ["rule:restated-model-editable-tied"] },
  () => {
    expect(replayed(focuses, focusPage).slice(0, 5)).toEqual([]);
  },
);
