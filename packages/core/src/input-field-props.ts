import type { JSX } from "@solidjs/web";
import type { inputVariables } from "#/src/Input.variables.ts";
import type { InputWrapperOrderItem } from "#/src/input-wrapper-content.tsx";
import type { LoaderProps } from "#/src/Loader.tsx";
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

export type InputBaseOwnProps = InputFieldProps & {
  label?: JSX.Element;
  description?: JSX.Element;
  error?: JSX.Element;
  success?: JSX.Element;
  withAsterisk?: boolean;
  inputContainer?: (children: JSX.Element) => JSX.Element;
  inputWrapperOrder?: readonly InputWrapperOrderItem[];
  labelElement?: "label" | "div";
};
