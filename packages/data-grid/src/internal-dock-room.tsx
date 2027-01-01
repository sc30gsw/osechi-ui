import type { JSX } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";

const oneLine = "var(--data-grid-dock-height)";

export function DockRoom(): JSX.Element {
  const [height, setHeight] = createSignal(oneLine);
  let room: HTMLDivElement | undefined;
  onSettled(() => {
    const bar = room?.previousElementSibling;
    if (!bar) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const measured = entry?.borderBoxSize[0]?.blockSize;
      setHeight(measured === undefined ? oneLine : `${measured}px`);
    });
    observer.observe(bar);
    return () => observer.disconnect();
  });
  return (
    <div
      ref={(element) => {
        room = element;
      }}
      style={{ height: `calc(${height()} + var(--data-grid-dock-gap))` }}
    />
  );
}
