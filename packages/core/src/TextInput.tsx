import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, For, Show } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { inputLook, inputWiring } from "#/src/input-states.ts";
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
import { cssValue, type ScaleValue, type VariableProp } from "#/src/style-props.ts";
import { textInputVariables } from "#/src/TextInput.variables.ts";
import { tokens } from "#/src/tokens.stylex.ts";

type InputWrapperOrderItem = "label" | "input" | "description" | "error";

const defaultOrder: readonly InputWrapperOrderItem[] = ["label", "description", "input", "error"];

const styles = stylex.create({
  root: {
    "--input-fz": tokens["--osechi-font-size-sm"],
    "--input-height": tokens["--osechi-control-height-sm"],
    "--input-left-section-pointer-events": "none",
    "--input-left-section-width": "var(--input-height)",
    "--input-radius": `var(${defaultRadius.property}, ${tokens["--osechi-radius-md"]})`,
    "--input-right-section-pointer-events": "none",
    "--input-right-section-width": "var(--input-height)",
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
    lineHeight: 1.5,
  },
  label: {
    color: tokens["--osechi-color-text"],
    display: "inline-block",
    fontSize: "var(--input-label-size, 0.875rem)",
    fontWeight: 500,
    lineHeight: 1.5,
    overflowWrap: "break-word",
  },
  required: {
    color: tokens["--osechi-color-text"],
    marginInlineStart: "0.1875rem",
  },
  description: {
    color: tokens["--osechi-color-text"],
    fontSize: "var(--input-description-size, 0.75rem)",
    lineHeight: 1.4,
    margin: 0,
    overflowWrap: "break-word",
  },
  wrapper: {
    marginBottom: "var(--input-margin-bottom, 0)",
    marginTop: "var(--input-margin-top, 0)",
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
    paddingBlock: "var(--input-padding-y, 0)",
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
  error: {
    color: tokens["--osechi-color-text"],
    fontSize: "var(--input-error-size, 0.75rem)",
    lineHeight: 1.4,
    margin: 0,
    overflowWrap: "break-word",
  },
  success: {
    color: tokens["--osechi-color-text"],
    fontSize: "var(--input-success-size, 0.75rem)",
    lineHeight: 1.4,
    margin: 0,
    overflowWrap: "break-word",
  },
});

function messageSize(size: ScaleValue<"control-height"> | null | undefined): string | undefined {
  const written =
    size === null || size === undefined
      ? undefined
      : cssValue(textInputVariables.rows["input-fz"], size);
  return written === undefined ? undefined : `calc(${written} - 0.125rem)`;
}

function flag(on: unknown): "" | undefined {
  return on ? "" : undefined;
}

function given(value: unknown): boolean {
  return value === true || rendersSomething(value);
}

export type TextInputProps = ElementProps<
  "input",
  typeof styles,
  {
    children?: never;
    label?: JSX.Element;
    description?: JSX.Element;
    error?: JSX.Element;
    success?: JSX.Element;
    required?: boolean;
    withAsterisk?: boolean;
    inputContainer?: (children: JSX.Element) => JSX.Element;
    inputWrapperOrder?: readonly InputWrapperOrderItem[];
    labelElement?: "label" | "div";
    variant?: "default" | "filled" | "unstyled";
    size?: VariableProp<typeof textInputVariables, "input-height", ScaleValue<"control-height">>;
    radius?: VariableProp<typeof textInputVariables, "input-radius">;
    leftSection?: JSX.Element;
    leftSectionWidth?: VariableProp<typeof textInputVariables, "input-left-section-width">;
    leftSectionPointerEvents?: VariableProp<
      typeof textInputVariables,
      "input-left-section-pointer-events",
      JSX.CSSProperties["pointer-events"]
    >;
    rightSection?: JSX.Element;
    rightSectionWidth?: VariableProp<typeof textInputVariables, "input-right-section-width">;
    rightSectionPointerEvents?: VariableProp<
      typeof textInputVariables,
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

const defaults = defaultsOf<TextInputProps>(textInputVariables)({
  labelElement: "label",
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

export function TextInput(rawProps: TextInputProps) {
  const props = withDefaults(defaults, rawProps);
  const generatedId = createUniqueId();
  const baseId = () => props.id ?? generatedId;
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const bottomSection = children(() => props.bottomSection);
  const hasLabel = () => rendersSomething(label());
  const hasDescription = () => rendersSomething(description());
  const hasErrorMessage = () => rendersSomething(error());
  const hasSuccessMessage = () => rendersSomething(success());
  const wiring = () =>
    inputWiring({
      required: props.required,
      withAsterisk: props.withAsterisk,
      withAria: props.withAria,
      labelIsDiv: props.labelElement === "div",
      shown: {
        label: hasLabel(),
        description: hasDescription(),
        error: hasErrorMessage(),
        success: hasSuccessMessage(),
      },
    });
  const describedBy = () => {
    const ids = wiring().describedBy.map((message) => `${baseId()}-${message}`);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };
  const labelledBy = () => (wiring().labelledBy ? `${baseId()}-label` : undefined);
  const effectiveLeftSection = children(() =>
    props.loading && props.loadingPosition === "left" ? (
      <Loader size="xs" {...props.loaderProps} />
    ) : (
      props.leftSection
    ),
  );
  const effectiveRightSection = children(() =>
    props.loading && props.loadingPosition === "right" ? (
      <Loader size="xs" {...props.loaderProps} />
    ) : (
      props.rightSection
    ),
  );
  const hasLeftSection = () => rendersSomething(effectiveLeftSection());
  const hasRightSection = () => rendersSomething(effectiveRightSection());
  const hasBottomSection = () => rendersSomething(bottomSection());
  const look = () =>
    inputLook({
      error: given(error()),
      success: given(success()),
      withErrorStyles: props.withErrorStyles,
      withSuccessStyles: props.withSuccessStyles,
    });
  const { root, part } = createParts(textInputVariables, styles, props, {
    control: "input",
    own: { type: "text" },
    keep: [
      "bottomSection",
      "children",
      "description",
      "disabled",
      "error",
      "inputContainer",
      "inputSize",
      "inputWrapperOrder",
      "label",
      "labelElement",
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
      "withAsterisk",
      "withErrorStyles",
      "withSuccessStyles",
    ],
    variables: {
      "input-description-size": ({ size }) => messageSize(size),
      "input-error-size": ({ size }) => messageSize(size),
      "input-fz": "size",
      "input-height": "size",
      "input-label-size": "size",
      "input-left-section-pointer-events": "leftSectionPointerEvents",
      "input-left-section-width": "leftSectionWidth",
      "input-radius": "radius",
      "input-right-section-pointer-events": "rightSectionPointerEvents",
      "input-right-section-width": "rightSectionWidth",
      "input-success-size": ({ size }) => messageSize(size),
    },
    mod: () => ({
      variant: props.variant,
      size: props.size,
      error: look() === "error",
      success: look() === "success",
    }),
  });
  const ownAriaInvalid = () => (props.withAria && given(error()) ? "true" : undefined);
  const handleLabelMouseDown = (event: MouseEvent) => {
    if (event.detail > 1) event.preventDefault();
  };
  const order = () => props.inputWrapperOrder ?? defaultOrder;
  const fieldWrapper = children(() => (
    <div
      {...part("wrapper")}
      data-variant={props.variant}
      data-size={typeof props.size === "string" ? props.size : undefined}
      data-error={flag(look() === "error")}
      data-success={flag(look() === "success")}
      data-pointer={flag(props.pointer)}
      data-disabled={flag(props.disabled)}
      data-multiline={flag(props.multiline)}
      data-with-left-section={flag(hasLeftSection())}
      data-with-right-section={flag(hasRightSection())}
      data-with-bottom-section={flag(hasBottomSection())}
    >
      <Show when={hasLeftSection()}>
        <div {...part("section")} data-position="left">
          {effectiveLeftSection()}
        </div>
      </Show>
      <input
        {...part("input")}
        aria-invalid={props["aria-invalid"] ?? ownAriaInvalid()}
        aria-describedby={props["aria-describedby"] ?? describedBy()}
        aria-labelledby={props["aria-labelledby"] ?? labelledBy()}
        id={baseId()}
        size={props.inputSize}
        disabled={props.disabled}
        required={wiring().required}
        aria-required={wiring().ariaRequired ? "true" : undefined}
        data-variant={props.variant}
        data-disabled={flag(props.disabled)}
        data-error={flag(look() === "error")}
        data-success={flag(look() === "success")}
        data-with-left-section={flag(hasLeftSection())}
        data-with-right-section={flag(hasRightSection())}
        data-pointer={flag(props.pointer)}
        data-multiline={flag(props.multiline)}
      />
      <Show when={hasRightSection()}>
        <div {...part("section")} data-position="right">
          {effectiveRightSection()}
        </div>
      </Show>
      <Show when={hasBottomSection()}>
        <div {...part("bottomSection")}>{bottomSection()}</div>
      </Show>
    </div>
  ));
  const inputNode = () =>
    props.inputContainer ? props.inputContainer(fieldWrapper()) : fieldWrapper();
  return (
    <div {...root} ref={(element) => props.rootRef?.(element)}>
      <For each={order()}>
        {(item) => (
          <>
            <Show when={item === "label" && hasLabel()}>
              <Show
                when={props.labelElement === "div"}
                fallback={
                  <label
                    {...part("label")}
                    id={`${baseId()}-label`}
                    for={baseId()}
                    data-required={flag(wiring().asterisk)}
                    onMouseDown={handleLabelMouseDown}
                  >
                    {label()}
                    <Show when={wiring().asterisk}>
                      <span {...part("required")} aria-hidden="true">
                        *
                      </span>
                    </Show>
                  </label>
                }
              >
                <div
                  {...part("label")}
                  id={`${baseId()}-label`}
                  data-required={flag(wiring().asterisk)}
                  onMouseDown={handleLabelMouseDown}
                >
                  {label()}
                  <Show when={wiring().asterisk}>
                    <span {...part("required")} aria-hidden="true">
                      *
                    </span>
                  </Show>
                </div>
              </Show>
            </Show>
            <Show when={item === "description" && hasDescription()}>
              <p {...part("description")} id={`${baseId()}-description`}>
                {description()}
              </p>
            </Show>
            <Show when={item === "input"}>{inputNode()}</Show>
            <Show when={item === "error" && hasErrorMessage()}>
              <p {...part("error")} aria-live="polite" aria-atomic="true" id={`${baseId()}-error`}>
                {error()}
              </p>
            </Show>
          </>
        )}
      </For>
      <Show when={hasSuccessMessage()}>
        <p {...part("success")} id={`${baseId()}-success`}>
          {success()}
        </p>
      </Show>
    </div>
  );
}

TextInput.classes = {
  root: stableClass("TextInput", "root"),
  label: stableClass("TextInput", "label"),
  required: stableClass("TextInput", "required"),
  description: stableClass("TextInput", "description"),
  wrapper: stableClass("TextInput", "wrapper"),
  input: stableClass("TextInput", "input"),
  section: stableClass("TextInput", "section"),
  bottomSection: stableClass("TextInput", "bottomSection"),
  error: stableClass("TextInput", "error"),
  success: stableClass("TextInput", "success"),
};
TextInput.extend = extend<TextInputProps>;
TextInput.withProps = withProps(TextInput);
