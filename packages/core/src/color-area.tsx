import { createMove } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { convertHsvaTo, type HsvaColor } from "#/src/color-values.ts";
import { afterSignal, type SliderDrag, type SliderSignal } from "#/src/slider-states.ts";
import { clampTo } from "#/src/slider-values.ts";

export type AreaPlace = Pick<HsvaColor, "s" | "v">;

type AreaGiven = {
  readonly color: () => HsvaColor;
  readonly focusable: () => boolean;
  readonly label: () => string | undefined;
  readonly onChange: (place: AreaPlace) => void;
  readonly onChangeEnd: (place: AreaPlace) => void;
};

type ColorArea = {
  readonly active: () => boolean;
  readonly ref: JSX.HTMLAttributes<HTMLDivElement>["ref"];
  readonly onKeyDown: (event: KeyboardEvent) => void;
  readonly attributes: Pick<
    JSX.HTMLAttributes<HTMLDivElement>,
    | "aria-label"
    | "aria-valuemax"
    | "aria-valuemin"
    | "aria-valuenow"
    | "aria-valuetext"
    | "role"
    | "tabindex"
  >;
};

const keyStep = 5;

const placeAfterKey = new Map<string, (place: AreaPlace) => AreaPlace>([
  ["ArrowRight", ({ s, v }) => ({ s: s + keyStep, v })],
  ["ArrowLeft", ({ s, v }) => ({ s: s - keyStep, v })],
  ["ArrowUp", ({ s, v }) => ({ s, v: v + keyStep })],
  ["ArrowDown", ({ s, v }) => ({ s, v: v - keyStep })],
  ["Home", ({ v }) => ({ s: 0, v })],
  ["End", ({ v }) => ({ s: 100, v })],
]);

const held = (share: number) => Math.round(clampTo(share, { from: 0, to: 100 }));

export function createColorArea(given: AreaGiven): ColorArea {
  const state: { drag: SliderDrag<AreaPlace> } = { drag: "resting" };
  const take = (signal: SliderSignal<AreaPlace>) => {
    const { drag, change, end } = afterSignal(state.drag, signal, false);
    state.drag = drag;
    if (change !== undefined) given.onChange(change);
    if (end !== undefined) given.onChangeEnd(end);
  };
  const { ref, active } = createMove<HTMLDivElement>(
    ({ x, y }) => take({ name: "drag", to: { s: held(x * 100), v: held((1 - y) * 100) } }),
    {
      shouldStart: (event) => !("button" in event && event.button !== 0),
      onScrubStart: () => take({ name: "press" }),
      onScrubEnd: () => take({ name: "release" }),
    },
  );
  return {
    active,
    ref,
    onKeyDown: (event) => {
      const move = placeAfterKey.get(event.key);
      if (move === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      const { s, v } = move(given.color());
      take({ name: "key", to: { s: held(s), v: held(v) } });
    },
    get attributes() {
      return {
        role: "slider",
        tabindex: given.focusable() ? 0 : -1,
        "aria-label": given.label(),
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": Math.round(given.color().s),
        "aria-valuetext": convertHsvaTo("rgba", given.color()),
      } as const;
    },
  };
}
