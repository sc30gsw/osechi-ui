import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type { PopoverTransitionProps } from "#/src/index.ts";
import { ended, endsByHand, movedPartway } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Popover } = library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const node of document.querySelectorAll("[data-osechi-shared-portal-node]")) node.remove();
  expect(gate.finishDescribed()).toEqual([]);
});

function moving(transition: PopoverTransitionProps["transition"]) {
  const [opened, setOpened] = createSignal(false);
  const page = shown(() => (
    <Popover
      opened={opened()}
      transitionProps={{ transition, duration: endsByHand, timingFunction: "linear" }}
    >
      <Popover.Target>
        <button type="button">Target</button>
      </Popover.Target>
      <Popover.Dropdown data-testid="dropdown">Content</Popover.Dropdown>
    </Popover>
  ));
  const isMarked = (name: string) => page.get("dropdown").hasAttribute(`data-${name}-style`);
  return {
    turns: async (next: boolean) => {
      setOpened(next);
      flush();
      await expect.poll(() => page.find("dropdown")).not.toBe(null);
      await expect.poll(() => isMarked("starting") || isMarked("ending") === next).toBe(false);
    },
    moves: (part: number) => movedPartway(page.get("dropdown"), part),
    ends: () => ended(page.get("dropdown")),
    look: () => {
      const { opacity, transform } = getComputedStyle(page.get("dropdown"));
      const { a, f } = new DOMMatrix(transform);
      return { opacity: Number(opacity), scale: a, down: f };
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("a dropdown that slides by its own height and opens again while it leaves goes on from where it is", async () => {
  using dropdown = moving("slide-down");
  await dropdown.turns(true);
  await dropdown.ends();
  await dropdown.turns(false);
  await dropdown.moves(0.35);
  const left = dropdown.look();
  expect(left.down).toBeLessThan(-1);
  await dropdown.turns(true);
  await dropdown.moves(0);
  expect(dropdown.look().down).toBeCloseTo(left.down, 0);
});

test("a dropdown that leaves to no size by a length of the text and is closed again while it comes back shrinks from where it is", async () => {
  using dropdown = moving({
    in: { opacity: "1", transform: "none" },
    out: { opacity: "0", transform: "translateY(1rem) scale(0)" },
    transitionProperty: "opacity, transform",
  });
  await dropdown.turns(true);
  await dropdown.ends();
  await dropdown.turns(false);
  await dropdown.moves(0.35);
  await dropdown.turns(true);
  await dropdown.moves(0.5);
  const back = dropdown.look();
  expect(back.scale).toBeGreaterThan(0.2);
  await dropdown.turns(false);
  await dropdown.moves(0.1);
  const { scale } = dropdown.look();
  expect(scale).toBeGreaterThan(back.scale * 0.8);
  expect(scale).toBeLessThan(back.scale);
});
