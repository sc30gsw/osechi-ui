import { callEach } from "#/src/call-each.ts";

type Hears = (press: Event) => void;

const hearing = new Set<Hears>();
const told = new WeakSet<Event>();

export function tellSwallowedPress(press: Event | undefined): void {
  if (press?.type !== "pointerdown" || !press.defaultPrevented || told.has(press)) return;
  told.add(press);
  callEach([...hearing].toReversed().map((hears) => () => hears(press)));
}

export function hearSwallowedPresses(hears: Hears): () => void {
  if (hearing.size === 0) document.addEventListener("pointerdown", tellSwallowedPress, true);
  hearing.add(hears);
  return () => {
    hearing.delete(hears);
    if (hearing.size === 0) document.removeEventListener("pointerdown", tellSwallowedPress, true);
  };
}
