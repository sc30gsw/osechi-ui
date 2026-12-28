import { flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { formalModels } from "../../../scripts/formal-models.ts";
import {
  booleanIn,
  numberIn,
  numbersIn,
  stringIn,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Combobox, createCombobox } = library;

const graph = await modelGraph(formalModels.combobox);
const where = "the combobox replay";
const none = -1;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const codes: Readonly<Record<string, { readonly code: string; readonly key: string }>> = {
  arrowDown: { code: "ArrowDown", key: "ArrowDown" },
  arrowUp: { code: "ArrowUp", key: "ArrowUp" },
  home: { code: "Home", key: "Home" },
  end: { code: "End", key: "End" },
  enter: { code: "Enter", key: "Enter" },
  space: { code: "Space", key: " " },
  escape: { code: "Escape", key: "Escape" },
};

function modelledCombobox(start: Vars) {
  const targetType = stringIn(start.target, where) === "button" ? "button" : "input";
  const disabled = numbersIn(start.disabled, where);
  const active = numberIn(start.active, where);
  const places = Array.from({ length: numberIn(start.total, where) }, (_, place) => place);
  let clicked = none;
  let store: ReturnType<typeof createCombobox> | undefined;
  function App() {
    const combobox = createCombobox({ loop: booleanIn(start.loop, where) });
    store = combobox;
    return (
      <Combobox
        store={combobox}
        onOptionSubmit={(value) => {
          clicked = Number(value);
        }}
      >
        <Combobox.Target targetType={targetType}>
          {targetType === "button" ? (
            <button type="button" data-testid="target" />
          ) : (
            <input data-testid="target" />
          )}
        </Combobox.Target>
        <Combobox.Dropdown data-testid="dropdown">
          <Combobox.Options data-testid="options">
            {places.map((place) => (
              <Combobox.Option
                value={place}
                active={place === active}
                disabled={disabled.includes(place)}
              />
            ))}
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  }
  const page = shown(() => <App />);
  if (store === undefined) throw new Error("the page made no store.");
  const {
    selectFirstOption,
    selectLastOption,
    toggleDropdown,
    resetSelectedOption,
    updateSelectedOptionIndex,
  } = store;
  const { getSelectedOptionIndex } = store;
  const target = page.get("target");
  const options = [...page.get("options").querySelectorAll('[role="option"]')];
  const settled = () => new Promise((resolve) => setTimeout(resolve));
  const asks: Readonly<Record<string, () => unknown>> = {
    appToggles: () => toggleDropdown(),
    selectFirst: () => selectFirstOption(),
    selectLast: () => selectLastOption(),
    reset: () => resetSelectedOption(),
    askForSelected: () => updateSelectedOptionIndex(),
    askForActive: () => updateSelectedOptionIndex("active"),
    settle: settled,
  };
  return {
    take: async (label: string) => {
      clicked = none;
      const pressed = codes[label];
      if (pressed === undefined) {
        const asked = asks[label]?.();
        if (label === "settle") await asked;
      } else {
        target.dispatchEvent(
          new KeyboardEvent("keydown", { ...pressed, bubbles: true, cancelable: true }),
        );
      }
      flush();
    },
    got: () => ({
      opened: page.get("dropdown").matches(":popover-open"),
      index: getSelectedOptionIndex(),
      mark: options.findIndex((option) => option.hasAttribute("data-combobox-selected")),
      named: options.findIndex(({ id }) => id === target.getAttribute("aria-activedescendant")),
      clicked,
    }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const seenIn = ({ opened, index, mark, clicked }: Vars) => ({
  opened,
  index,
  mark,
  named: opened === true ? mark : none,
  clicked,
});

const loopOn = { input: true, button: false } as const;

for (const target of ["input", "button"] as const) {
  const starts = graph.initial.filter(
    ({ vars }) =>
      stringIn(vars.target, where) === target && booleanIn(vars.loop, where) === loopOn[target],
  );
  test(
    `a Combobox on a target of type ${target}, ${loopOn[target] ? "with" : "without"} a loop, takes every step of its model from every state: whether it is open, the option its store counts from, the one with the mark, the one the target names and the one Enter clicks`,
    { timeout: 120_000 },
    async () => {
      for (const start of starts) {
        using combobox = modelledCombobox(start.vars);
        const trail: string[] = [];
        await takeEveryStep(graph, start, async (edge) => {
          trail.push(edge.label);
          await combobox.take(edge.label);
          const seen = combobox.got();
          const told = seenIn(varsOf(graph, edge.to));
          if (JSON.stringify(seen) !== JSON.stringify(told)) {
            expect(seen, `${start.id}: ${trail.slice(-12).join(", ")}`).toEqual(told);
          }
        });
      }
    },
  );
}
