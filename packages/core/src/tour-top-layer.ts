import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";
import { bindPersistentLayer } from "#/src/headless.ts";
import type { TourBase } from "#/src/tour-base.ts";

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

const openModal = "[data-modal-content]:popover-open";

const isAModalOpenOutside = (root: Element) =>
  [...document.querySelectorAll(openModal)].some((element) => !root.contains(element));

export function createTopLayer(
  isShown: Accessor<boolean>,
  { tooltips, beaconTargets }: Pick<TourBase, "tooltips" | "beaconTargets">,
) {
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
    () => ({ element: shown(), dialogs: tooltips(), beacons: beaconTargets() }),
    ({ element, dialogs, beacons }) => {
      const about = [...dialogs.map(({ target }) => target), ...beacons];
      if (element?.isConnected !== true || about.length === 0) return;
      const isUnder = (target: Element | undefined) =>
        target === undefined ? isAModalOpenOutside(element) : isInTheTopLayer(target);
      if (about.some(isUnder)) showAgain(element);
      const heard = new AbortController();
      let focusing: ReturnType<typeof setTimeout> | undefined;
      document.addEventListener(
        "toggle",
        (event) => {
          const opened = event.target;
          if (event.newState !== "open" || !(opened instanceof Element)) return;
          if (element.contains(opened)) return;
          const isCovered = (target: Element | undefined) =>
            target === undefined ? opened.matches(openModal) : opened.contains(target);
          if (!about.some(isCovered)) return;
          showAgain(element);
          const covered = dialogs.findLast(({ target }) => isCovered(target));
          if (covered === undefined) return;
          clearTimeout(focusing);
          focusing = setTimeout(() => covered.element.focus({ preventScroll: true }));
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
