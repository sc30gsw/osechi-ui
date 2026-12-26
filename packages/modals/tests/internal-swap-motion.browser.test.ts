import { expect, test } from "vite-plus/test";
import { Modal } from "@osechi/core";
import { moveContentIn } from "#/src/internal-swap-motion.ts";

test("moves nothing where the dialog's transition has no computed length", () => {
  const root = document.createElement("div");
  root.innerHTML = `<div class="${Modal.Content.classes.root}"><div class="${Modal.Body.classes.root}"></div></div>`;
  const content = root.firstElementChild;
  if (!(content instanceof HTMLElement)) throw new Error("the root has no content");
  expect(getComputedStyle(content).transitionDuration).toBe("");
  moveContentIn(root, "forward");
  expect(root.getAnimations({ subtree: true })).toEqual([]);
});
