import { isServer, style as writeStyle } from "@solidjs/web";
import { createRenderEffect, merge, omit, untrack } from "solid-js";

type WrittenStyle = Parameters<typeof writeStyle>[1];

type PartProps = Readonly<Record<string, unknown>>;

export type Measure = `--${string}`;

export function keepMeasures(part: PartProps, measures: readonly Measure[]): PartProps {
  if (isServer) return part;
  let element: HTMLElement | undefined;
  let given: WrittenStyle = {};
  let written: WrittenStyle = {};
  const write = () => {
    if (element === undefined) return;
    const { style } = element;
    const measured = measures.map((name) => [name, style.getPropertyValue(name)] as const);
    writeStyle(element, given, written);
    written = given;
    for (const [name, size] of measured) if (size !== "") style.setProperty(name, size);
  };
  createRenderEffect(
    () => part.style as WrittenStyle | undefined,
    (style = {}) => {
      given = style;
      write();
    },
  );
  const own = (made: HTMLElement) => {
    element = made;
    write();
  };
  return merge(omit(part, "style"), { ref: [own, untrack(() => part.ref) ?? []] });
}
