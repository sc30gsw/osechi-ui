import { createSignal, flush, For } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type { MenubarController } from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { modelGraph, takeEveryStep, varsOf } from "../../primitives/tests/support/model-graph.ts";
import { parseAction } from "../../../scripts/formal/state-graph.ts";
import { keyOf, type TlaValue, type Vars } from "../../../scripts/formal/tla-value.ts";

const { createMenubar, Menu, Menubar } = library;

const menus = [0, 1, 2] as const;
const closeDelay = 120;

const numberOrNull = (menu: TlaValue | undefined) => (menu === -1 ? null : Number(menu));

function mountedIn(vars: Vars) {
  const owned = vars.owned === true;
  const trigger = vars.trigger === "hover" ? "hover" : "click";
  const [open, setOpen] = createSignal<number | null>(null);
  let grants = true;
  const made: MenubarController[] = [];
  const page = shown(() => {
    const controller = createMenubar({
      openIndex: () => (owned ? open() : undefined),
      onOpenChange: (index) => {
        if (owned && grants) setOpen(index);
      },
      loop: vars.loop === true,
    });
    made.push(controller);
    return (
      <Menubar controller={controller} trigger={trigger}>
        <For each={menus}>
          {(menu) => (
            <Menubar.Menu keepMounted>
              <Menubar.Target data-testid={`target ${menu}`} disabled={vars.off === menu}>
                {menu}
              </Menubar.Target>
              <Menubar.Dropdown data-testid={`list ${menu}`}>
                <Menu.Item>First</Menu.Item>
                <Menu.Item>Last</Menu.Item>
              </Menubar.Dropdown>
            </Menubar.Menu>
          )}
        </For>
      </Menubar>
    );
  });
  flush();
  const [controller] = made;
  const targets = menus.map((menu) => page.get(`target ${menu}`));
  const lists = menus.map((menu) => page.get(`list ${menu}`));
  const steps: Readonly<Record<string, (given: TlaValue) => void>> = {
    press: (menu) => {
      targets[Number(menu)].focus();
      targets[Number(menu)].click();
    },
    enter: (menu) => targets[Number(menu)].dispatchEvent(new MouseEvent("mouseenter")),
    leave: () => targets[0].dispatchEvent(new MouseEvent("mouseleave")),
    delayEnds: () => void vi.advanceTimersByTime(closeDelay),
    pressKey: (given) => {
      const key = typeof given === "string" ? given : "";
      document.activeElement?.dispatchEvent(
        new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    },
    blur: () => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    },
    write: (menu) => void setOpen(numberOrNull(menu)),
    appOpens: (menu) => controller.openMenu(Number(menu), trigger),
    appCloses: () => controller.closeMenu(),
    appFocuses: (menu) => controller.focusMenu(Number(menu)),
    appSteps: (key) =>
      key === "ArrowLeft" ? controller.focusPreviousMenu() : controller.focusNextMenu(),
  };
  return {
    take: (label: string) => {
      const { action, parameters } = parseAction(label);
      grants = parameters.at(-1) !== false;
      steps[action](parameters[0]);
      flush();
    },
    read: () => {
      const active = document.activeElement;
      const onTarget = targets.indexOf(active as HTMLElement);
      const inList = lists.findIndex((list) => list.contains(active));
      const inside = inList === -1 ? "nowhere" : "item";
      return {
        open: targets.findIndex((target) => target.getAttribute("aria-expanded") === "true"),
        source: controller.getOpenSource() ?? "none",
        stop: targets.findIndex(({ tabIndex }) => tabIndex === 0),
        place: onTarget === -1 ? inside : "target",
        focused: Math.max(onTarget, inList, 0),
      };
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

const given = (["click", "hover"] as const).flatMap((trigger) =>
  [true, false].flatMap((loop) => [true, false].map((owned) => ({ trigger, loop, owned }))),
);

test.for(given)(
  "every step the Menubar model takes with trigger $trigger, loop $loop and an app that holds openIndex $owned shows the open menu, what opened it, the target Tab reaches and where the focus is as the model says",
  { tags: ["rule:restated-model-menubar-tied"], timeout: 300_000 },
  async ({ trigger, loop, owned }) => {
    const graph = await modelGraph("formal/menubar/Menubar.tla.ts");
    const isGiven = (vars: Vars) =>
      vars.trigger === trigger && vars.loop === loop && vars.owned === owned;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const taken = new Set<unknown>();
    try {
      for (const start of graph.initial.filter(({ vars }) => isGiven(vars))) {
        using page = mountedIn(start.vars);
        await takeEveryStep(graph, start, async (edge) => {
          page.take(edge.label);
          const { open, source, stop, place, focused } = varsOf(graph, edge.to);
          const before = keyOf(varsOf(graph, edge.from));
          expect(page.read(), `${before}: ${edge.label}`).toEqual({
            open,
            source,
            stop,
            place,
            focused,
          });
          taken.add(edge);
        });
      }
    } finally {
      vi.useRealTimers();
    }
    const asked = [...graph.out].filter(([from]) => isGiven(varsOf(graph, from)));
    expect(taken.size).toBe(asked.flatMap(([, edges]) => edges).length);
  },
);
