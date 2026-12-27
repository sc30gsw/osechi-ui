import { createContext, merge, useContext } from "solid-js";
import type { InputWiring } from "#/src/input-states.ts";
import type { CarriedStyling } from "#/src/carried-styling.ts";
import type { ScaleValue } from "#/src/style-props.ts";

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
  readonly id: () => string | undefined;
  readonly required: () => boolean;
  readonly withAria: () => boolean;
  readonly labelable: () => boolean;
};

type ClaimedField = {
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

type InputMessagesContextValue = {
  readonly carry: InputCarriers["messages"];
  readonly size: () => ScaleValue<"font-size"> | null | undefined;
};

export const InputMessagesContext = createContext<InputMessagesContextValue | null>(null);

type Sized = { readonly size?: ScaleValue<"font-size"> | null };

export function useInputMessages<Props extends Sized>(
  given: Props,
): { readonly carry: InputCarriers["messages"] | undefined; readonly props: Props } {
  const messages = useContext(InputMessagesContext);
  if (messages === null) return { carry: undefined, props: given };
  return {
    carry: messages.carry,
    props: merge(given, {
      get size() {
        return given.size ?? messages.size();
      },
    }) as Props,
  };
}

export const InputWrapperContext = createContext<InputWrapperContextValue | null>(null);

export function useInputWrapper(): InputWrapperContextValue | null {
  return useContext(InputWrapperContext);
}

export type InputStyling = CarriedStyling<"root" | "input" | "section" | "bottomSection">;

export const InputStylingContext = createContext<InputStyling | null>(null);

export function useInputStyling(): InputStyling | null {
  return useContext(InputStylingContext);
}
