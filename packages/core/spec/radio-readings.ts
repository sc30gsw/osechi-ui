import { expect } from "vite-plus/test";
import type { Props, Rendered } from "#/spec/format.ts";
import { settled } from "#/spec/shared.ts";

export const sizes = { xs: "14px", sm: "16px", md: "20px", lg: "24px", xl: "30px" } as const;

export function inputOf(root: Element): HTMLInputElement {
  const input = root.querySelector<HTMLInputElement>('input[type="radio"]');
  if (input === null) throw new Error("The root holds no radio.");
  return input;
}

export const circleOf: (root: Element) => HTMLElement = inputOf;

export function dotIn(root: Element): "dot" | "nothing" {
  const drawn = root.querySelector("svg circle");
  const room = drawn?.closest("svg")?.parentElement;
  return room && settled(room, "opacity") === "1" ? "dot" : "nothing";
}

export function customIcon(props: Props): SVGElement {
  const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  icon.setAttribute("data-custom", "");
  icon.setAttribute("width", String(props["width"]));
  icon.setAttribute("height", String(props["height"]));
  return icon;
}

export async function noViolationInAnyState({ axe, update }: Pick<Rendered, "axe" | "update">) {
  for (const state of [{}, { checked: true }, { disabled: true }]) {
    update(state);
    expect(await axe(), JSON.stringify(state)).toEqual([]);
  }
}
