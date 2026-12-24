import { type ComponentProps, isServer, type JSX } from "@solidjs/web";
import { createSignal, latest, omit } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { TypedText } from "#/src/create-pin-cells.ts";
import { Input, type InputProps } from "#/src/Input.tsx";
import {
  type InputStyling,
  InputStylingContext,
  InputWrapperContext,
  useInputWrapper,
} from "#/src/input-wrapper-context.ts";
import { giveRef } from "#/src/give-ref.ts";

export type PinInputPart = "pinInput" | "input";

export type PinInputCellProps = Omit<
  InputProps,
  "children" | "component" | "defaultValue" | "renderRoot" | "value"
> & { readonly [data: `data-${string}`]: string | number | boolean | undefined };

type CellEvents = {
  readonly onText: (typed: TypedText) => void;
  readonly onComposed: (text: string) => void;
  readonly onKey: (event: KeyboardEvent) => void;
  readonly onPasted: (text: string) => void;
};

type CellProps = Pick<
  InputProps,
  | "autocomplete"
  | "autofocus"
  | "disabled"
  | "error"
  | "id"
  | "inputmode"
  | "radius"
  | "readonly"
  | "size"
  | "success"
  | "type"
  | "variant"
> & {
  readonly label: string;
  readonly placeholder: string;
  readonly text: string;
  readonly styling: InputStyling;
  readonly takesTheField: boolean;
  readonly given: PinInputCellProps | undefined;
  readonly events: CellEvents;
  readonly onElement: (element: HTMLInputElement) => void;
};

type HandlerName = "onBlur" | "onCompositionEnd" | "onFocus" | "onInput" | "onKeyDown" | "onPaste";

type EventOf<Name extends HandlerName> = Parameters<
  Extract<NonNullable<ComponentProps<"input">[Name]>, (event: never) => void>
>[0];

const cellVariables = {
  "--input-fw": "600",
  "--input-fz": "calc(var(--pin-input-size) * 0.45)",
  "--input-height": "var(--pin-input-size)",
  "--input-letter-spacing": "-0.015em",
  "--input-min-width": "0",
  "--input-padding-x": "0",
  "--input-text-align": "center",
  "--input-width": "calc(var(--pin-input-size) - 2px)",
};

export function PinInputCell(props: CellProps): JSX.Element {
  const wrapper = useInputWrapper();
  const [focused, setFocused] = createSignal(false);
  const after =
    <Name extends HandlerName>(name: Name, handle: (event: EventOf<Name>) => void) =>
    (event: EventOf<Name>) => {
      callHandler(props.given?.[name], event);
      if (!event.defaultPrevented) handle(event);
    };
  return (
    <InputWrapperContext value={props.takesTheField ? wrapper : null}>
      <InputStylingContext value={props.styling}>
        <Input
          {...omit(
            props,
            "events",
            "given",
            "label",
            "onElement",
            "styling",
            "takesTheField",
            "text",
          )}
          aria-label={props.label}
          placeholder={latest(focused) ? "" : props.placeholder}
          {...(isServer ? { value: props.text } : {})}
          {...props.given}
          style={[cellVariables, props.given?.style]}
          ref={(element: HTMLInputElement) => {
            props.onElement(element);
            giveRef(props.given?.ref, element);
          }}
          onBlur={after("onBlur", () => setFocused(false))}
          onCompositionEnd={after("onCompositionEnd", (event) =>
            props.events.onComposed(event.currentTarget.value),
          )}
          onFocus={after("onFocus", (event) => {
            event.currentTarget.select();
            setFocused(true);
          })}
          onInput={after("onInput", (event) =>
            props.events.onText({
              text: event.currentTarget.value,
              composing: event.isComposing,
              at: event.timeStamp,
            }),
          )}
          onKeyDown={after("onKeyDown", (event) => props.events.onKey(event))}
          onPaste={after("onPaste", (event) => {
            event.preventDefault();
            props.events.onPasted(event.clipboardData?.getData("text/plain") ?? "");
          })}
        />
      </InputStylingContext>
    </InputWrapperContext>
  );
}
