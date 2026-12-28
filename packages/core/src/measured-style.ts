import { isServer, style as writeStyle } from "@solidjs/web";
import { createRenderEffect, merge, omit, untrack } from "solid-js";

type WrittenStyle = Parameters<typeof writeStyle>[1];

type PartProps = Readonly<Record<string, unknown>>;

export type Measure = `--${string}`;

function isHiddenByItsCaller(element: HTMLElement): boolean {
  const hidden = element.getAttribute("hidden");
  element.removeAttribute("hidden");
  const { display } = getComputedStyle(element);
  if (hidden !== null) element.setAttribute("hidden", hidden);
  return display === "none";
}

export function keepMeasures(
  part: PartProps,
  measures: readonly Measure[],
  block: () => boolean = () => false,
): PartProps {
  let element: HTMLElement | undefined;
  let given: WrittenStyle = {};
  let written: WrittenStyle = {};
  let expanding = false;
  let laidOutAsBlock = false;
  const write = () => {
    if (element === undefined) return;
    const { style } = element;
    const measured = measures.map((name) => [name, style.getPropertyValue(name)] as const);
    writeStyle(element, given, written);
    written = given;
    if (laidOutAsBlock && typeof given === "object") {
      style.removeProperty("display");
      style.setProperty("display", given.display ?? "");
    }
    for (const [name, size] of measured) if (size !== "") style.setProperty(name, size);
    laidOutAsBlock = expanding && !isHiddenByItsCaller(element);
    if (laidOutAsBlock) style.setProperty("display", "block", "important");
  };
  createRenderEffect(
    () => ({ style: part.style as WrittenStyle | undefined, block: block() }),
    ({ style = {}, block: asBlock }) => {
      given = style;
      expanding = asBlock;
      write();
    },
  );
  if (isServer) return part;
  const own = (made: HTMLElement) => {
    element = made;
    written = {};
    write();
  };
  return merge(omit(part, "style"), { ref: [own, untrack(() => part.ref) ?? []] });
}
