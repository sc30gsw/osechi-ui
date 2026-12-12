import type { JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { inputWiring } from "#/src/input-states.ts";
import { type InputCarriers, InputWrapperContext } from "#/src/input-wrapper-context.ts";
import { InputDescription } from "#/src/InputDescription.tsx";
import { InputError } from "#/src/InputError.tsx";
import { InputLabel } from "#/src/InputLabel.tsx";
import { InputSuccess } from "#/src/InputSuccess.tsx";
import { rendersSomething } from "#/src/renders-something.ts";
import type { ScaleValue } from "#/src/style-props.ts";

export type InputWrapperOrderItem = "label" | "input" | "description" | "error";

const defaultOrder: readonly InputWrapperOrderItem[] = ["label", "description", "input", "error"];

type InputWrapperContentProps = {
  readonly carriers: InputCarriers;
  readonly inputId: string;
  readonly label: JSX.Element;
  readonly description: JSX.Element;
  readonly error: JSX.Element;
  readonly success: JSX.Element;
  readonly required: boolean;
  readonly withAsterisk: boolean | undefined;
  readonly withAria: boolean;
  readonly labelElement: "label" | "div";
  readonly inputWrapperOrder: readonly InputWrapperOrderItem[] | undefined;
  readonly inputContainer: ((children: JSX.Element) => JSX.Element) | undefined;
  readonly size: ScaleValue<"font-size"> | null | undefined;
  readonly children: JSX.Element;
};

export function InputWrapperContent(props: InputWrapperContentProps): JSX.Element {
  const order = () => props.inputWrapperOrder ?? defaultOrder;
  const placed = (item: InputWrapperOrderItem) => order().includes(item);
  const hasLabel = () => rendersSomething(props.label);
  const hasDescription = () => rendersSomething(props.description);
  const hasError = () => rendersSomething(props.error);
  const hasSuccess = () => rendersSomething(props.success);
  const wiring = () =>
    inputWiring({
      required: props.required,
      withAsterisk: props.withAsterisk,
      withAria: props.withAria,
      labelIsDiv: props.labelElement === "div",
      shown: {
        label: hasLabel() && placed("label"),
        description: hasDescription() && placed("description"),
        error: hasError() && placed("error"),
        success: hasSuccess() && placed("error"),
      },
    });
  const describedBy = () => {
    const ids = wiring().describedBy.map((message) => `${props.inputId}-${message}`);
    return ids.length > 0 ? ids.join(" ") : undefined;
  };
  return (
    <InputWrapperContext
      value={{
        ...props.carriers,
        inputId: () => props.inputId,
        describedBy,
        labelledBy: () => (wiring().labelledBy ? `${props.inputId}-label` : undefined),
        ariaRequired: () => wiring().ariaRequired,
      }}
    >
      <For each={order()}>
        {(item) => (
          <>
            <Show when={item === "label" && hasLabel()}>
              <InputLabel<"label" | "div">
                component={props.labelElement}
                id={`${props.inputId}-label`}
                {...(props.labelElement === "label" ? { for: props.inputId } : {})}
                required={wiring().asterisk}
                size={props.size}
              >
                {props.label}
              </InputLabel>
            </Show>
            <Show when={item === "description" && hasDescription()}>
              <InputDescription id={`${props.inputId}-description`} size={props.size}>
                {props.description}
              </InputDescription>
            </Show>
            <Show when={item === "input"}>
              {props.inputContainer ? props.inputContainer(props.children) : props.children}
            </Show>
            <Show when={item === "error" && hasError()}>
              <InputError id={`${props.inputId}-error`} size={props.size}>
                {props.error}
              </InputError>
            </Show>
            <Show when={item === "error" && hasSuccess()}>
              <InputSuccess id={`${props.inputId}-success`} size={props.size}>
                {props.success}
              </InputSuccess>
            </Show>
          </>
        )}
      </For>
    </InputWrapperContext>
  );
}
