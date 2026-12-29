import type { JSX } from "@solidjs/web";
import type { CompiledPart } from "@osechi/core/authoring";
import { defaultRadius } from "@osechi/core/authoring/default-radius.stylex";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createSignal, For } from "solid-js";
import type { StyledPart } from "#/src/internal-date-list.tsx";
import type { PickerPreset, PickerPresetPart } from "#/src/internal-picker-settings.ts";
import type { DatePickerType } from "#/src/types.ts";

const styles = stylex.create({
  root: {},
  box: {
    "--preset-font-size": {
      default: "calc(var(--picker-control-size, 2.25rem) * 7 / 18 - 0.125rem)",
      '[data-size="xs"]': `calc(${tokens["--osechi-font-size-xs"]} - 0.125rem)`,
      '[data-size="sm"]': `calc(${tokens["--osechi-font-size-sm"]} - 0.125rem)`,
      '[data-size="md"]': `calc(${tokens["--osechi-font-size-md"]} - 0.125rem)`,
      '[data-size="lg"]': `calc(${tokens["--osechi-font-size-lg"]} - 0.125rem)`,
      '[data-size="xl"]': `calc(${tokens["--osechi-font-size-xl"]} - 0.125rem)`,
    },
    display: "flex",
    fontSize: "var(--preset-font-size)",
  },
  presetsList: {
    borderInlineEndColor: tokens["--osechi-color-border"],
    borderInlineEndStyle: "solid",
    borderInlineEndWidth: "0.0625rem",
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    marginInlineEnd: "0.5em",
    paddingInlineEnd: "0.5em",
  },
  presetButton: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover": { default: null, "@media (hover: hover)": tokens["--osechi-color-default"] },
      ":active": tokens["--osechi-color-default"],
    },
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-2xl"]})`,
    borderStyle: "none",
    borderWidth: 0,
    color: tokens["--osechi-color-text"],
    cursor: "pointer",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: "inherit",
    lineHeight: 1.5,
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: "0.52em",
    paddingInline: "0.8em",
    textAlign: "start",
    touchAction: "manipulation",
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: {
      default: "background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-smooth"],
    whiteSpace: "nowrap",
  },
});

export const presetStyles: { readonly [Part in "root" | "box" | PickerPresetPart]: CompiledPart } =
  styles;

type PickerPresetsProps = {
  presets: readonly PickerPreset<DatePickerType>[];
  part: (name: PickerPresetPart) => StyledPart;
  onChoose: (value: PickerPreset<DatePickerType>["value"]) => void;
};

const keepFocusWhereItIs = (event: MouseEvent) => event.preventDefault();

const stepOf: Readonly<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowUp: -1 };

export function PickerPresets(props: PickerPresetsProps): JSX.Element {
  const [reached, setReached] = createSignal(0);
  const buttons: HTMLButtonElement[] = [];
  const stop = () => Math.min(reached(), props.presets.length - 1);
  const move = (event: KeyboardEvent, from: number) => {
    const step = stepOf[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const to = from + step;
    if (to >= 0 && to < props.presets.length) buttons[to].focus();
  };
  return (
    <div {...props.part("presetsList")}>
      <For each={props.presets} keyed={false}>
        {(preset, index) => (
          <button
            {...props.part("presetButton")}
            ref={(button) => {
              buttons[index] = button;
            }}
            type="button"
            data-preset=""
            tabindex={index === stop() ? 0 : -1}
            onClick={() => props.onChoose(preset().value)}
            onFocus={() => setReached(index)}
            onKeyDown={(event) => move(event, index)}
            onMouseDown={keepFocusWhereItIs}
          >
            {preset().label}
          </button>
        )}
      </For>
    </div>
  );
}
