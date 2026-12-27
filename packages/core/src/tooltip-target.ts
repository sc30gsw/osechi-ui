import { createMutationObserverTarget } from "@osechi/primitives";
import { type Accessor, createEffect, createSignal, onSettled, untrack } from "solid-js";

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
  const [found, setFound] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const [settled, setSettled] = createSignal(false);
  onSettled(() => {
    setSettled(true);
  });
  const selector = () => {
    const given = target();
    return typeof given === "string" ? given : undefined;
  };
  const lookAgain = () => {
    const wanted = untrack(selector);
    if (wanted !== undefined) setFound(firstMatch(wanted));
  };
  createEffect(selector, lookAgain);
  createMutationObserverTarget(
    lookAgain,
    { childList: true, subtree: true, attributeFilter: ["id", "class"] },
    () => {
      const given = selector();
      return given === undefined ? undefined : document.documentElement;
    },
  );
  return () => {
    const given = target();
    if (typeof given === "string") return found();
    if (typeof given !== "function") return given ?? undefined;
    return settled() ? (given() ?? undefined) : undefined;
  };
}

const describedBy = "aria-describedby";

const idsIn = (element: Element) =>
  (element.getAttribute(describedBy) ?? "").split(/\s+/).filter(Boolean);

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
      addId(target, added);
      return () =>
        writeIds(
          target,
          idsIn(target).filter((each) => each !== added),
        );
    },
  );
  createMutationObserverTarget(
    ([record]) => {
      if (record?.target instanceof Element) addId(record.target, untrack(id));
    },
    { attributeFilter: [describedBy] },
    () => (shown() ? element() : undefined),
  );
}
