import { expect, test } from "vite-plus/test";
import { menuAfterDelay, menuAnswer, type MenuState } from "#/src/menu-states.ts";

const [closed, open, pinned] = [
  { opened: false, pinned: false },
  { opened: true, pinned: false },
  { opened: true, pinned: true },
] as const satisfies readonly MenuState[];

const clicked = { trigger: "click", disabled: false } as const;
const hovered = { trigger: "click-hover", disabled: false } as const;

test.each([
  ["a press on the target of a closed menu", "target-press", closed, clicked, "open", false],
  ["a press on the target of an open menu", "target-press", open, clicked, "close", false],
  ["a press on an item of a pinned menu", "item-press", pinned, hovered, "close", false],
  ["a dismissal of a pinned menu", "dismissal", pinned, hovered, "close", false],
  ["an agent that opens a closed menu", "agent-open", closed, hovered, "open", false],
  ["an agent that opens a pinned menu", "agent-open", pinned, hovered, "open", true],
] as const)("%s (%s) is answered", (_what, ask, state, settings, does, stays) => {
  expect(menuAnswer(ask, state, settings)).toEqual({ does, pinned: stays });
});

test("a delay that ends changes an enabled menu that is not there yet, and keeps the pin only of one that opens", () => {
  const waiting = { opened: false, pinned: true };
  const disabled = { ...hovered, disabled: true };
  expect(menuAfterDelay("open", waiting, hovered)).toEqual({ does: "open", pinned: true });
  expect(menuAfterDelay("open", waiting, disabled)).toEqual({ does: "nothing", pinned: false });
  expect(menuAfterDelay("open", pinned, hovered)).toEqual({ does: "nothing", pinned: true });
  expect(menuAfterDelay("close", pinned, hovered)).toEqual({ does: "close", pinned: false });
  expect(menuAfterDelay("close", waiting, hovered)).toEqual({ does: "nothing", pinned: false });
});
