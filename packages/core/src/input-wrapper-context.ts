import { createContext, useContext } from "solid-js";
import type { CarriedStyling } from "#/src/parts.ts";

export type InputWrapperPart = "label" | "required" | "description" | "error" | "success";

export type InputFieldPart = "wrapper" | "input" | "section" | "bottomSection";

type Carry<OuterPart extends string> = <OwnPart extends string>(
  parts: CarriedStyling<OwnPart, OuterPart>["parts"],
) => CarriedStyling<OwnPart, OuterPart> | undefined;

export type InputCarriers = {
  readonly messages: Carry<InputWrapperPart>;
  readonly field: Carry<InputFieldPart>;
};

type InputWrapperContextValue = InputCarriers & {
  readonly inputId: () => string;
  readonly describedBy: () => string | undefined;
  readonly labelledBy: () => string | undefined;
  readonly ariaRequired: () => boolean;
};

export const InputWrapperContext = createContext<InputWrapperContextValue | null>(null);

export function useInputWrapper(): InputWrapperContextValue | null {
  return useContext(InputWrapperContext);
}
