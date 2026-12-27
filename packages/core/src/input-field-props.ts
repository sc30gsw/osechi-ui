import type { ComponentProps, JSX, ValidComponent } from "@solidjs/web";
import { omit } from "solid-js";
import type { Family } from "#/src/defaults.ts";
import { everyKeyOf } from "#/src/every-key.ts";
import type { inputVariables } from "#/src/Input.variables.ts";
import type { InputWrapperOrderItem } from "#/src/input-wrapper-content.tsx";
import type { InputDescriptionProps } from "#/src/InputDescription.tsx";
import type { InputErrorProps } from "#/src/InputError.tsx";
import type { InputLabelProps } from "#/src/InputLabel.tsx";
import type { InputSuccessProps } from "#/src/InputSuccess.tsx";
import type { LoaderProps } from "#/src/Loader.tsx";
import type { NativeSelectValue } from "#/src/native-select-value.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";

type NoContent = {
  children?: never;
  innerHTML?: never;
  innerText?: never;
  textContent?: never;
};

export type InputDivProps = ComponentProps<"div"> & NoContent;

export type HiddenInputProps = Omit<ComponentProps<"input">, `prop:${string}`>;

type PartProps<Props> = Omit<Props, "component" | keyof NoContent> &
  NoContent & { component?: ValidComponent };

export type InputFieldProps = {
  required?: boolean;
  variant?: "default" | "filled" | "unstyled";
  size?: VariableProp<typeof inputVariables, "input-height", ScaleValue<"control-height">>;
  radius?: VariableProp<typeof inputVariables, "input-radius">;
  leftSection?: JSX.Element;
  /** The props of the left section's `<div>`. `attributes.section` sits over its attributes. Its `class` joins the section's, and its `style` sits over `styles.section`. */
  leftSectionProps?: InputDivProps;
  leftSectionWidth?: VariableProp<typeof inputVariables, "input-left-section-width">;
  leftSectionPointerEvents?: VariableProp<
    typeof inputVariables,
    "input-left-section-pointer-events",
    JSX.CSSProperties["pointer-events"]
  >;
  rightSection?: JSX.Element;
  /** The props of the right section's `<div>`. `attributes.section` sits over its attributes. Its `class` joins the section's, and its `style` sits over `styles.section`. */
  rightSectionProps?: InputDivProps;
  rightSectionWidth?: VariableProp<typeof inputVariables, "input-right-section-width">;
  rightSectionPointerEvents?: VariableProp<
    typeof inputVariables,
    "input-right-section-pointer-events",
    JSX.CSSProperties["pointer-events"]
  >;
  bottomSection?: JSX.Element;
  /** The props of the bottom section's `<div>`. `attributes.bottomSection` sits over its attributes. Its `class` joins the section's, and its `style` sits over `styles.bottomSection`. */
  bottomSectionProps?: InputDivProps;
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
  /** The props of the root's `<div>`, over `attributes.root` and what the component writes there. Its `class` joins the root's, and its `style` sits over `style`. On `InputBase` and every field made on it, its `id` names the input, over `id`. */
  wrapperProps?: InputDivProps;
};

export type InputControlChildren<T extends ValidComponent> = {
  children?: [T] extends ["input"] ? never : JSX.Element;
};

export type InputControlProps<T extends ValidComponent> = {
  children?: [T] extends ["input"] ? never : JSX.Element;
  /** The value an uncontrolled field starts at and goes back to when its form is reset. On a `select` it is the value of an option there at the start. */
  defaultValue?:
    | (NativeSelectValue & (T extends "input" | "select" | "textarea" ? unknown : never))
    | ([T] extends ["select"]
        ? NativeSelectValue
        : ComponentProps<T> extends { defaultValue?: infer Value }
          ? Value
          : never);
};

export type InputWrapperOwnProps = {
  label?: JSX.Element;
  /** The props of the `Input.Label` that shows `label`, over what the wrapper gives it: `id`, `for`, `required`, `size`, `variant`, `labelElement` and the `attributes`, `classes` and `styles` of the `label` part. The input's `aria-labelledby` follows its `id`. */
  labelProps?: PartProps<InputLabelProps>;
  /** The props of the `Input.Description` that shows `description`, over what the wrapper gives it. Its `variant` applies only when the wrapper has none. The input's `aria-describedby` follows its `id`. */
  descriptionProps?: PartProps<InputDescriptionProps>;
  /** The props of the `Input.Error` that shows `error`, over what the wrapper gives it. Its `variant` applies only when the wrapper has none. The input's `aria-describedby` follows its `id`. */
  errorProps?: PartProps<InputErrorProps>;
  /** The props of the `Input.Success` that shows `success`, over what the wrapper gives it. Its `variant` applies only when the wrapper has none. The input's `aria-describedby` follows its `id`. */
  successProps?: PartProps<InputSuccessProps>;
  description?: JSX.Element;
  error?: JSX.Element;
  success?: JSX.Element;
  required?: boolean;
  withAsterisk?: boolean;
  inputContainer?: (children: JSX.Element) => JSX.Element;
  inputWrapperOrder?: readonly InputWrapperOrderItem[];
  labelElement?: "label" | "div";
};

export const inputFieldKeys = everyKeyOf<InputFieldProps>()([
  "bottomSection",
  "bottomSectionProps",
  "disabled",
  "inputSize",
  "leftSection",
  "leftSectionPointerEvents",
  "leftSectionProps",
  "leftSectionWidth",
  "loaderProps",
  "loading",
  "loadingPosition",
  "multiline",
  "pointer",
  "radius",
  "required",
  "rightSection",
  "rightSectionPointerEvents",
  "rightSectionProps",
  "rightSectionWidth",
  "rootRef",
  "size",
  "variant",
  "withAria",
  "withErrorStyles",
  "withSuccessStyles",
  "wrapperProps",
]);

export const inputWrapperKeys = everyKeyOf<InputWrapperOwnProps>()([
  "description",
  "descriptionProps",
  "error",
  "errorProps",
  "inputContainer",
  "inputWrapperOrder",
  "label",
  "labelElement",
  "labelProps",
  "required",
  "success",
  "successProps",
  "withAsterisk",
]);

export const inputFieldDefaults = {
  loading: false,
  loadingPosition: "right",
  multiline: false,
  pointer: false,
  required: false,
  size: "sm",
  withAria: true,
  withErrorStyles: true,
  withSuccessStyles: true,
} as const;

export const inputWrapperDefaults = {
  labelElement: "label",
  required: false,
} as const;

const forwardedFieldKeys = inputFieldKeys.filter(
  (key) => key !== "rootRef" && key !== "wrapperProps",
);

export const inputFamily: Family = [
  { component: "InputWrapper" },
  { component: "Input", props: [...forwardedFieldKeys, "wrapperProps", ...inputWrapperKeys] },
];

export function forwardedFieldProps<Props extends InputFieldProps>(
  props: Props,
): Omit<Pick<Props, (typeof inputFieldKeys)[number]>, "rootRef" | "wrapperProps"> {
  const keys: readonly PropertyKey[] = forwardedFieldKeys;
  return omit(props, (key) => !keys.includes(key));
}

export function ownWrapperProps<Props extends InputWrapperOwnProps>(
  props: Props,
): Pick<Props, (typeof inputWrapperKeys)[number]> {
  const keys: readonly PropertyKey[] = inputWrapperKeys;
  return omit(props, (key) => !keys.includes(key));
}

export type InputBaseOwnProps = InputFieldProps & InputWrapperOwnProps;
