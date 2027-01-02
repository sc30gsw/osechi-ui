import * as stylex from "@stylexjs/stylex";
import { createEyeDropper } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, onCleanup, Show, untrack } from "solid-js";
import { agentField } from "#/src/agent-fields.ts";
import { callHandler } from "#/src/call-handler.ts";
import { convertHsvaTo, isColorOrEmpty, isColorValid, parseColor } from "#/src/color-values.ts";
import {
  EyeDropperButton,
  pickerClasses,
  PlacesTheDropdown,
  WithColorDropdown,
} from "#/src/color-input-parts.tsx";
import { colorInputVariables } from "#/src/ColorInput.variables.ts";
import type { ColorPickerProps } from "#/src/ColorPicker.tsx";
import { ColorSwatch } from "#/src/ColorSwatch.tsx";
import type { IconButtonProps } from "#/src/IconButton.tsx";
import { GivenOr } from "#/src/given-or.tsx";
import { InputBase } from "#/src/InputBase.tsx";
import { type InputBaseOwnProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PopoverProps } from "#/src/popover.tsx";
import { createShownValue } from "#/src/shown-value.ts";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {
    "--ci-button-size": {
      default: "1.625rem",
      '[data-size="xs"]': "1.375rem",
      '[data-size="md"]': "1.75rem",
      '[data-size="lg"]': "2rem",
      '[data-size="xl"]': "2.5rem",
    },
    "--ci-eye-dropper-icon-size": {
      default: "1rem",
      '[data-size="xs"]': "0.875rem",
      '[data-size="md"]': "1.125rem",
      '[data-size="lg"]': "1.25rem",
      '[data-size="xl"]': "1.375rem",
    },
    "--ci-preview-size": {
      default: "1.125rem",
      '[data-size="xs"]': "1rem",
      '[data-size="md"]': "1.375rem",
      '[data-size="lg"]': "1.75rem",
      '[data-size="xl"]': "2.25rem",
    },
  },
  dropdown: { paddingBlock: "0.5rem", paddingInline: "0.5rem" },
  colorPreview: { aspectRatio: "1", flex: "0 0 var(--ci-preview-size)" },
  eyeDropperButton: { flex: "0 0 var(--ai-size, var(--ci-button-size))" },
  eyeDropperIcon: {
    height: "var(--ci-eye-dropper-icon-size)",
    width: "var(--ci-eye-dropper-icon-size)",
  },
  preview: {},
  body: {},
  sliders: {},
  slider: {},
  sliderOverlay: {},
  thumb: {},
  saturation: {},
  saturationOverlay: {},
  swatches: {},
  swatch: {},
});

