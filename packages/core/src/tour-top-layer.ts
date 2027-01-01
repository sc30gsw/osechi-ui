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

const modal = "[data-modal-content]";

const holdsAModal = (element: Element) =>
  element.matches(modal) || element.querySelector(modal) !== null;

const isAModalOpen = () =>
  [...document.querySelectorAll(modal)].some((element) => isInTheTopLayer(element));

type TopLayer = {
  readonly isShown: Accessor<boolean>;
  readonly targets: Accessor<readonly (Element | undefined)[]>;
  readonly tooltip: Accessor<HTMLElement | undefined>;
};

export function createTopLayer({ isShown, targets, tooltip }: TopLayer) {
  const [root, setRoot] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
  const shown = createMemo(() => (isShown() ? root() : undefined));
  createEffect(shown, (element) => {
    if (element?.isConnected !== true) return;
    element.showPopover();
    return () => {
      if (element.isConnected) element.hidePopover();
    };
  });
  createEffect(
    () => ({ element: shown(), about: targets() }),
    ({ element, about }) => {
      if (element?.isConnected !== true || about.length === 0) return;
      const isUnder = (target: Element | undefined) =>
        target === undefined ? isAModalOpen() : isInTheTopLayer(target);
      if (about.some(isUnder)) showAgain(element);
      const heard = new AbortController();
      let focusing: ReturnType<typeof setTimeout> | undefined;
      document.addEventListener(
        "toggle",
        (event) => {
          const opened = event.target;
          if (event.newState !== "open" || !(opened instanceof Element)) return;
          const isCovering = (target: Element | undefined) =>
            target === undefined ? holdsAModal(opened) : opened.contains(target);
          if (!about.some(isCovering)) return;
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
