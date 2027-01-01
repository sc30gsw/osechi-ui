import type { JSX } from "@solidjs/web";
import { createSignal, onSettled } from "solid-js";

const oneLine = "calc(var(--data-grid-toolbar-control-height) + 1rem)";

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
      style={{
        height: `calc(${height()} + 0.5rem + max(0.5rem, env(safe-area-inset-bottom, 0px)))`,
      }}
    />
  );
}
