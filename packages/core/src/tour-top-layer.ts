import { type Accessor, createEffect, createMemo, createSignal, untrack } from "solid-js";
import { bindPersistentLayer } from "#/src/headless.ts";

function showAgain(root: HTMLElement): void {
  const focused = document.activeElement;
  root.hidePopover();
  root.showPopover();
  if (focused instanceof HTMLElement && focused !== document.activeElement) {
    focused.focus({ preventScroll: true });
  }
}

const isInTheTopLayer = (element: Element) =>
  element.closest(":popover-open, dialog:modal") !== null;

type TopLayer = {
  readonly isShown: Accessor<boolean>;
  readonly target: Accessor<Element | undefined>;
  readonly tooltip: Accessor<HTMLElement | undefined>;
};

export function createTopLayer({ isShown, target, tooltip }: TopLayer) {
  const [root, setRoot] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
  const shown = createMemo(() => (isShown() ? root() : undefined));
  createEffect(shown, (element) => {
    if (element?.isConnected !== true) return;
    element.showPopover();
    return () => {
      if (element.isConnected) element.hidePopover();
    };
  });
  const about = createMemo(target);
  createEffect(
    () => ({ element: shown(), about: about() }),
    ({ element, about }) => {
      if (element?.isConnected !== true || about === undefined) return;
      if (isInTheTopLayer(about)) showAgain(element);
      const heard = new AbortController();
      let focusing: ReturnType<typeof setTimeout> | undefined;
      document.addEventListener(
        "toggle",
        (event) => {
          const opened = event.target;
          if (event.newState !== "open" || !(opened instanceof Element)) return;
          if (!opened.contains(about)) return;
          showAgain(element);
          clearTimeout(focusing);
          focusing = setTimeout(() => untrack(tooltip)?.focus({ preventScroll: true }));
        },
        { capture: true, signal: heard.signal },
      );
      return () => {
        heard.abort();
        clearTimeout(focusing);
      };
    },
  );
  return setRoot;
}

export function createPersistentLayer(): (element: HTMLElement | SVGElement) => void {
  const [layer, setLayer] = createSignal<HTMLElement | SVGElement | undefined>(undefined, {
    ownedWrite: true,
  });
  createEffect(layer, (element) => element && bindPersistentLayer(element));
  return setLayer;
}
