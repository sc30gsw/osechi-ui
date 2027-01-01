import { createBorderBox, createMountedParts } from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import { type Accessor, createEffect, createMemo, createSignal } from "solid-js";
import {
  type PlaceOnScreen,
  shiftOntoTheScreen,
  watchPlaceOnScreen,
} from "#/src/internal-expanding-status-place.ts";

const pixels = (length: number) => `${length}px`;

type Box = { readonly width: number; readonly height: number };

type Shown = {
  readonly summary: "shown" | "fades" | "gone";
  readonly style: JSX.CSSProperties;
};

const summaryUnderTheCard = (was: Shown["summary"] | undefined) =>
  was === "shown" ? "fades" : (was ?? "gone");

function createLastBox(keeps: () => boolean) {
  const { ref, width, height } = createBorderBox();
  const box = createMemo<Box | undefined>((last) => {
    const now = { width: width(), height: height() };
    if (now.width > 0) return now;
    return keeps() ? last : undefined;
  });
  return { ref, box };
}

export function createStatusSize(isOpened: Accessor<boolean>) {
  const [status, setStatus] = createSignal<HTMLElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const cards = createMountedParts();
  const waitsForTheCard = () => isOpened() && cards.isAnyMounted();
  const closed = createLastBox(() => true);
  const card = createLastBox(waitsForTheCard);
  const [place, setPlace] = createSignal<PlaceOnScreen | undefined>(undefined);
  createEffect(
    () => (isOpened() ? { element: status(), restartsOn: closed.box() } : undefined),
    (open) =>
      open?.element === undefined ? undefined : watchPlaceOnScreen(open.element, setPlace),
  );
  const shown = createMemo<Shown | undefined>((was) => {
    const small = closed.box();
    const large = isOpened() ? card.box() : undefined;
    const from = place();
    const shift = large && from && shiftOntoTheScreen(large.width, from);
    const isReady = was !== undefined || !waitsForTheCard() || shift !== undefined;
    if (small === undefined || !isReady) return undefined;
    const surface = large ?? small;
    return {
      summary: large === undefined ? "shown" : summaryUnderTheCard(was?.summary),
      style: {
        "--expanding-status-closed-height": pixels(small.height),
        "--expanding-status-closed-width": pixels(small.width),
        "--expanding-status-shift": pixels(shift ?? 0),
        "--expanding-status-shown-height": pixels(surface.height),
        "--expanding-status-shown-width": pixels(surface.width),
      },
    };
  });
  return {
    setStatus: (element: HTMLElement) => {
      setStatus(element);
    },
    setSummary: closed.ref,
    setDetails: card.ref,
    holdCard: cards.join,
    isMeasured: () => Boolean(shown()),
    summary: () => shown()?.summary ?? "shown",
    style: () => shown()?.style ?? {},
  };
}