export type ColorInputProps = ElementProps<
  "input",
  typeof styles,
  Omit<InputBaseOwnProps, "pointer"> & {
    children?: never;
    readonly?: never;
    /** The text in the field. While it is given, the app keeps it and `onChange` asks for each change. */
    value?: string;
    /** The text the field starts with when no `value` is given, empty unless given. */
    defaultValue?: string;
    /** How a picked colour is written, `hex` unless given. Typed text stays as it is, and a swatch gives its own text. `hexa`, `rgba` and `hsla` add a slider for the opacity. A change writes the colour again and calls `onChange`. */
    format?: ColorPickerProps["format"];
    /** Colours the user can choose with one press. */
    swatches?: ColorPickerProps["swatches"];
    /** How many swatches a row holds, 10 unless given. */
    swatchesPerRow?: ColorPickerProps["swatchesPerRow"];
    /** The accessible name of the area of saturation and brightness. */
    saturationLabel?: ColorPickerProps["saturationLabel"];
    /** The accessible name of the slider of the hue. */
    hueLabel?: ColorPickerProps["hueLabel"];
    /** The accessible name of the slider of the opacity. */
    alphaLabel?: ColorPickerProps["alphaLabel"];
    /** `false` leaves only the swatches, and no dropdown without them. */
    withPicker?: boolean;
    /** Called with the colour in `format` at each typed text that is a colour, when a drag in the dropdown ends, at a press of a swatch, whose text comes as it is when `parseColor` cannot read it, and at a pick from the screen. */
    onChangeEnd?: (value: string) => void;
    /** Called with the new text: what the user types, also while it is no colour yet, the colour they pick, and what a change of `format` or `fixOnBlur` writes. */
    onChange?: (value: string) => void;
    /** The user can read the colour and not change it. */
    readOnly?: boolean;
    /** The user picks the colour in the dropdown and cannot type it. */
    disallowInput?: boolean;
    /** Puts back the last text that was a colour, or empty, when the user leaves one that `parseColor` cannot read. */
    fixOnBlur?: boolean;
    /** Shows the colour in the left section, unless there is a `leftSection`. */
    withPreview?: boolean;
    /** Shows a button that picks a colour from the screen, where the browser can do it, the user can change the colour and there is no `rightSection`. */
    withEyeDropper?: boolean;
    /** Takes the place of the icon in that button. */
    eyeDropperIcon?: JSX.Element;
    /** The props of that button. Its `aria-label` is "Pick color with eye dropper" unless given. */
    eyeDropperButtonProps?: Omit<IconButtonProps, "children" | "color" | "gradient" | "variant">;
    /** Closes the dropdown when the user presses a swatch. */
    closeOnColorSwatchClick?: boolean;
    /** Makes the dropdown as wide as the field, and the picker with it. */
    fullWidth?: boolean;
    /** The props of the `Popover` that shows the picker, over what the component gives it. `classes`, `styles` and `attributes` of the field itself reach the dropdown. */
    popoverProps?: Omit<
      PopoverProps,
      "attributes" | "children" | "classes" | "defaultOpened" | "disabled" | "styles" | "withRoles"
    >;
  },
  InputWrapperPart | InputFieldPart
>;

const leftToTheLook = () => undefined;

const defaults = defaultsOf<ColorInputProps>(
  colorInputVariables,
  inputFamily,
)({
  closeOnColorSwatchClick: false,
  disallowInput: false,
  fixOnBlur: true,
  format: "hex",
  leftSectionPointerEvents: "none",
  readOnly: false,
  size: "sm",
  swatchesPerRow: 10,
  withEyeDropper: true,
  withPicker: true,
  withPreview: true,
});

type Edited = InputEvent & { readonly currentTarget: HTMLInputElement };

