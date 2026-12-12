import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { inputLook } from "#/src/input-states.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { inputVariables } from "#/src/Input.variables.ts";
import { InputDescription } from "#/src/InputDescription.tsx";
import { InputError } from "#/src/InputError.tsx";
import { InputLabel } from "#/src/InputLabel.tsx";
import { InputPlaceholder } from "#/src/InputPlaceholder.tsx";
import { InputSuccess } from "#/src/InputSuccess.tsx";
import { InputWrapper } from "#/src/InputWrapper.tsx";
import { Loader, type LoaderProps } from "#/src/Loader.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { primaryColors } from "#/src/primary-colors.stylex.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--input-fz": tokens["--osechi-font-size-sm"],
    "--input-height": tokens["--osechi-control-height-sm"],
    "--input-left-section-pointer-events": "none",
    "--input-left-section-width": "var(--input-height)",
    "--input-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]})`,
    "--input-right-section-pointer-events": "none",
    "--input-right-section-width": "var(--input-height)",
    position: "relative",
    width: "100%",
  },
  input: {
    appearance: "none",
    backgroundColor: {
      default: tokens["--osechi-color-body"],
      '[data-variant="filled"]': tokens["--osechi-color-surface"],
      '[data-variant="unstyled"]': "transparent",
    },
    borderColor: {
      default: tokens["--osechi-color-border"],
      '[data-variant="filled"]': "transparent",
      '[data-variant="unstyled"]': "transparent",
      ":focus-visible": primaryColors["6"],
      "[data-error]": tokens["--osechi-color-error"],
      ":user-invalid": tokens["--osechi-color-error"],
    },
    borderRadius: {
      default: "var(--input-radius)",
      '[data-variant="unstyled"]': 0,
    },
    borderStyle: {
      default: "solid",
      '[data-variant="unstyled"]': "none",
    },
    borderWidth: {
      default: "1px",
      "[data-error]": "2px",
      ":user-invalid": "2px",
      '[data-variant="unstyled"]': 0,
    },
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: {
      default: "text",
      "[data-pointer]": "pointer",
      ":disabled": "not-allowed",
      "[data-disabled]": "not-allowed",
    },
    display: "block",
    fontFamily: "inherit",
    fontSize: "var(--input-fz)",
    height: {
      default: "var(--input-height)",
      "[data-multiline]": "auto",
    },
    lineHeight: 1.5,
    minHeight: "var(--input-height)",
    opacity: {
      default: 1,
      ":disabled": statuses.disabledOpacity,
      "[data-disabled]": statuses.disabledOpacity,
    },
    outlineColor: primaryColors["6"],
    outlineOffset: 0,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: statuses.focusRingWidth,
    paddingBlock: 0,
    paddingInlineEnd: {
      default: "0.75rem",
      "[data-with-right-section]": "var(--input-right-section-width)",
      '[data-variant="unstyled"]': 0,
    },
    paddingInlineStart: {
      default: "0.75rem",
      "[data-with-left-section]": "var(--input-left-section-width)",
      '[data-variant="unstyled"]': 0,
    },
    pointerEvents: {
      default: null,
      ":disabled": "none",
    },
    width: "100%",
  },
  section: {
    alignItems: "center",
    bottom: 0,
    color: tokens["--osechi-color-text"],
    display: "flex",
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
    display: "flex",
    width: "100%",
  },
});

export type InputProps = ElementProps<
  "input",
  typeof styles,
  {
    children?: never;
    error?: boolean;
    success?: boolean;
    required?: boolean;
    variant?: "default" | "filled" | "unstyled";
    size?: VariableProp<typeof inputVariables, "input-height", ScaleValue<"control-height">>;
    radius?: VariableProp<typeof inputVariables, "input-radius">;
    leftSection?: JSX.Element;
    leftSectionWidth?: VariableProp<typeof inputVariables, "input-left-section-width">;
    leftSectionPointerEvents?: VariableProp<
      typeof inputVariables,
      "input-left-section-pointer-events",
      JSX.CSSProperties["pointer-events"]
    >;
    rightSection?: JSX.Element;
    rightSectionWidth?: VariableProp<typeof inputVariables, "input-right-section-width">;
    rightSectionPointerEvents?: VariableProp<
      typeof inputVariables,
      "input-right-section-pointer-events",
      JSX.CSSProperties["pointer-events"]
    >;
    bottomSection?: JSX.Element;
    disabled?: boolean;
    pointer?: boolean;
    withErrorStyles?: boolean;
    withSuccessStyles?: boolean;
    multiline?: boolean;
    inputSize?: string;
    loading?: boolean;
    loadingPosition?: "left" | "right";
    loaderProps?: LoaderProps;
    withAria?: boolean;
    rootRef?: (element: HTMLDivElement) => void;
  }
