import type { JSX } from "@solidjs/web";
import { children, For, Show, untrack } from "solid-js";
import { inputWiring } from "#/src/input-states.ts";
import {
  type ClaimingInput,
  type InputCarriers,
  InputWrapperContext,
} from "#/src/input-wrapper-context.ts";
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
  let claimed: ClaimingInput | undefined;
  const inputId = () => claimed?.id() ?? props.inputId;
  const order = () => props.inputWrapperOrder ?? defaultOrder;
  const placed = (item: InputWrapperOrderItem) => order().includes(item);
  const wiring = () =>
    inputWiring({
      required: claimed?.required() ?? false,
      marked: props.required,
      withAsterisk: props.withAsterisk,
      withAria: props.withAria && (claimed?.withAria() ?? true),
      labelIsDiv: props.labelElement === "div",
      shown: {
        label: rendersSomething(props.label) && placed("label"),
        description: rendersSomething(props.description) && placed("description"),
        error: rendersSomething(props.error) && placed("error"),
        success: rendersSomething(props.success),
      },
    });
  const field = {
    id: inputId,
    wiring,
    describedBy: () => {
      const ids = wiring().describedBy.map((message) => `${inputId()}-${message}`);
      return ids.length > 0 ? ids.join(" ") : undefined;
    },
    labelledBy: () => (wiring().labelledBy ? `${inputId()}-label` : undefined),
  };
  return (
    <InputWrapperContext
      value={{
        ...props.carriers,
        claim: (input) => {
          if (claimed !== undefined) return null;
          claimed = input;
          return field;
        },
      }}
    >
      <InputWrapperLayout {...props} inputId={inputId} asterisk={() => wiring().asterisk} />
    </InputWrapperContext>
  );
}

type InputWrapperLayoutProps = Omit<InputWrapperContentProps, "inputId" | "carriers"> & {
  readonly inputId: () => string;
  readonly asterisk: () => boolean;
};

function InputWrapperLayout(props: InputWrapperLayoutProps): JSX.Element {
  const field = children(() => props.children);
  untrack(field);
  const order = () => props.inputWrapperOrder ?? defaultOrder;
  return (
    <>
      <For each={order()}>
        {(item) => (
          <>
            <Show when={item === "label" && rendersSomething(props.label)}>
              <InputLabel<"label" | "div">
                component={props.labelElement}
                id={`${props.inputId()}-label`}
                {...(props.labelElement === "label" ? { for: props.inputId() } : {})}
                required={props.asterisk()}
                size={props.size}
              >
                {props.label}
              </InputLabel>
            </Show>
            <Show when={item === "description" && rendersSomething(props.description)}>
              <InputDescription id={`${props.inputId()}-description`} size={props.size}>
                {props.description}
              </InputDescription>
            </Show>
            <Show when={item === "input"}>
              {props.inputContainer ? props.inputContainer(field()) : field()}
            </Show>
            <Show when={item === "error" && rendersSomething(props.error)}>
              <InputError id={`${props.inputId()}-error`} size={props.size}>
                {props.error}
              </InputError>
            </Show>
          </>
        )}
      </For>
      <Show when={rendersSomething(props.success)}>
        <InputSuccess id={`${props.inputId()}-success`} size={props.size}>
          {props.success}
        </InputSuccess>
      </Show>
    </>
  );
}
