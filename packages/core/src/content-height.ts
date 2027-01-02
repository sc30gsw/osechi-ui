import { createElementSize } from "@osechi/primitives";
import { type Accessor, createSignal, onSettled, type Ref } from "solid-js";

export function createContentHeight(): [ref: Ref<HTMLDivElement>, height: Accessor<number>] {
  const size = createElementSize<HTMLDivElement>();
  let content: HTMLDivElement | undefined;
  const [height, setHeight] = createSignal(() => Math.round(size.height()));
  onSettled(() => {
    if (content !== undefined) setHeight(content.offsetHeight);
  });
  return [[size.ref, (element) => (content = element)], height];
}
