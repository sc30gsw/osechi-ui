import { expect, test } from "vite-plus/test";
import { moveContentIn } from "#/src/internal-swap-motion.ts";

test("moves nothing where the dialog's transition has no computed length", () => {
  const root = document.createElement("div");
  root.innerHTML =
    '<div data-slot="dialog-content"><div data-slot="dialog-description"></div></div>';
  const content = root.firstElementChild;
  if (!(content instanceof HTMLElement)) throw new Error("the root has no content");
  expect(getComputedStyle(content).transitionDuration).toBe("");
  moveContentIn(root, "forward");
  expect(root.getAnimations({ subtree: true })).toEqual([]);
});
