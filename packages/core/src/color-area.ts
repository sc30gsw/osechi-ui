import type { JSX } from "@solidjs/web";
import { createColorDrag, isShortcut } from "#/src/color-drag.ts";
import { convertHsvaTo, type HsvaColor } from "#/src/color-values.ts";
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
  const { active, ref, moveByKey } = createColorDrag<AreaPlace>({
    valueAt: ({ x, y }) => ({ s: held(x * 100), v: held((1 - y) * 100) }),
    onChange: given.onChange,
    onChangeEnd: given.onChangeEnd,
  });
  return {
    active,
    ref,
    onKeyDown: (event) => {
      const move = placeAfterKey.get(event.key);
      if (move === undefined || isShortcut(event)) return;
      const { s, v } = move(given.color());
      moveByKey(event, { s: held(s), v: held(v) });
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
