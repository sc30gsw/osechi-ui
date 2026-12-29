import { createContext, useContext } from "solid-js";
import type { InputWiring } from "#/src/input-states.ts";
import type { CarriedStyling } from "#/src/carried-styling.ts";

export type InputWrapperPart = "label" | "required" | "description" | "error" | "success";

export type InputFieldPart = "wrapper" | "input" | "section" | "bottomSection";

type Carry<OuterPart extends string> = <OwnPart extends string>(
  parts: CarriedStyling<OwnPart, OuterPart>["parts"],
) => CarriedStyling<OwnPart, OuterPart> | undefined;

export type InputCarriers = {
  readonly messages: Carry<InputWrapperPart>;
  readonly field: Carry<InputFieldPart>;
};

export type ClaimingInput = {
  readonly idFromItsTarget?: () => string | undefined;
  readonly id: () => string | undefined;
  readonly required: () => boolean;
  readonly withAria: () => boolean;
  readonly labelable: () => boolean;
};

type ClaimedField = {
  readonly holdsAField: boolean;
  readonly held: () => boolean;
  readonly id: () => string;
  readonly wiring: () => InputWiring;
  readonly describedBy: () => string | undefined;
  readonly labelledBy: () => string | undefined;
};

type InputWrapperContextValue = Pick<InputCarriers, "field"> & {
  readonly claim: (input: ClaimingInput) => ClaimedField;
  readonly labelIdOf: (nextInputId: string) => string | undefined;
};

export const InputMessagesContext = createContext<InputCarriers["messages"] | null>(null);

export const useInputMessages = () => useContext(InputMessagesContext);

export const InputWrapperContext = createContext<InputWrapperContextValue | null>(null);

export function useInputWrapper(): InputWrapperContextValue | null {
  return useContext(InputWrapperContext);
}

export type InputStyling = CarriedStyling<"root" | "input" | "section" | "bottomSection">;

export const InputStylingContext = createContext<InputStyling | null>(null);

export function useInputStyling(): InputStyling | null {
  return useContext(InputStylingContext);
}