>;

const defaults = defaultsOf<InputProps>(inputVariables)({
  loading: false,
  loadingPosition: "right",
  multiline: false,
  pointer: false,
  required: false,
  size: "sm",
  variant: "default",
  withAria: true,
  withErrorStyles: true,
  withSuccessStyles: true,
});

export function Input(rawProps: InputProps) {
  const props = withDefaults(defaults, rawProps);
  const wrapper = useInputWrapper();
  const bottomSection = children(() => props.bottomSection);
  const leftSection = children(() => props.leftSection);
  const rightSection = children(() => props.rightSection);
  const loaderAt = (position: "left" | "right") =>
    props.loading && props.loadingPosition === position;
  const withLeft = () => loaderAt("left") || rendersSomething(leftSection());
  const withRight = () => loaderAt("right") || rendersSomething(rightSection());
  const look = () =>
    inputLook({
      error: Boolean(props.error),
      success: Boolean(props.success),
      withErrorStyles: props.withErrorStyles,
      withSuccessStyles: props.withSuccessStyles,
    });
  const aria =
    <Value,>(value: () => Value | undefined) =>
    () =>
      props.withAria ? value() : undefined;
  const { root, part } = createParts(inputVariables, styles, props, {
    control: "input",
    fallback: {
      "aria-describedby": aria(() => wrapper?.describedBy()),
      "aria-invalid": aria(() => (props.error ? ("true" as const) : undefined)),
      "aria-labelledby": aria(() => wrapper?.labelledBy()),
      "aria-required": aria(() =>
        !props.required && wrapper?.ariaRequired() === true ? ("true" as const) : undefined,
      ),
    },
    keep: [
      "bottomSection",
      "children",
      "disabled",
      "error",
      "inputSize",
      "leftSection",
      "loaderProps",
      "loading",
      "loadingPosition",
      "multiline",
      "pointer",
      "required",
      "rightSection",
      "rootRef",
      "size",
      "success",
      "variant",
      "withAria",
      "withErrorStyles",
      "withSuccessStyles",
    ],
    variables: {
      "input-fz": "size",
      "input-height": "size",
      "input-left-section-pointer-events": "leftSectionPointerEvents",
      "input-left-section-width": "leftSectionWidth",
      "input-radius": "radius",
      "input-right-section-pointer-events": "rightSectionPointerEvents",
      "input-right-section-width": "rightSectionWidth",
    },
    carried: wrapper?.field({
      root: "wrapper",
      input: "input",
      section: "section",
      bottomSection: "bottomSection",
    }),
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
  return (
    <div {...root} ref={(element) => props.rootRef?.(element)}>
      <Show when={withLeft()}>
        <div {...part("section")} data-position="left">
          <Show when={loaderAt("left")} fallback={leftSection()}>
            <Loader size="xs" {...props.loaderProps} />
          </Show>
        </div>
      </Show>
      <input
        {...part("input")}
        {...(wrapper === null ? {} : { id: wrapper.inputId() })}
        size={props.inputSize}
        disabled={props.disabled}
        required={props.withAria && props.required}
        data-variant={props.variant}
        data-disabled={props.disabled ? "" : undefined}
        data-error={look() === "error" ? "" : undefined}
        data-success={look() === "success" ? "" : undefined}
        data-with-left-section={withLeft() ? "" : undefined}
        data-with-right-section={withRight() ? "" : undefined}
        data-pointer={props.pointer ? "" : undefined}
        data-multiline={props.multiline ? "" : undefined}
      />
      <Show when={withRight()}>
        <div {...part("section")} data-position="right">
          <Show when={loaderAt("right")} fallback={rightSection()}>
            <Loader size="xs" {...props.loaderProps} />
          </Show>
        </div>
      </Show>
      <Show when={rendersSomething(bottomSection())}>
        <div {...part("bottomSection")}>{bottomSection()}</div>
      </Show>
    </div>
  );
}

Input.Wrapper = InputWrapper;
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
Input.extend = extend<InputProps>;
Input.withProps = withProps(Input);
