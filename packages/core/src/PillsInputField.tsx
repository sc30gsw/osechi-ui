import * as stylex from "@stylexjs/stylex";
import { onSettled } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { createHeldText } from "#/src/create-held-text.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { usePillGroup } from "#/src/pill-context.ts";
import { usePillsInput } from "#/src/pills-input-context.ts";
import { stableClass } from "#/src/stable-class.ts";
import { takeOfferedProps } from "#/src/target-field.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const outOfSight = ':is([data-type="hidden"], [data-type="auto"]:not(:focus))';
const onOneLine = "[data-no-wrap]";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: "transparent",
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: {
      default: null,
      "[data-pointer]:not(:disabled)": tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    flexBasis: "0%",
    flexGrow: 1,
    flexShrink: 1,
    fontFamily: "inherit",
    fontSize: "1em",
    height: {
      default: "1.6em",
      [outOfSight]: "1px",
    },
    insetInlineStart: { default: null, [outOfSight]: 0 },
    minWidth: {
      default: "6.25rem",
      [onOneLine]: 0,
      [`${onOneLine}:focus:not([data-type="hidden"])`]: "4rem",
      [outOfSight]: 0,
    },
    opacity: { default: null, [outOfSight]: 0 },
    outlineStyle: "none",
    paddingBlock: 0,
    paddingInline: 0,
    pointerEvents: { default: null, [outOfSight]: "none" },
    position: { default: null, [outOfSight]: "absolute" },
    top: { default: null, [outOfSight]: 0 },
    width: { default: null, [outOfSight]: "1px" },
  },
});

export type PillsInputFieldProps = ElementProps<
  "input",
  typeof styles,
  {
    /** `auto` shows the field only while it has focus, and `hidden` never does. Both still take focus and keys. The element's own `type` is always `text`. */
    type?: "visible" | "auto" | "hidden";
    /** Shows the cursor of a button, and lets a `mousedown` on the field reach the `PillsInput`, for a field that opens something. */
    pointer?: boolean;
    disabled?: boolean;
    children?: never;
  }
>;

const defaults = defaultsOf<PillsInputFieldProps>("PillsInputField")({ type: "visible" });

export function PillsInputField(rawProps: PillsInputFieldProps) {
  const props = withDefaults(defaults, rawProps);
  const pillsInput = usePillsInput();
  const group = usePillGroup();
  const offered = takeOfferedProps(() => props);
  const idFromItsTarget = () => textId(offered.id());
  const claim = useInputWrapper()?.claim({
    idFromItsTarget,
    id: () => textId(props.id),
    required: () => props.required === true,
    withAria: () => true,
    labelable: () => true,
  });
  const field = () => (claim?.held() ? claim : undefined);
  const isDisabled = () => props.disabled === true || pillsInput?.isDisabled() === true;
  const { root } = createParts("PillsInputField", styles, props, {
    keep: ["children", "disabled", "pointer", "type"],
    ring: "kept",
    mod: () => ({
      type: props.type,
      pointer: props.pointer,
      disabled: isDisabled(),
      noWrap: group?.wraps() === false,
    }),
    fallback: {
      "aria-busy": () => (pillsInput?.isLoading() ? "true" : undefined),
      "aria-describedby": () => field()?.describedBy(),
      "aria-invalid": () => (pillsInput?.isInvalid() ? "true" : undefined),
      "aria-labelledby": () => field()?.labelledBy(),
      "aria-required": () => (field()?.wiring().ariaRequired ? "true" : undefined),
    },
  });
  const heldText = createHeldText(props, offered.handlers);
  let element: HTMLInputElement | undefined;
  onSettled(() => (element === undefined ? undefined : pillsInput?.registerField(element)));
  return (
    <input
      {...root}
      {...offered.onTheField()}
      {...heldText()}
      ref={(input: HTMLInputElement) => {
        element = input;
      }}
      type="text"
      id={field()?.id() ?? idFromItsTarget() ?? props.id}
      disabled={isDisabled()}
      onClick={(event) => {
        callHandler(props.onClick, event);
        offered.clicked(event);
      }}
      onMouseDown={(event) => {
        if (!props.pointer) event.stopPropagation();
        callHandler(offered.handlers().onMouseDown ?? props.onMouseDown, event);
      }}
    />
  );
}

PillsInputField.classes = { root: stableClass("PillsInputField", "root") };
PillsInputField.extend = extend<PillsInputFieldProps>;
PillsInputField.withProps = withProps(PillsInputField);
