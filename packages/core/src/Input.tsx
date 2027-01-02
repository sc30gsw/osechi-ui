import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { callHandler } from "#/src/call-handler.ts";
import { createDefaultOption } from "#/src/default-option.ts";
import { createHeldText } from "#/src/create-held-text.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import {
  type ControlAttribute,
  controlTakes,
  isLabelable,
} from "#/src/input-control-attributes.ts";
import {
  type InputControlProps,
  inputFieldDefaults,
  inputFieldKeys,
  type InputFieldProps,
} from "#/src/input-field-props.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { inputLook, unheldInputWiring } from "#/src/input-states.ts";
import { useInputOffsets, useInputStyling, useInputWrapper } from "#/src/input-wrapper-context.ts";
import type { InputContext } from "#/src/input-offsets.ts";
import { inputVariables } from "#/src/Input.variables.ts";
import { InputClearButton } from "#/src/InputClearButton.tsx";
import { madeInInput } from "#/src/input-context.ts";
import { InputDescription } from "#/src/InputDescription.tsx";
import { InputError } from "#/src/InputError.tsx";
import { InputLabel } from "#/src/InputLabel.tsx";
import { InputPlaceholder } from "#/src/InputPlaceholder.tsx";
import { InputSuccess } from "#/src/InputSuccess.tsx";
import { InputWrapper } from "#/src/InputWrapper.tsx";
import { isGiven } from "#/src/is-given.ts";
import { Loader } from "#/src/Loader.tsx";
import {
  componentOf,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { given, rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { takeOfferedProps } from "#/src/target-field.ts";
import { textId } from "#/src/text-id.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { writingDirection } from "#/src/writing-direction.stylex.ts";
import { wrappedRoot } from "#/src/wrapped-root.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const focusedDatetime =
  ':focus:where([type="date"], [type="datetime-local"], [type="month"], [type="time"])';

const fieldBox = "[data-field-box]";

const fieldInside = `${fieldBox}:has(:is(input, select):focus-visible)`;

const disabledField = 'input:disabled:not([type="hidden"])';

const disabledInside = `${fieldBox}:has(${disabledField})`;

const mouse = "@media (hover: hover)";
const notInUse = `:hover:not(:focus, [data-pointer]:active, :disabled, [data-disabled], ${fieldBox}:has(:is(input, select):focus, ${disabledField}))`;
const pressed = "[data-pointer]:active:not(:disabled, [data-disabled])";
const filled = '[data-variant="filled"]';
const unstyled = '[data-variant="unstyled"]';
const telephone = '[type="tel"]';
const telephoneFromTheRight = `${telephone}:is(${writingDirection.rightToLeft})`;
const phoneFontSize = "@media (max-width: 39.99rem)";
const fontSize = "var(--input-text-size, var(--input-fz))";

const aboveABottomSection = "[data-with-bottom-section]:not([data-multiline])";

const onASurface = {
  rest: `color-mix(in oklab, ${tokens["--osechi-color-field-on-grey"]} var(--osechi-input-grey-ground, 0%), ${tokens["--osechi-color-field-on-surface"]})`,
  hovered: `color-mix(in oklab, ${tokens["--osechi-color-field-on-grey-hover"]} var(--osechi-input-grey-ground, 0%), ${tokens["--osechi-color-field-on-surface-hover"]})`,
  edge: `color-mix(in oklab, color-mix(in oklab, ${tokens["--osechi-color-text"]} 14%, transparent) var(--osechi-input-grey-ground, 0%), ${tokens["--osechi-color-field-edge"]})`,
};

const styles = stylex.create({
  root: {
    "--input-bottom-section-height": {
      default: "0px",
      "[data-multiline][data-with-bottom-section]": "1.75rem",
    },
    "--input-edge": `var(--osechi-input-edge) 0 0 0 0.0625rem var(--osechi-color-surface-input-edge, ${onASurface.edge})`,
    "--input-fz": tokens["--osechi-font-size-sm"],
    "--input-grey": {
      default: "var(--osechi-input-fill, 0%)",
      [filled]: "100%",
      [unstyled]: "0%",
    },
    "--input-height": tokens["--osechi-control-height-sm"],
    "--input-left-section-pointer-events": "none",
    "--input-left-section-width": "var(--input-height)",
    "--input-placeholder-color": `color-mix(in oklab, ${tokens["--osechi-color-text"]} calc(var(--input-grey, 0%) / 4), ${tokens["--osechi-color-muted"]})`,
    "--input-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-xl"]})`,
    "--input-right-section-pointer-events": "none",
    "--input-right-section-width": "var(--input-height)",
    "--input-resize-grip": {
      default: "0px",
      ":has([data-resizable])": "1rem",
    },
    alignContent: {
      default: null,
      [aboveABottomSection]: "start",
    },
    display: {
      default: null,
      [aboveABottomSection]: "grid",
    },
    gridTemplateColumns: {
      default: null,
      [aboveABottomSection]: "minmax(0, 1fr)",
    },
    minWidth: {
      default: "var(--input-min-width, auto)",
      "[data-multiline]": 0,
    },
    position: "relative",
    width: "var(--input-width, 100%)",
  },
  input: {
    "--input-border-width": {
      default: "0.0625rem",
      [unstyled]: "0px",
    },
    "--input-padding-y": {
      default: "0px",
      [`[data-multiline]:not(${unstyled})`]:
        "max(0px, (var(--input-height) - 1.5em) / 2 - var(--input-border-width))",
      [`${fieldBox}[data-multiline]:not(${unstyled})`]:
        "max(0px, (var(--input-height) - 1.6em) / 2 - var(--input-border-width))",
    },
    alignContent: {
      default: "center",
      "[data-multiline]": "normal",
    },
    WebkitTapHighlightColor: "transparent",
    appearance: "none",
    backgroundColor: {
      default: `var(--osechi-color-surface-input, ${`color-mix(in oklch, ${onASurface.rest} calc(var(--input-grey, 0%) * 2), ${tokens["--osechi-color-surface"]})` as const})`,
      [filled]: tokens["--osechi-color-default"],
      [unstyled]: "transparent",
      [`${notInUse}:not(${unstyled}, ${filled})`]: {
        default: null,
        [mouse]: `var(--osechi-color-surface-input, ${`color-mix(in oklab, ${onASurface.hovered} calc(var(--input-grey, 0%) * 2), ${tokens["--osechi-color-field-hover"]})` as const})`,
      },
      [`${filled}${notInUse}`]: {
        default: null,
        [mouse]: tokens["--osechi-color-default-hover"],
      },
      [`${pressed}:not(${unstyled})`]: `color-mix(in oklab, ${tokens["--osechi-color-default-hover"]} var(--input-grey, 0%), ${tokens["--osechi-color-default"]})`,
    },
    borderColor: "transparent",
    borderRadius: {
      default: "var(--input-radius)",
      [unstyled]: 0,
    },
    borderStyle: {
      default: "solid",
      [unstyled]: "none",
    },
    borderWidth: "var(--input-border-width)",
    boxShadow: {
      default: `var(--input-edge, ${tokens["--osechi-shadow-xs"]})`,
      [filled]: "none",
      [unstyled]: "none",
    },
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: "text",
      [`[data-pointer]:not(:disabled, [data-disabled], ${disabledInside})`]:
        tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
      [disabledInside]: "not-allowed",
    },
    direction: { default: null, [telephone]: "ltr" },
    display: "block",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: { default: fontSize, [phoneFontSize]: `max(1rem, ${fontSize})` },
    fontWeight: "var(--input-fw, revert-layer)",
    height: {
      default: "var(--input-box-height, var(--input-height))",
      "[data-multiline]": "auto",
      "[data-multiline]:placeholder-shown": "var(--input-placeholder-height, auto)",
    },
    letterSpacing: "var(--input-letter-spacing, revert-layer)",
    lineHeight: 1.5,
    minHeight: "var(--input-box-height, var(--input-height))",
    opacity: {
      default: 1,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
      [disabledInside]: statuses.disabledOpacity,
    },
    outlineColor: {
      default: "transparent",
      ":focus-visible:not(:user-invalid, [data-error], [data-success])": focusRing.color,
      [`${focusedDatetime}:not(:user-invalid, [data-error], [data-success])`]: focusRing.color,
      [`${fieldInside}:not(:user-invalid, [data-error], [data-success])`]: focusRing.color,
      ":user-invalid": tokens["--osechi-color-error"],
      "[data-error]": tokens["--osechi-color-error"],
      "[data-success]:not(:user-invalid)": `var(--osechi-color-success, ${tokens["--osechi-color-teal-8"]})`,
    },
    outlineOffset: {
      default: focusRing.overTheLine,
      "@media (forced-colors: active)": focusRing.flush,
    },
    outlineStyle: "solid",
    outlineWidth: {
      default: "0px",
      ":focus-visible": focusRing.width,
      [focusedDatetime]: focusRing.width,
      [fieldInside]: focusRing.width,
      [`:user-invalid:not(${unstyled})`]: {
        default: "0.0625rem",
        ":focus-visible": focusRing.width,
        [focusedDatetime]: focusRing.width,
        [fieldInside]: focusRing.width,
      },
      [`:is([data-error], [data-success]):not(${unstyled})`]: {
        default: "0.0625rem",
        ":focus-visible": focusRing.width,
        [focusedDatetime]: focusRing.width,
        [fieldInside]: focusRing.width,
      },
    },
    overflow: {
      default: null,
      "[data-no-overflow]": "hidden",
    },
    paddingBlockEnd: "calc(var(--input-padding-y) + var(--input-bottom-section-height))",
    paddingBlockStart: "var(--input-padding-y)",
    paddingInlineEnd: {
      default: "var(--input-padding-x, 0.75rem)",
      [unstyled]: 0,
      "[data-with-right-section]": "var(--input-right-section-width)",
      [telephoneFromTheRight]: {
        default: "var(--input-padding-x, 0.75rem)",
        [unstyled]: 0,
        "[data-with-left-section]": "var(--input-left-section-width)",
      },
    },
    paddingInlineStart: {
      default: "var(--input-padding-x, 0.75rem)",
      [unstyled]: 0,
      "[data-with-left-section]": "var(--input-left-section-width)",
      [telephoneFromTheRight]: {
        default: "var(--input-padding-x, 0.75rem)",
        [unstyled]: 0,
        "[data-with-right-section]": "var(--input-right-section-width)",
      },
    },
    resize: "var(--input-resize, none)",
    textAlign: {
      default: "var(--input-text-align, start)",
      [telephoneFromTheRight]: "var(--input-text-align, end)",
    },
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color, box-shadow, outline-color, outline-width",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: `${tokens["--osechi-ease-smooth"]}, ${tokens["--osechi-ease-out"]}`,
    width: "100%",
    "::placeholder": { color: "var(--input-placeholder-color)", opacity: 1 },
  },
  section: {
    alignItems: "center",
    bottom: 0,
    color: tokens["--osechi-color-text"],
    display: "flex",
    gridRow: "1 / 2",
    insetInlineEnd: {
      default: null,
      '[data-position="right"]': 0,
    },
    insetInlineStart: {
      default: null,
      '[data-position="left"]': 0,
    },
    justifyContent: "center",
    pointerEvents: {
      default: "none",
      '[data-position="left"]': "var(--input-left-section-pointer-events, none)",
      '[data-position="right"]': "var(--input-right-section-pointer-events, none)",
    },
    position: "absolute",
    top: 0,
    width: {
      default: "var(--input-height)",
      '[data-position="left"]': "var(--input-left-section-width)",
      '[data-position="right"]': "var(--input-right-section-width)",
    },
    zIndex: 1,
  },
  bottomSection: {
    alignItems: {
      default: null,
      "[data-multiline]": "center",
    },
    bottom: {
      default: null,
      "[data-multiline]": "0.0625rem",
    },
    boxSizing: {
      default: null,
      "[data-multiline]": "border-box",
    },
    color: {
      default: "inherit",
      "[data-multiline]": tokens["--osechi-color-text"],
    },
    display: "flex",
    fontFamily: {
      default: null,
      "[data-multiline]": tokens["--osechi-font-family"],
    },
    fontSize: {
      default: null,
      "[data-multiline]": "var(--input-fz)",
    },
    height: {
      default: null,
      "[data-multiline]": "var(--input-bottom-section-height)",
    },
    insetInlineEnd: {
      default: null,
      "[data-multiline]": "calc(0.0625rem + var(--input-resize-grip))",
    },
    insetInlineStart: {
      default: null,
      "[data-multiline]": "0.0625rem",
    },
    paddingInline: {
      default: null,
      "[data-multiline]": "0.75rem",
    },
    pointerEvents: {
      default: null,
      "[data-multiline]": "var(--textarea-bottom-section-pointer-events, auto)",
    },
    position: {
      default: null,
      "[data-multiline]": "absolute",
    },
    width: {
      default: "100%",
      "[data-multiline]": "auto",
    },
  },
});

export type InputProps<T extends ValidComponent = "input"> = PolymorphicProps<
  T,
  typeof styles,
  InputFieldProps &
    InputControlProps<T> & {
      /** Marks the field as invalid. `Input` shows no message, so give it `true` or text; give an element to `Input.Wrapper` or `TextInput`, which show it. `Input` would create the element without showing it, and a development build then warns of a missed hydration key on a server-rendered page. */
      error?: JSX.Element;
      /** Marks the field as succeeded, unless it has an `error`. `Input` shows no message, so give it `true` or text; give an element to `Input.Wrapper` or `TextInput`, which show it. */
      success?: JSX.Element;
    },
  never,
  InputContext
>;

const loaderSize = (position: "left" | "right") =>
  `calc(var(--input-${position}-section-width, var(--input-height, var(--osechi-control-height-sm))) / 2)`;

const defaults = defaultsOf<InputProps>(inputVariables)({
  ...inputFieldDefaults,
  component: "input",
  variant: "default",
});

const rootVariables = rootVariablesOf(inputVariables, defaults, {
  variables: {
    "input-fz": "size",
    "input-height": "size",
    "input-left-section-pointer-events": "leftSectionPointerEvents",
    "input-left-section-width": "leftSectionWidth",
    "input-radius": "radius",
    "input-right-section-pointer-events": "rightSectionPointerEvents",
    "input-right-section-width": "rightSectionWidth",
  },
});

export function Input<T extends ValidComponent = "input">(props: InputProps<T>): JSX.Element;
export function Input(props: InputProps): JSX.Element;
export function Input(rawProps: InputProps) {
  const props = withDefaults(defaults, rawProps);
  const offered = takeOfferedProps(() => props);
  const idFromItsTarget = () => textId(offered.id());
  const wrapper = useInputWrapper();
  const offsets = useInputOffsets();
  const claim = wrapper?.claim({
    idFromItsTarget,
    id: () => textId(props.id),
    required: () => props.required,
    withAria: () => props.withAria,
    labelable: () => isLabelable(componentOf(props)),
  });
  const field = () => (claim?.held() ? claim : undefined);
  const styling = useInputStyling();
  const carried = wrapper?.field({
    root: "wrapper",
    input: "input",
    section: "section",
    bottomSection: "bottomSection",
  });
  const wiring = () =>
    field()?.wiring() ?? unheldInputWiring({ required: props.required, withAria: props.withAria });
  const { bottomSection, leftSection, rightSection } = madeInInput(
    { size: () => props.size },
    () => ({
      bottomSection: children(() => props.bottomSection),
      leftSection: children(() => props.leftSection),
      rightSection: children(() => props.rightSection),
    }),
  );
  const loaderAt = (position: "left" | "right") =>
    props.loading && props.loadingPosition === position;
  const withLeft = () => loaderAt("left") || rendersSomething(leftSection());
  const withRight = () => loaderAt("right") || rendersSomething(rightSection());
  const error = children(() => props.error);
  const success = children(() => props.success);
  const look = () =>
    inputLook({
      error: given(error()),
      success: given(success()),
      withErrorStyles: props.withErrorStyles,
      withSuccessStyles: props.withSuccessStyles,
    });
  const aria =
    <Value,>(value: () => Value | undefined) =>
    () =>
      props.withAria ? value() : undefined;
  const takes = (attribute: ControlAttribute) => controlTakes(attribute, componentOf(props));
  const { root, part } = createParts(inputVariables, styles, props, {
    context: offsets,
    control: "input",
    ring: "kept",
    fallback: {
      "aria-busy": aria(() => (props.loading ? ("true" as const) : undefined)),
      "aria-describedby": aria(() => field()?.describedBy()),
      "aria-disabled": aria(() =>
        props.disabled && !takes("disabled") ? ("true" as const) : undefined,
      ),
      "aria-invalid": aria(() => (given(error()) ? ("true" as const) : undefined)),
      "aria-labelledby": aria(() => field()?.labelledBy()),
      "aria-required": () =>
        wiring().ariaRequired && takes("required") ? ("true" as const) : undefined,
    },
    keep: [...inputFieldKeys, "children", "defaultValue", "dir", "error", "success"],
    ...rootVariables,
    get carried() {
      return styling ?? (claim?.holdsAField || claim?.held() === true ? carried : undefined);
    },
    mod: () => [
      sizeMod(props.size),
      {
        variant: props.variant,
        error: look() === "error",
        success: look() === "success",
        pointer: props.pointer,
        disabled: props.disabled,
        multiline: props.multiline,
        withLeftSection: withLeft(),
        withRightSection: withRight(),
        withBottomSection: rendersSomething(bottomSection()),
      },
    ],
  });
  const givenDir = () => (isGiven(props.dir) ? { dir: props.dir } : {});
  const handleClick = (event: MouseEvent) => {
    if (props.disabled) {
      event.preventDefault();
      return;
    }
    callHandler(props.onClick, event);
    offered.clicked(event);
  };
  const heldText = createHeldText(props, offered.handlers);
  const wrapped = wrappedRoot(root, props, () => props.wrapperProps);
  const defaultOption = createDefaultOption(
    () => componentOf(props) === "select",
    props,
    offered.ref,
  );
  const Control = dynamic(() => props.renderRoot ?? props.component);
  return (
    <div {...root} {...givenDir()} {...wrapped}>
      <Show when={withLeft()}>
        <div {...part("section", () => props.leftSectionProps)} data-position="left">
          <Show when={loaderAt("left")} fallback={leftSection()}>
            <Loader size={loaderSize("left")} {...props.loaderProps} />
          </Show>
        </div>
      </Show>
      <Control
        {...part("input")}
        {...offered.onTheField()}
        {...givenDir()}
        {...defaultOption()}
        {...heldText()}
        onClick={handleClick}
        id={field()?.id() ?? idFromItsTarget() ?? props.id}
        size={takes("size") ? props.inputSize : undefined}
        disabled={takes("disabled") ? props.disabled : undefined}
        required={takes("required") ? wiring().required : undefined}
        data-variant={props.variant}
        data-disabled={props.disabled ? "" : undefined}
        data-error={look() === "error" ? "" : undefined}
        data-success={look() === "success" ? "" : undefined}
        data-with-left-section={withLeft() ? "" : undefined}
        data-with-right-section={withRight() ? "" : undefined}
        data-pointer={props.pointer ? "" : undefined}
        data-multiline={props.multiline ? "" : undefined}
      >
        {componentOf(props) === "input" ? undefined : props.children}
      </Control>
      <Show when={withRight()}>
        <div {...part("section", () => props.rightSectionProps)} data-position="right">
          <Show when={loaderAt("right")} fallback={rightSection()}>
            <Loader size={loaderSize("right")} {...props.loaderProps} />
          </Show>
        </div>
      </Show>
      <Show when={rendersSomething(bottomSection())}>
        <div
          {...part("bottomSection", () => props.bottomSectionProps)}
          data-multiline={props.multiline ? "" : undefined}
        >
          {bottomSection()}
        </div>
      </Show>
    </div>
  );
}

Input.Wrapper = InputWrapper;
Input.ClearButton = InputClearButton;
Input.Label = InputLabel;
Input.Description = InputDescription;
Input.Error = InputError;
Input.Success = InputSuccess;
Input.Placeholder = InputPlaceholder;
Input.classes = {
  root: stableClass("Input", "root"),
  input: stableClass("Input", "input"),
  section: stableClass("Input", "section"),
  bottomSection: stableClass("Input", "bottomSection"),
};
Input.varsResolver = varsResolverOf(inputVariables, defaults, rootVariables);
Input.extend = extend<InputProps>;
const generic: <T extends ValidComponent = "input">(props: InputProps<T>) => JSX.Element = Input;
Input.withProps = withProps(generic);
