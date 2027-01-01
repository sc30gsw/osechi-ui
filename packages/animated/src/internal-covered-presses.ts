import type { PressPlace } from "#/src/internal-scheme-change.ts";

const pressEvents = [
  "pointerdown",
  "touchstart",
  "mousedown",
  "pointerup",
  "mouseup",
  "click",
] as const;

function isOver(element: Element, event: MouseEvent | TouchEvent): boolean {
  const { left, right, top, bottom } = element.getBoundingClientRect();
  const isInside = ({ clientX, clientY }: MouseEvent | Touch) =>
    clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
  return "touches" in event ? Array.from(event.touches).some(isInside) : isInside(event);
}

export function handOnPressesOver(
  button: HTMLElement,
  takes: (place: PressPlace) => boolean,
): () => void {
  const handOn = (event: MouseEvent | TouchEvent) => {
    const place = event.target === document.documentElement ? "cover" : "button";
    if (!takes(place) || !isOver(button, event)) return;
    event.stopImmediatePropagation();
    if (event.type === "mousedown") event.preventDefault();
    if (event.type === "click") button.click();
  };
  const listening = new AbortController();
  for (const type of pressEvents) {
    window.addEventListener(type, handOn, {
      capture: true,
      passive: type === "touchstart",
      signal: listening.signal,
    });
  }
  return () => listening.abort();
}
