import * as stylex from "@stylexjs/stylex";
import { createEyeDropper } from "@osechi/primitives";
import type { JSX } from "@solidjs/web";
import { children, createEffect, createMemo, onCleanup, Show, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { convertHsvaTo, isColorOrEmpty, isColorValid, parseColor } from "#/src/color-values.ts";
import { colorInputVariables } from "#/src/ColorInput.variables.ts";
import { ColorPicker, type ColorPickerProps } from "#/src/ColorPicker.tsx";
import { ColorSwatch } from "#/src/ColorSwatch.tsx";
import { IconButton, type IconButtonProps } from "#/src/IconButton.tsx";
import { InlineIcon } from "#/src/inline-icon.tsx";
import { InputBase } from "#/src/InputBase.tsx";
import { type InputBaseOwnProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { Popover, type PopoverProps } from "#/src/popover.tsx";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { SoleTarget } from "#/src/sole-target.tsx";
import { stableClass, stableClassesLike } from "#/src/stable-class.ts";
import { objectStyleOf } from "#/src/styles-api.ts";

const pickerParts = [
  "preview",
  "body",
  "sliders",
  "slider",
  "sliderOverlay",
  "thumb",
  "saturation",
  "saturationOverlay",
  "swatches",
  "swatch",
] as const;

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
  colorPreview: {},
  eyeDropperButton: {},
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
  Omit<InputBaseOwnProps, "pointer"> &
    Pick<
      ColorPickerProps,
      "alphaLabel" | "hueLabel" | "saturationLabel" | "swatches" | "swatchesPerRow"
    > & {
      children?: never;
      readonly?: never;
      /** The text in the field. While it is given, the app keeps it and `onChange` asks for each change. */
      value?: string;
      /** The text the field starts with when no `value` is given, empty unless given. */
      defaultValue?: string;
      /** How a picked colour is written, `hex` unless given. Typed text stays as it is, and a swatch gives its own text. `hexa`, `rgba` and `hsla` add a slider for the opacity. A change writes the colour again and calls `onChange`. */
      format?: ColorPickerProps["format"];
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
        | "attributes"
        | "children"
        | "classes"
        | "defaultOpened"
        | "disabled"
        | "styles"
        | "withRoles"
      >;
    },
  InputWrapperPart | InputFieldPart
>;

const pickerClasses = Object.fromEntries(
  pickerParts.map((part) => [part, stableClass("ColorInput", part)]),
) as Record<(typeof pickerParts)[number], string>;

const leftToTheLook = () => undefined;

const defaults = defaultsOf<ColorInputProps>(
  colorInputVariables,
  inputFamily,
)({
  closeOnColorSwatchClick: false,
  disallowInput: false,
  fixOnBlur: true,
  format: "hex",
  readOnly: false,
  size: "sm",
  swatchesPerRow: 10,
  withEyeDropper: true,
  withPicker: true,
  withPreview: true,
});

type Edited = InputEvent & { readonly currentTarget: HTMLInputElement };

type PartLook = { readonly class?: JSX.ClassValue; readonly style?: unknown };

type GivenOrElse = { readonly given: JSX.Element; readonly children: JSX.Element };

function GivenOr(props: GivenOrElse): JSX.Element {
  const given = children(() => props.given);
  return (
    <Show when={rendersSomething(given())} fallback={props.children}>
      {given()}
    </Show>
  );
}

function PlacesTheDropdown(props: { readonly children: JSX.Element }): JSX.Element {
  const { floating } = usePopover("ColorInput");
  return (
    <SoleTarget
      given={{ ref: [floating.setTargetWithoutTrigger] }}
      refusal="The inputContainer of a ColorInput returns one element."
    >
      {props.children}
    </SoleTarget>
  );
}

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

  const removed = new AbortController();
  onCleanup(() => removed.abort());
  const pick = async () => {
    const picked = await pickFromTheScreen({ signal: removed.signal }).catch(() => undefined);
    if (picked === undefined || removed.signal.aborted || !untrack(canChange)) return;
    const color = untrack(() => inFormat(picked.sRGBHex));
    setText(color);
    props.onChangeEnd?.(color);
  };

  const inTheDropdown = <Look,>(
    names: readonly (typeof pickerParts)[number][],
    lookOf: (look: PartLook, name: (typeof pickerParts)[number]) => Look,
  ) => Object.fromEntries(names.map((name) => [name, lookOf(part(name), name)]));

  const eyeDropper = () => (
    <IconButton
      aria-label="Pick color with eye dropper"
      size="var(--ci-button-size)"
      unstyled={props.unstyled}
      {...props.eyeDropperButtonProps}
      {...part("eyeDropperButton", () => ({
        class: props.eyeDropperButtonProps?.class,
        style: [{ "pointer-events": "all" }, props.eyeDropperButtonProps?.style],
      }))}
      variant="subtle"
      color="gray"
      onClick={(event: MouseEvent) => {
        void pick();
        callHandler(props.eyeDropperButtonProps?.onClick, event);
      }}
    >
      <GivenOr given={props.eyeDropperIcon}>
        <InlineIcon
          {...part("eyeDropperIcon")}
          viewBox="0 0 24 24"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3v4m0 11v3m-9-9h4m11 0h3m-9 0v.01" />
        </InlineIcon>
      </GivenOr>
    </IconButton>
  );

  return (
    <Popover
      position="bottom-start"
      width={props.fullWidth ? "target" : undefined}
      unstyled={props.unstyled}
      classes={{ dropdown: part("dropdown").class }}
      styles={{ dropdown: objectStyleOf(part("dropdown").style) }}
      attributes={{ dropdown: props.attributes?.dropdown }}
      {...props.popoverProps}
      opened={asked()}
      onChange={ask}
      withRoles={false}
      disabled={!canOpen()}
    >
      <InputBase
        autocomplete="off"
        spellcheck="false"
        {...root}
        size={props.size}
        variant={props.variant}
        value={text()}
        defaultValue={text()}
        readonly={props.readOnly || props.disallowInput}
        pointer={props.disallowInput}
        leftSectionPointerEvents={props.leftSectionPointerEvents ?? "none"}
        leftSection={
          <GivenOr given={props.leftSection}>
            <Show when={props.withPreview}>
              <ColorSwatch
                {...part("colorPreview")}
                unstyled={props.unstyled}
                size="var(--ci-preview-size)"
                color={isColorValid(text()) ? convertHsvaTo("rgba", parseColor(text())) : "#fff"}
              />
            </Show>
          </GivenOr>
        }
        rightSection={
          <GivenOr given={props.rightSection}>
            <Show when={props.withEyeDropper && canChange() && supported()}>{eyeDropper()}</Show>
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
          if (props.fixOnBlur && text() !== lastReadable()) setText(lastReadable());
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
      <Popover.Dropdown onMouseDown={keepsTheFocus(() => undefined)}>
        <Show when={props.format} keyed>
          {(format) => (
            <ColorPicker
              value={text()}
              onChange={(color) => setText(color)}
              onChangeEnd={(color) => props.onChangeEnd?.(color)}
              onColorSwatchClick={() => {
                if (props.closeOnColorSwatchClick) ask(false);
              }}
              format={format}
              withPicker={props.withPicker}
              swatches={props.swatches}
              swatchesPerRow={props.swatchesPerRow}
              saturationLabel={props.saturationLabel}
              hueLabel={props.hueLabel}
              alphaLabel={props.alphaLabel}
              size={typeof props.size === "string" ? props.size : undefined}
              fullWidth={props.fullWidth}
              focusable={false}
              unstyled={props.unstyled}
              classes={inTheDropdown(pickerParts, (look) => look.class)}
              styles={inTheDropdown(pickerParts, (look) => objectStyleOf(look.style))}
              attributes={inTheDropdown(pickerParts, (_, name) => props.attributes?.[name])}
            />
          )}
        </Show>
      </Popover.Dropdown>
    </Popover>
  );
}

ColorInput.classes = {
  ...stableClassesLike("ColorInput", InputBase.classes),
  dropdown: stableClass("ColorInput", "dropdown"),
  colorPreview: stableClass("ColorInput", "colorPreview"),
  eyeDropperButton: stableClass("ColorInput", "eyeDropperButton"),
  eyeDropperIcon: stableClass("ColorInput", "eyeDropperIcon"),
  ...pickerClasses,
};
ColorInput.extend = extend<ColorInputProps>;
ColorInput.withProps = withProps(ColorInput);
