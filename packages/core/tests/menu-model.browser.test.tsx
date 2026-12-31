import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type { MenuProps } from "#/src/index.ts";
import { library, logged, shown } from "#/tests/popover-pages.tsx";
import {
  modelGraph,
  pathBetween,
  reachedFrom,
  varsOf,
} from "../../primitives/tests/support/model-graph.ts";
import { booleanIn, stringIn, type Vars } from "../../../scripts/formal/tla-value.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Menu } = library;

const modelled = await modelGraph("formal/menu/Menu.tla.ts");
const where = "the menu replay";
const kernelAlone = "agentOpens";
const graph = {
  ...modelled,
  out: new Map(
    [...modelled.out].map(([from, edges]) => [
      from,
      edges.filter(({ label }) => label !== kernelAlone),
    ]),
  ),
};
const delay = 5000;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
  vi.useRealTimers();
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

const nextTask = () =>
  new Promise<void>((resolve) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      resolve();
    };
    port2.postMessage(null);
  });

const is = (vars: Vars, name: string) => booleanIn(vars[name], where);

function modelledMenu(start: Vars) {
  const log = logged();
  const appAgrees = is(start, "appAgrees");
  const [disabled, setDisabled] = createSignal(false);
  const [held, setHeld] = createSignal(false);
  const page = shown(() => (
    <>
      <button data-testid="beside" type="button">
        Beside
      </button>
      <Menu
        {...(appAgrees ? {} : { opened: held() })}
        disabled={disabled()}
        trigger={stringIn(start.trigger, where) as NonNullable<MenuProps["trigger"]>}
        openDelay={is(start, "delayed") ? delay : 0}
        closeDelay={is(start, "delayed") ? delay : 0}
        transitionProps={{ duration: 0 }}
        onOpen={log.say("open")}
        onClose={log.say("close")}
      >
        <Menu.Target>
          <button data-testid="target" type="button">
            Target
          </button>
        </Menu.Target>
        <Menu.Dropdown data-testid="dropdown">
          <Menu.Item data-testid="item">Item</Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </>
  ));
  const mouse = (name: string, type: string, bubbles = false) =>
    void page.get(name).dispatchEvent(new MouseEvent(type, { bubbles }));
  const steps: Readonly<Record<string, () => void>> = {
    pressTarget: () => page.get("target").click(),
    enterTarget: () => mouse("target", "mouseenter"),
    leaveTarget: () => mouse("target", "mouseleave"),
    enterDropdown: () => mouse("dropdown", "mouseenter"),
    leaveDropdown: () => mouse("dropdown", "mouseleave"),
    pressItem: () => page.get("item").click(),
    dismiss: () => mouse("beside", "mousedown", true),
    delayEnds: () => vi.advanceTimersByTime(delay),
    switchDisabled: () => void setDisabled((before) => !before),
    appSwitches: () => void setHeld((before) => !before),
  };
  return {
    take: async (label: string) => {
      const step = steps[label];
      if (step === undefined) throw new Error(`the page takes no step ${label}.`);
      log.said.length = 0;
      step();
      flush();
      vi.advanceTimersByTime(1);
      await nextTask();
      flush();
    },
    waitsForNothing: () => {
      const before = log.said.length;
      vi.advanceTimersByTime(delay);
      flush();
      return log.said.length === before;
    },
    got: () => ({
      shown: page.find("dropdown")?.matches(":popover-open") === true,
      expanded: page.get("target").hasAttribute("data-expanded"),
      told: [...log.said],
    }),
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

function expectedOf(vars: Vars) {
  const told = stringIn(vars.told, where);
  return {
    shown: is(vars, "opened") && !is(vars, "disabled"),
    expanded: is(vars, "opened"),
    told: told === "none" ? [] : [told],
  };
}

for (const start of graph.initial) {
  const { trigger, delayed, appAgrees } = start.vars;
  test(
    `every step the Menu model takes with trigger ${stringIn(trigger, where)}, delays ${booleanIn(delayed, where)} and an app that agrees ${booleanIn(appAgrees, where)} shows the menu and calls onOpen and onClose as the model says`,
    { tags: ["rule:restated-model-menu-tied"] },
    async () => {
      for (const from of reachedFrom(graph, start.id)) {
        const path = pathBetween(graph, start.id, from);
        for (const edge of graph.out.get(from) ?? []) {
          using menu = modelledMenu(start.vars);
          for (const { label } of path) await menu.take(label);
          await menu.take(edge.label);
          const steps = [...path, edge].map(({ label }) => label).join(", ");
          const after = varsOf(graph, edge.to);
          expect(menu.got(), steps).toEqual(expectedOf(after));
          if (stringIn(after.waiting, where) === "none") {
            expect(menu.waitsForNothing(), `${steps}: nothing waits`).toBe(true);
          }
        }
      }
    },
  );
}
