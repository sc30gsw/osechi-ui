import { expect } from "vite-plus/test";
import type { Props, Rendered } from "#/spec/format.ts";
import { settled } from "#/spec/shared.ts";

export const sizes = { xs: "14px", sm: "16px", md: "20px", lg: "24px", xl: "30px" } as const;

export function inputOf(root: Element): HTMLInputElement {
  const input = root.querySelector<HTMLInputElement>('input[type="checkbox"]');
  if (input === null) throw new Error("The root holds no checkbox.");
  return input;
}

export const boxOf: (root: Element) => HTMLElement = inputOf;

export function dashOrTick(root: Element): "dash" | "tick" | "nothing" {
  const icon = root.querySelector("svg");
  const drawn = icon?.firstElementChild;
  if (icon === null || !(drawn instanceof SVGGraphicsElement)) return "nothing";
  const room = icon.parentElement as HTMLElement;
  if (settled(room, "opacity") === "0") return "nothing";
  const { width, height } = drawn.getBBox();
  return height < width / 4 ? "dash" : "tick";
}

export function checkedIcon(props: Props): () => SVGElement {
  return () => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("data-custom", props["indeterminate"] === true ? "dash" : "tick");
    icon.setAttribute("width", String(props["width"]));
    icon.setAttribute("height", String(props["height"]));
    return icon;
  };
}

export async function noViolationInAnyState({ axe, update }: Pick<Rendered, "axe" | "update">) {
  for (const state of [{}, { checked: true }, { indeterminate: true }, { disabled: true }]) {
    update(state);
    expect(await axe(), JSON.stringify(state)).toEqual([]);
  }
}
