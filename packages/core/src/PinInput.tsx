import * as stylex from "@stylexjs/stylex";
import type { ComponentProps } from "@solidjs/web";
import { createMemo, createUniqueId, Repeat } from "solid-js";
import { agentRef } from "#/src/agent-fields.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { createPinBoard } from "#/src/create-pin-board.ts";
import { createPinCells } from "#/src/create-pin-cells.ts";
import { boardOf, type PinInputController } from "#/src/create-pin-input.ts";
import { neverFocused } from "#/src/pin-focus-states.ts";
import { giveRef } from "#/src/give-ref.ts";
import type { HiddenInputProps, InputFieldProps } from "#/src/input-field-props.ts";
import type { InputContext } from "#/src/input-offsets.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { isNamedSize } from "#/src/named-size.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { PinInputCell, type PinInputCellProps, type PinInputPart } from "#/src/pin-input-cell.tsx";
import type { PinType } from "#/src/pin-input-states.ts";
import { pinInputVariables } from "#/src/PinInput.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { textId } from "#/src/text-id.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const styles = stylex.create({
  root: {
    "--input-box-height": "var(--pin-input-size)",
    "--input-fw": 600,
    "--input-letter-spacing": "-0.015em",
    "--input-min-width": 0,
    "--input-padding-x": 0,
    "--input-text-align": "center",
    "--input-text-size": "calc(var(--pin-input-size) * 0.45)",
    "--input-width": "calc(var(--pin-input-size) - 0.125rem)",
    "--pin-input-size": {
      default: "2.5rem",
      '[data-size="xs"]': "2.125rem",
      '[data-size="sm"]': "2.5rem",
      '[data-size="md"]': "2.875rem",
      '[data-size="lg"]': "3.375rem",
      '[data-size="xl"]': "4rem",
    },
    alignItems: "center",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "row",
    flexWrap: "nowrap",
    gap: "var(--pin-input-gap)",
  },
});

type PinInputSize = "xs" | "sm" | "md" | "lg" | "xl";

export type PinInputProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** What `createPinInput` returned, to fill, clear and focus the cells from outside. It holds the code, so `length`, `value`, `defaultValue`, `onChange` and `onComplete` given here do nothing. */
    controller?: PinInputController | null;
    /** The code. The cells show its characters in order, and a space is an empty cell. A change the app does not take is undone. Characters past `length` are left out, and `type` does not test it. A reset of the form keeps the current code. */
    value?: string;
    /** The code at the start when no `value` is given, read as `value` is: `type` does not test it, and a reset of the form does not bring it back. */
    defaultValue?: string;
    /** Called with the characters of all the cells, joined, each time the user changes a cell. A space stands for an empty cell before a filled one, and none is left at the end. To know a full code, use `onComplete` or count without the spaces. Delete in an empty cell, a refused character typed there and a paste of the same code call it too, with the same text. */
    onChange?: (value: string) => void;
    /** Called after `onChange` with the code once every cell is filled, when the form has the code and the focus has moved, and again only after a cell was empty in between. A code that `defaultValue` or `value` fills does not call it, so the first character then typed over one of its own does. */
    onComplete?: (value: string) => void;
    /** The number of cells. */
    length?: number;
    /** The characters a cell takes. A `RegExp` is tested on a typed character and on a pasted text as a whole, so let it match one or more, as `/^[a-f]+$/`. White space goes from a pasted text before the test. A refused character typed in place of another empties its cell and calls `onChange`; typed beside one it changes nothing, and neither does a refused paste. */
    type?: PinType;
    /** Shows dots in place of the characters. */
    mask?: boolean;
    /** The native `type` of the cells, over the one `type` and `mask` give. */
    inputType?: "text" | "password" | "tel" | "number" | "email" | "url" | "search";
    /** The native `inputmode` of the cells, `numeric` for the type `number` and `text` otherwise unless given. Giving `numeric` also turns away every key that types something other than a digit. */
    inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
    /** Lets a browser or a phone offer the code of a message: `autocomplete` is `one-time-code`, or `off` when false. */
    oneTimeCode?: boolean;
    /** Moves the focus to the next cell after a character and, on Backspace, ArrowLeft, ArrowRight and Space, to the one beside it. Backspace in a filled last cell empties it and stays. A paste moves the focus even when this is false. */
    manageFocus?: boolean;
    /** Gives the first cell the focus once the page shows it. */
    autoFocus?: boolean;
    readOnly?: boolean;
    /** Turns every cell off. The form still sends the code: give `hiddenInputProps={{ disabled: true }}` to leave it out. */
    disabled?: boolean;
    /** Marks every cell as invalid. */
    error?: boolean;
    /** Marks every cell as succeeded, unless there is an `error`. */
    success?: boolean;
    /** Shown in every empty cell but the one with the focus. */
    placeholder?: string;
    /** What the name of each cell starts with, before its place: `Digit` gives `Digit 1 of 4`. Without it the name starts with `aria-label`, or with `PinInput`. For a name in another language, name each cell through `getInputProps`. `aria-label` also names the group, which the label of an `Input.Wrapper` names otherwise. */
    ariaLabel?: string;
    variant?: InputFieldProps["variant"];
    /** A step, a number of pixels or any CSS length: the height of the cells, which are a little less wide. Sets `--pin-input-size` on the root. */
    size?: VariableProp<
      typeof pinInputVariables,
      "pin-input-size",
      PinInputSize | number | (string & {})
    >;
    /** The space between the cells: a key of the `spacing` scale, a number of pixels or any CSS length. */
    gap?: VariableProp<typeof pinInputVariables, "pin-input-gap">;
    /** The corners of the cells. */
    radius?: InputFieldProps["radius"];
    /** The `name` of the hidden input that carries the code in a form. */
    name?: string;
    /** The `form` of the hidden input. */
    form?: string;
    /** The props of the hidden input, over what the component gives it, without `prop:` keys, since one such as `prop:selectionEnd` throws on a hidden input. */
    hiddenInputProps?: Omit<HiddenInputProps, "type">;
    /** Props for the cell at `index`, over what the component gives it, such as an `aria-label` of its own. A handler here runs before the component's own work. `preventDefault` in `onKeyDown` or `onPaste` skips that work; the other events cannot be cancelled. */
    getInputProps?: (index: number) => PinInputCellProps | undefined;
    /** Receives the input of the first cell. */
    ref?: ComponentProps<"input">["ref"];
    /** Receives the root. */
    rootRef?: ComponentProps<"div">["ref"];
  },
  PinInputPart,
  InputContext | undefined
