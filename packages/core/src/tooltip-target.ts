import { type Accessor, createEffect, createSignal, onSettled } from "solid-js";

/** @public */
export type TooltipTarget = HTMLElement | string | (() => HTMLElement | null | undefined);

function firstMatch(selector: string): HTMLElement | undefined {
  try {
    return document.querySelector<HTMLElement>(selector) ?? undefined;
  } catch {
    return undefined;
  }
}

export function createTargetElement(
  target: () => TooltipTarget | null | undefined,
): Accessor<HTMLElement | undefined> {
  const [found, setFound] = createSignal<HTMLElement>();
  const [settled, setSettled] = createSignal(false);
  onSettled(() => {
    setSettled(true);
  });
  createEffect(target, (given) => {
    if (typeof given !== "string") return;
    const look = () => setFound(firstMatch(given));
    look();
    const observer = new MutationObserver(look);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributeFilter: ["id", "class"],
    });
    return () => observer.disconnect();
  });
  return () => {
    const given = target();
    if (typeof given === "string") return found();
    if (typeof given !== "function") return given ?? undefined;
    return settled() ? (given() ?? undefined) : undefined;
  };
}

const describedBy = "aria-describedby";

const idsIn = (element: Element) =>
  (element.getAttribute(describedBy) ?? "").split(/\s/).filter(Boolean);

function writeIds(element: Element, ids: readonly string[]): void {
  if (ids.length === 0) element.removeAttribute(describedBy);
  else element.setAttribute(describedBy, ids.join(" "));
}

function addId(element: Element, id: string): void {
  const ids = idsIn(element);
  if (!ids.includes(id)) writeIds(element, [...ids, id]);
}

export function describeWhile(
  shown: () => boolean,
  element: () => HTMLElement | undefined,
  id: () => string,
): void {
  createEffect(
    () => (shown() ? { element: element(), id: id() } : undefined),
    (described) => {
      if (described?.element === undefined) return;
      const { element: target, id: added } = described;
      const describe = () => addId(target, added);
      describe();
      const observer = new MutationObserver(describe);
      observer.observe(target, { attributeFilter: [describedBy] });
      return () => {
        observer.disconnect();
        writeIds(
          target,
          idsIn(target).filter((each) => each !== added),
        );
      };
    },
  );
}
