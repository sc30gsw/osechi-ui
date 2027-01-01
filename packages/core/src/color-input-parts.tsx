import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorInputProps } from "#/src/ColorInput.tsx";
import { ColorPicker } from "#/src/ColorPicker.tsx";
import { GivenOr } from "#/src/given-or.tsx";
import { IconButton } from "#/src/IconButton.tsx";
import { InlineIcon } from "#/src/inline-icon.tsx";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { Popover } from "#/src/popover.tsx";
import { SoleTarget } from "#/src/sole-target.tsx";
import { stableClass } from "#/src/stable-class.ts";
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

type PickerPart = (typeof pickerParts)[number];
type PartLook = { readonly class?: JSX.ClassValue; readonly style?: string | JSX.CSSProperties };

export type DrawnPart = (
  name: PickerPart | "dropdown" | "eyeDropperButton" | "eyeDropperIcon",
  given?: GivenToPart,
) => PartLook;

export function pickerClasses(component: string): Readonly<Record<PickerPart, string>> {
  return Object.fromEntries(
    pickerParts.map((part) => [part, stableClass(component, part)]),
  ) as Record<PickerPart, string>;
}

export function PlacesTheDropdown(props: { readonly children: JSX.Element }): JSX.Element {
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

export function EyeDropperButton(props: {
  readonly of: Pick<ColorInputProps, "eyeDropperButtonProps" | "eyeDropperIcon" | "unstyled">;
  readonly part: DrawnPart;
  readonly onPress: () => void;
}): JSX.Element {
  return (
    <IconButton
      aria-label="Pick color with eye dropper"
      size="var(--ci-button-size)"
      unstyled={props.of.unstyled}
      {...props.of.eyeDropperButtonProps}
      {...props.part("eyeDropperButton", () => ({
        class: props.of.eyeDropperButtonProps?.class,
        style: [{ "pointer-events": "all" }, props.of.eyeDropperButtonProps?.style],
      }))}
      variant="subtle"
      color="gray"
      onClick={(event: MouseEvent) => {
        props.onPress();
        callHandler(props.of.eyeDropperButtonProps?.onClick, event);
      }}
    >
      <GivenOr given={props.of.eyeDropperIcon}>
        <InlineIcon
          {...props.part("eyeDropperIcon")}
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
}

export function WithColorDropdown(props: {
  readonly of: ColorInputProps;
  readonly part: DrawnPart;
  readonly text: string;
  readonly opened: boolean;
  readonly disabled: boolean;
  readonly onAsk: (opened: boolean) => void;
  readonly onPicked: (color: string) => void;
  readonly children: JSX.Element;
}): JSX.Element {
  const inThePicker = <Look,>(lookOf: (name: PickerPart) => Look) =>
    Object.fromEntries(pickerParts.map((name) => [name, lookOf(name)]));
  return (
    <Popover
      position="bottom-start"
      width={props.of.fullWidth ? "target" : undefined}
      unstyled={props.of.unstyled}
      classes={{ dropdown: props.part("dropdown").class }}
      styles={{ dropdown: objectStyleOf(props.part("dropdown").style) }}
      attributes={{ dropdown: props.of.attributes?.dropdown }}
      {...props.of.popoverProps}
      opened={props.opened}
      onChange={props.onAsk}
      withRoles={false}
      disabled={props.disabled}
    >
      {props.children}
      <Popover.Dropdown onMouseDown={keepsTheFocus(() => undefined)}>
        <Show when={props.of.format} keyed>
          {(format) => (
            <ColorPicker
              value={props.text}
              onChange={props.onPicked}
              onChangeEnd={(color) => props.of.onChangeEnd?.(color)}
              onColorSwatchClick={() => {
                if (props.of.closeOnColorSwatchClick) props.onAsk(false);
              }}
              format={format}
              withPicker={props.of.withPicker}
              swatches={props.of.swatches}
              swatchesPerRow={props.of.swatchesPerRow}
              saturationLabel={props.of.saturationLabel}
              hueLabel={props.of.hueLabel}
              alphaLabel={props.of.alphaLabel}
              size={typeof props.of.size === "string" ? props.of.size : undefined}
              fullWidth={props.of.fullWidth}
              focusable={false}
              unstyled={props.of.unstyled}
              classes={inThePicker((name) => props.part(name).class)}
              styles={inThePicker((name) => objectStyleOf(props.part(name).style))}
              attributes={inThePicker((name) => props.of.attributes?.[name])}
            />
          )}
        </Show>
      </Popover.Dropdown>
    </Popover>
  );
}