export function ColorInput(rawProps: ColorInputProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const { root, part } = createParts(colorInputVariables, styles, props, {
    keep: [
      "alphaLabel",
      "children",
      "closeOnColorSwatchClick",
      "defaultValue",
      "disallowInput",
      "eyeDropperButtonProps",
      "eyeDropperIcon",
      "fixOnBlur",
      "format",
      "fullWidth",
      "hueLabel",
      "inputContainer",
      "leftSection",
      "onChange",
      "onChangeEnd",
      "popoverProps",
      "readOnly",
      "readonly",
      "rightSection",
      "saturationLabel",
      "swatches",
      "swatchesPerRow",
      "value",
      "withEyeDropper",
      "withPicker",
      "withPreview",
    ],
    variables: {
      "ci-button-size": leftToTheLook,
      "ci-eye-dropper-icon-size": leftToTheLook,
      "ci-preview-size": leftToTheLook,
    },
    drawnByComponents: ["colorPreview", "eyeDropperButton", "eyeDropperIcon"],
    wraps: Object.keys(InputBase.classes),
  });
  const [text, setText] = createShownValue<string>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: "",
    onChange: (next) => props.onChange?.(next),
  });
  const [asked, setAsked] = createShownValue<boolean>({
    value: () => props.popoverProps?.opened,
    finalValue: false,
    onChange: (next) => {
      if (!next || canOpen()) props.popoverProps?.onChange?.(next);
    },
  });
  const lastReadable = createMemo<string>((last = "") => (isColorOrEmpty(text()) ? text() : last));
  const { supported, open: pickFromTheScreen } = createEyeDropper();

  const inFormat = (color: string) => convertHsvaTo(props.format, parseColor(color));
  const canChange = () => !props.disabled && !props.readOnly;
  const canOpen = () => canChange() && (props.withPicker || (props.swatches?.length ?? 0) > 0);
  let askedInThisTick = false;
  const ask = (next: boolean) => {
    if (next === asked() && !askedInThisTick) return;
    askedInThisTick = true;
    queueMicrotask(() => {
      askedInThisTick = false;
    });
    setAsked(next);
  };
  const closesAt = (event: KeyboardEvent) =>
    event.key === "Escape" &&
    !event.isComposing &&
    props.popoverProps?.closeOnEscape !== false &&
    canOpen() &&
    asked();
  createEffect(
    () => props.format,
    () => {
      untrack(() => {
        if (isColorValid(text())) setText(inFormat(text()));
      });
    },
    { defer: true },
  );

  const fixWhatCannotBeRead = () => {
    if (props.fixOnBlur && text() !== lastReadable()) setText(lastReadable());
  };

  const removed = new AbortController();
  onCleanup(() => removed.abort());
  const pick = async () => {
    const picked = await pickFromTheScreen({ signal: removed.signal }).catch(() => undefined);
    if (picked === undefined || removed.signal.aborted || !untrack(canChange)) return;
    const color = untrack(() => inFormat(picked.sRGBHex));
    setText(color);
    props.onChangeEnd?.(color);
  };

  return (
    <WithColorDropdown
      of={props}
      part={part}
      text={text()}
      opened={asked()}
      disabled={!canOpen()}
      onAsk={ask}
      onPicked={(color) => setText(color)}
    >
      <InputBase
        autocomplete="off"
        spellcheck="false"
        {...root}
        renderRoot={(control) =>
          agentField("input", <input {...control} />, { onFilled: fixWhatCannotBeRead })
        }
        size={props.size}
        variant={props.variant}
        value={text()}
        defaultValue={text()}
        readonly={props.readOnly || props.disallowInput}
        pointer={props.disallowInput}
        leftSectionPointerEvents={props.leftSectionPointerEvents}
        leftSection={
          <GivenOr given={props.leftSection}>
            <Show when={props.withPreview}>
              <ColorSwatch
                {...part("colorPreview")}
                unstyled={props.unstyled}
                size="auto"
                color={isColorValid(text()) ? convertHsvaTo("rgba", parseColor(text())) : "#fff"}
              />
            </Show>
          </GivenOr>
        }
        rightSection={
          <GivenOr given={props.rightSection}>
            <Show when={props.withEyeDropper && canChange() && supported()}>
              <EyeDropperButton of={props} part={part} onPress={() => void pick()} />
            </Show>
          </GivenOr>
        }
        inputContainer={(field) => (
          <PlacesTheDropdown>{props.inputContainer?.(field) ?? field}</PlacesTheDropdown>
        )}
        onInput={(event: Edited) => {
          const { value: typed } = event.currentTarget;
          if (typed !== text()) {
            setText(typed);
            if (isColorValid(typed)) props.onChangeEnd?.(inFormat(typed));
          }
          callHandler(props.onInput, event);
        }}
        onFocus={(event: FocusEvent) => {
          ask(true);
          callHandler(props.onFocus, event);
        }}
        onClick={(event: MouseEvent) => {
          ask(true);
          callHandler(props.onClick, event);
        }}
        onBlur={(event: FocusEvent) => {
          fixWhatCannotBeRead();
          ask(false);
          callHandler(props.onBlur, event);
        }}
        onKeyDown={(event: KeyboardEvent) => {
          if (closesAt(event)) {
            ask(false);
            answerEscape(event);
          }
          callHandler(props.onKeyDown, event);
        }}
      />
    </WithColorDropdown>
  );
}

ColorInput.classes = {
  ...stableClassesLike("ColorInput", InputBase.classes),
  dropdown: stableClass("ColorInput", "dropdown"),
  colorPreview: stableClass("ColorInput", "colorPreview"),
  eyeDropperButton: stableClass("ColorInput", "eyeDropperButton"),
  eyeDropperIcon: stableClass("ColorInput", "eyeDropperIcon"),
  ...pickerClasses("ColorInput"),
};
ColorInput.extend = extend<ColorInputProps>;
ColorInput.withProps = withProps(ColorInput);
