import { For, render } from "@solidjs/web";
import { createSignal, onCleanup } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { GraphEdge } from "../../../scripts/formal/state-graph.ts";
import {
  booleanIn,
  keyOf,
  numberIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "../../../scripts/formal/tla-value.ts";
import { createRovingIndex } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { attached } from "#/tests/support/dom.ts";
import { modelGraph } from "#/tests/support/model-graph.ts";

const graph = await modelGraph("formal/roving-index/RovingIndex.tla.ts");
const where = "the roving index replay";
const none = -1;
const places = [0, 1, 2, 3];

const keys: Readonly<Record<string, KeyboardEventInit>> = {
  next: { key: "ArrowRight" },
  previous: { key: "ArrowLeft" },
  nextInRow: { key: "ArrowRight" },
  previousInRow: { key: "ArrowLeft" },
  below: { key: "ArrowDown" },
  above: { key: "ArrowUp" },
  firstInRow: { key: "Home" },
  lastInRow: { key: "End" },
};

function keyOfPress(name: string, group: string): KeyboardEventInit {
  const whole = { first: "Home", last: "End" }[name];
  return whole === undefined ? keys[name] : { key: whole, ctrlKey: group === "grid" };
}

function disabledIn(vars: Vars): number[] {
  if (!Array.isArray(vars.disabled)) throw new Error(`${where} reads a flag for each item.`);
  return vars.disabled.flatMap((isOff, index) => (booleanIn(isOff, where) ? [index] : []));
}

function modelledGroup(group: string) {
  const calls: number[] = [];
  const [total, setTotal] = createSignal(4);
  const [disabled, setDisabled] = createSignal<readonly number[]>([]);
  const [spreads, setSpreads] = createSignal(true, { ownedWrite: true });
  const roving = mount(() => {
    const created = createRovingIndex({
      total,
      loop: group === "loops",
      columns: group === "grid" ? 2 : undefined,
      isItemDisabled: (index) => disabled().includes(index),
      onFocusChange: (index) => calls.push(index),
    });
    onCleanup(() => setSpreads(false));
    return created;
  });
  const host = attached(document.createElement("div"));
  onTestFinished(
    render(
      () => (
        <For each={places.slice(0, total())}>
          {(place) => (
            <button type="button" {...(spreads() ? roving.getItemProps({ index: place }) : {})}>
              {place}
            </button>
          )}
        </For>
      ),
      host,
    ),
  );
  const items = () => [...host.querySelectorAll("button")];
  const focus = () => items().findIndex((item) => item === document.activeElement);
  const focusOn = (place: number) => {
    if (place !== none) items()[place].focus();
    else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  };
  const acts: Readonly<Record<string, (value: TlaValue) => void>> = {
    press: (name) =>
      items()[focus()].dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          cancelable: true,
          ...keyOfPress(stringIn(name, where), group),
        }),
      ),
    focusOn: (place) => focusOn(Number(place)),
    click: (place) => {
      focusOn(Number(place));
      items()[Number(place)].click();
    },
    setTotal: (count) => setTotal(Number(count)),
    switchItem: (place) =>
      setDisabled((held) =>
        held.includes(Number(place))
          ? held.filter((kept) => kept !== Number(place))
          : [...held, Number(place)],
      ),
  };
  return {
    startAt: (vars: Vars) => {
      setTotal(4);
      setDisabled([]);
      flush();
      roving.setFocusedIndex(numberIn(vars.active, where));
      flush();
      setTotal(numberIn(vars.total, where));
      flush();
      setDisabled(disabledIn(vars));
      flush();
      focusOn(numberIn(vars.focus, where));
      calls.length = 0;
    },
    take: ({ action, parameters: [value] }: GraphEdge) => {
      acts[action](value);
      flush();
    },
    got: () => ({
      active: roving.focusedIndex(),
      tabStops: items().flatMap((item, index) => (item.tabIndex === 0 ? [index] : [])),
      focus: focus(),
      calls: [...calls],
    }),
  };
}

function expectedOf(from: Vars, to: Vars) {
  const [before, active, asked] = [from.active, to.active, to.asked].map((value) =>
    numberIn(value, where),
  );
  const told = asked === none ? before : asked;
  return {
    active,
    tabStops: active < numberIn(to.total, where) ? [active] : [],
    focus: numberIn(to.focus, where),
    calls: [...(asked === none ? [] : [asked]), ...(told === active ? [] : [active])],
  };
}

for (const { group, steps } of [
  { group: "loops", steps: 6446 },
  { group: "ends", steps: 6446 },
  { group: "grid", steps: 7510 },
]) {
  test(
    `every step the roving index model takes in the group that ${group} moves the tab stop and the focus, and calls onFocusChange, as the model says`,
    { tags: ["rule:restated-model-roving-index-tied"] },
    async () => {
      await userEvent.keyboard("{Shift}");
      const page = modelledGroup(group);
      const starts = new Map(
        [...graph.states.values()]
          .filter(({ vars }) => vars.changes === true && stringIn(vars.group, where) === group)
          .map((state) => [keyOf({ ...state.vars, asked: none }), state]),
      );
      const wrong: string[] = [];
      let taken = 0;
      for (const { id, vars } of starts.values()) {
        for (const edge of graph.out.get(id) ?? []) {
          const to = graph.states.get(edge.to)?.vars;
          if (to === undefined) throw new Error(`the model's graph has no state ${edge.to}.`);
          page.startAt(vars);
          page.take(edge);
          taken += 1;
          const got = page.got();
          const expected = expectedOf(vars, to);
          if (keyOf(got) !== keyOf(expected)) {
            wrong.push(`${keyOf(vars)}, ${edge.label}: ${keyOf(got)}, not ${keyOf(expected)}`);
          }
        }
      }
      expect(taken).toBe(steps);
      expect(wrong.slice(0, 3)).toEqual([]);
    },
  );
}