>;

const defaults = defaultsOf<PinInputProps>(pinInputVariables, [
  { component: "Input", props: ["disabled", "error", "radius", "size", "success", "variant"] },
])({
  gap: "xs",
  length: 4,
  manageFocus: true,
  oneTimeCode: true,
  placeholder: "○",
  size: "sm",
  type: "alphanumeric",
});

const cellType = (props: Pick<PinInputProps, "mask" | "type">) =>
  props.mask ? "password" : props.type === "number" ? "tel" : "text";

const rootVariables = rootVariablesOf(pinInputVariables, defaults, {
  variables: {
    "pin-input-gap": "gap",
    "pin-input-size": (props) => (isNamedSize(props.size) ? undefined : props.size),
  },
});

export function PinInput(rawProps: PinInputProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const cellId = (index: number) => `${id()}-${index + 1}`;
  const wrapper = useInputWrapper();
  const { root } = createParts(pinInputVariables, styles, props, {
    fallback: {
      "aria-labelledby": () =>
        props["aria-label"] === undefined
          ? wrapper?.labelIdOf(textId(props.getInputProps?.(0)?.id) ?? cellId(0))
          : undefined,
    },
    keep: [
      "ariaLabel",
      "autoFocus",
      "children",
      "controller",
      "defaultValue",
      "disabled",
      "error",
      "form",
      "getInputProps",
      "hiddenInputProps",
      "inputMode",
      "inputType",
      "length",
      "manageFocus",
      "mask",
      "name",
      "onChange",
      "onComplete",
      "oneTimeCode",
      "placeholder",
      "radius",
      "readOnly",
      "ref",
      "rootRef",
      "size",
      "success",
      "type",
      "value",
      "variant",
    ],
    ...rootVariables,
    mod: () => [sizeMod(props.size), { variant: props.variant }],
  });
  const carrier = carrierOf("PinInput", props, theme, { passesUnstyled: true });
  const styling = carrier({ root: "pinInput", input: "input" });
  const own = createPinBoard(props);
  const board = createMemo(() => (props.controller ? boardOf(props.controller) : own));
  const cells = () => board().cells();
  const count = createMemo(() => cells().length);
  const { adopt, eventsOf, isOff, enter } = createPinCells(props, board);
  const tellAgent = agentRef("entry", {
    component: "pin-input",
    value: () => board().code(),
    isOff,
    enter,
  });
  return (
    <div
      {...root}
      ref={(element: HTMLDivElement) => {
        tellAgent?.(element);
        giveRef(props.rootRef, element);
      }}
      role="group"
      id={id()}
      dir="ltr"
    >
      <Repeat count={count()}>
        {(index) => (
          <PinInputCell
            id={cellId(index)}
            label={`${props.ariaLabel ?? props["aria-label"] ?? "PinInput"} ${index + 1} of ${count()}`}
            text={cells()[index]}
            placeholder={board().focusedIndex() === index ? "" : props.placeholder}
            type={props.inputType ?? cellType(props)}
            inputmode={props.inputMode ?? (props.type === "number" ? "numeric" : "text")}
            autocomplete={props.oneTimeCode ? "one-time-code" : "off"}
            autofocus={props.autoFocus && index === 0}
            disabled={props.disabled}
            readonly={props.readOnly}
            error={props.error}
            success={props.success}
            size={props.size}
            radius={props.radius}
            variant={props.variant}
            styling={styling}
            takesTheField={index === 0}
            given={props.getInputProps?.(index)}
            events={eventsOf(index)}
            onFocused={(focused) => board().moved(focused ? index : neverFocused.now)}
            onElement={(element) => adopt(element, index)}
          />
        )}
      </Repeat>
      <input
        type="hidden"
        name={props.name}
        form={props.form}
        value={board().code()}
        {...props.hiddenInputProps}
      />
    </div>
  );
}

PinInput.classes = {
  root: stableClass("PinInput", "root"),
  pinInput: stableClass("PinInput", "pinInput"),
  input: stableClass("PinInput", "input"),
};
PinInput.varsResolver = varsResolverOf(pinInputVariables, defaults, rootVariables);
PinInput.extend = extend<PinInputProps>;
PinInput.withProps = withProps(PinInput);
