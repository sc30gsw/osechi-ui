import type { JSX } from "@solidjs/web";
import { omit } from "solid-js";
import type { Family } from "#/src/defaults.ts";
import { everyKeyOf } from "#/src/every-key.ts";
import type { inputVariables } from "#/src/Input.variables.ts";
import type { InputWrapperOrderItem } from "#/src/input-wrapper-content.tsx";
import type { LoaderProps } from "#/src/Loader.tsx";
import { stylingKeys } from "#/src/part-props.ts";
import type { ScaleValue, VariableProp } from "#/src/style-props.ts";

export type InputFieldProps = {
  children?: never;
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
};

export type InputWrapperOwnProps = {
  label?: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  success?: JSX.Element;
  required?: boolean;
  withAsterisk?: boolean;
  inputContainer?: (children: JSX.Element) => JSX.Element;
  inputWrapperOrder?: readonly InputWrapperOrderItem[];
  labelElement?: "label" | "div";
};

export const inputFieldKeys = everyKeyOf<Omit<InputFieldProps, "children">>()([
  "bottomSection",
  "disabled",
  "inputSize",
  "leftSection",
  "leftSectionPointerEvents",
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
  "rightSectionWidth",
  "rootRef",
  "size",
  "variant",
  "withAria",
  "withErrorStyles",
  "withSuccessStyles",
]);

export const inputWrapperKeys = everyKeyOf<InputWrapperOwnProps>()([
  "description",
  "error",
  "inputContainer",
  "inputWrapperOrder",
  "label",
  "labelElement",
  "required",
  "success",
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

const forwardedFieldKeys = inputFieldKeys.filter((key) => key !== "rootRef");

const familyKeys = [...forwardedFieldKeys, ...inputWrapperKeys];

export const inputFamily: Family = [
  { component: "InputWrapper", props: [...familyKeys, ...stylingKeys] },
  { component: "Input", props: familyKeys },
];

export function forwardedFieldProps<Props extends InputFieldProps>(
  props: Props,
): Omit<Pick<Props, (typeof inputFieldKeys)[number]>, "rootRef"> {
  const keys: readonly PropertyKey[] = forwardedFieldKeys;
  return omit(props, (key) => !keys.includes(key));
}

export function wrapperProps<Props extends InputWrapperOwnProps>(
  props: Props,
): Pick<Props, (typeof inputWrapperKeys)[number]> {
  const keys: readonly PropertyKey[] = inputWrapperKeys;
  return omit(props, (key) => !keys.includes(key));
}

export type InputBaseOwnProps = InputFieldProps & InputWrapperOwnProps;
