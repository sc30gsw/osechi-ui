import { flush } from "solid-js";

type Hears = (press: Event) => void;

const hearing = new Set<Hears>();
const told = new WeakSet<Event>();

export function tellSwallowedPress(press: Event | undefined): void {
  if (press?.type !== "pointerdown" || told.has(press)) return;
  told.add(press);
  for (const hears of [...hearing].toReversed()) hears(press);
  flush();
}

function tellIfSwallowed(press: PointerEvent): void {
  if (press.defaultPrevented) tellSwallowedPress(press);
}

export function hearSwallowedPresses(hears: Hears): () => void {
  if (hearing.size === 0) document.addEventListener("pointerdown", tellIfSwallowed, true);
  hearing.add(hears);
  return () => {
    hearing.delete(hears);
    if (hearing.size === 0) document.removeEventListener("pointerdown", tellIfSwallowed, true);
  };
}
