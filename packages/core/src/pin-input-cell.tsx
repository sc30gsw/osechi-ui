import { type ComponentProps, isServer, type JSX } from "@solidjs/web";
import { createSignal, omit } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { Input, type InputProps } from "#/src/Input.tsx";
import { unheldInputWiring } from "#/src/input-states.ts";
import {
  type ClaimingInput,
  type InputCarriers,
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
  readonly onText: (text: string, composing: boolean) => void;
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
  readonly name: string;
  readonly placeholder: string;
  readonly text: string;
  readonly field: InputCarriers["field"];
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
  "--input-fz": "calc(var(--pin-input-size) * 0.45)",
  "--input-height": "var(--pin-input-size)",
  "--input-padding": "0px",
  "--input-text-align": "center",
};

export function PinInputCell(props: CellProps): JSX.Element {
  const wrapper = useInputWrapper();
  const [focused, setFocused] = createSignal(false);
  const claim = (input: ClaimingInput) => {
    const outer = props.takesTheField ? wrapper?.claim(input) : undefined;
    const field = () => (outer?.held() ? outer : undefined);
    return {
      held: () => true,
      id: () => field()?.id() ?? input.id() ?? "",
      wiring: () =>
        field()?.wiring() ??
        unheldInputWiring({ required: input.required(), withAria: input.withAria() }),
      describedBy: () => field()?.describedBy(),
      labelledBy: () => field()?.labelledBy(),
    };
  };
  const after =
    <Name extends HandlerName>(name: Name, handle: (event: EventOf<Name>) => void) =>
    (event: EventOf<Name>) => {
      callHandler(props.given?.[name], event);
      if (!event.defaultPrevented) handle(event);
    };
  return (
    <InputWrapperContext value={{ messages: () => undefined, field: props.field, claim }}>
      <Input
        {...omit(props, "events", "field", "given", "name", "onElement", "takesTheField", "text")}
        w="calc(var(--pin-input-size) - 2px)"
        miw={0}
        aria-label={props.name}
        placeholder={focused() ? "" : props.placeholder}
        {...(isServer ? { value: props.text } : {})}
        {...props.given}
        data-cell=""
        vars={(theme, cellProps) => {
          const vars = props.given?.vars?.(theme, cellProps);
          return { ...vars, root: { ...cellVariables, ...vars?.root } };
        }}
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
          props.events.onText(event.currentTarget.value, event.isComposing),
        )}
        onKeyDown={after("onKeyDown", (event) => props.events.onKey(event))}
        onPaste={after("onPaste", (event) => {
          event.preventDefault();
          props.events.onPasted(event.clipboardData?.getData("text/plain") ?? "");
        })}
      />
    </InputWrapperContext>
  );
}
