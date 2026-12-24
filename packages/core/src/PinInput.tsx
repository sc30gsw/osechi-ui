import * as stylex from "@stylexjs/stylex";
import { applyRef, type ComponentProps } from "@solidjs/web";
import { createUniqueId, For } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { Input, type InputProps } from "#/src/Input.tsx";
import type { InputFieldProps } from "#/src/input-field-props.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PinType } from "#/src/pin-input-states.ts";
import { pinInputVariables } from "#/src/PinInput.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";

const styles = stylex.create({
  root: {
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
  pinInput: {
    flexBasis: "calc(var(--pin-input-size) - 2px)",
    flexGrow: 0,
    flexShrink: 1,
  },
  input: {
    fontWeight: 600,
    letterSpacing: "-0.015em",
  },
});

type PinInputSize = "xs" | "sm" | "md" | "lg" | "xl";

const namedSizes: ReadonlySet<unknown> = new Set<PinInputSize>(["xs", "sm", "md", "lg", "xl"]);

type PinInputCellProps = Omit<
  InputProps,
  "children" | "component" | "defaultValue" | "renderRoot" | "value"
> & { readonly [data: `data-${string}`]: string | number | boolean | undefined };

export type PinInputProps = ElementProps<
  "div",
  typeof styles,
  {
    children?: never;
    /** The code. The cells show its characters in order, so a cell emptied between two others is closed up once the app gives the value back. A change the app does not take is undone. */
    value?: string;
    /** The code at the start when no `value` is given. */
    defaultValue?: string;
    /** Called with the characters of all the cells, joined, at every change. */
    onChange?: (value: string) => void;
    /** Called after `onChange` with the code once every cell is filled, and again only after a cell was empty in between. */
    onComplete?: (value: string) => void;
    /** The number of cells. */
    length?: number;
    /** The characters a cell takes. A `RegExp` is tested on a typed character and on a pasted text as a whole, so let it match one or more, as `/^[a-f]+$/`. */
    type?: PinType;
    /** Shows dots in place of the characters. */
    mask?: boolean;
    /** The native `type` of the cells, over the one `type` and `mask` give. */
    inputType?: ComponentProps<"input">["type"];
    /** The native `inputmode` of the cells, `numeric` for the type `number` and `text` otherwise unless given. Giving `numeric` also turns away every key that types something other than a digit. */
    inputMode?: "none" | "text" | "tel" | "url" | "email" | "numeric" | "decimal" | "search";
    /** Lets a browser or a phone offer the code of a message: `autocomplete` is `one-time-code`, or `off` when false. */
    oneTimeCode?: boolean;
    /** Moves the focus to the next cell after a character and, on Backspace, ArrowLeft, ArrowRight and Space, to the one beside it. A paste moves it either way. */
    manageFocus?: boolean;
    /** Gives the first cell the focus once the page shows it. */
    autoFocus?: boolean;
    readOnly?: boolean;
    disabled?: boolean;
    /** Marks every cell as invalid. */
    error?: boolean;
    /** Marks every cell as succeeded, unless there is an `error`. */
    success?: boolean;
    /** Shown in every empty cell but the one with the focus. */
    placeholder?: string;
    /** The accessible name of every cell. To tell them apart, name each through `getInputProps`. `aria-label` names the group. */
    ariaLabel?: string;
    variant?: InputFieldProps["variant"];
    /** A step, a number of pixels or any CSS length: the height of the cells, which are 2px less wide. Sets `--pin-input-size` on the root. */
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
    /** The props of the hidden input, over what the component gives it. */
    hiddenInputProps?: ComponentProps<"input">;
    /** Props for the cell at `index`, over what the component gives it, such as an `aria-label` of its own. A handler here runs before the component's own, which `preventDefault` skips. */
    getInputProps?: (index: number) => PinInputCellProps;
    /** Receives the input of the first cell. */
    ref?: ComponentProps<"input">["ref"];
    /** Receives the root. */
    rootRef?: ComponentProps<"div">["ref"];
  }
>;

const defaults = defaultsOf<PinInputProps>(pinInputVariables, [
  { component: "Input", props: ["disabled", "error", "radius", "size", "success", "variant"] },
])({
  ariaLabel: "PinInput",
  gap: "xs",
  length: 4,
  manageFocus: true,
  oneTimeCode: true,
  placeholder: "○",
  size: "sm",
  type: "alphanumeric",
});

const giveRef = <Target extends Element>(ref: unknown, element: Target) => {
  if (ref) applyRef(ref as (element: Target) => void, element);
};

export function PinInput(rawProps: PinInputProps) {
  const props = withDefaults(defaults, rawProps);
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const { root, part } = createParts(pinInputVariables, styles, props, {
    keep: [
      "ariaLabel",
      "autoFocus",
      "children",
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
      "success",
      "type",
      "value",
    ],
    variables: {
      "pin-input-gap": "gap",
      "pin-input-size": () => (namedSizes.has(props.size) ? undefined : props.size),
    },
    mod: () => sizeMod(props.size),
  });
  return (
    <div
      {...root}
      ref={(element: HTMLDivElement) => giveRef(props.rootRef, element)}
      role="group"
      id={id()}
      dir="ltr"
    >
      <For each={Array.from({ length: props.length }, (_, index) => index)}>
        {(index) => <Input size={props.size} {...part("pinInput")} id={`${id()}-${index + 1}`} />}
      </For>
    </div>
  );
}

PinInput.classes = {
  root: stableClass("PinInput", "root"),
  pinInput: stableClass("PinInput", "pinInput"),
  input: stableClass("PinInput", "input"),
};
PinInput.extend = extend<PinInputProps>;
PinInput.withProps = withProps(PinInput);
