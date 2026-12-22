import { isServer, type JSX } from "@solidjs/web";
import { children, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import {
  type ClaimChange,
  claimStep,
  fieldHolderOf,
  holdsTheField,
  inputWiring,
} from "#/src/input-states.ts";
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
  readonly wrapper: {
    readonly required: boolean;
    readonly withAsterisk?: boolean | undefined;
    readonly labelElement: "label" | "div";
    readonly inputWrapperOrder?: readonly InputWrapperOrderItem[] | undefined;
    readonly inputContainer?: ((children: JSX.Element) => JSX.Element) | undefined;
  };
  readonly withAria: boolean;
  readonly size: ScaleValue<"font-size"> | null | undefined;
  readonly children: JSX.Element;
};

export function InputWrapperContent(props: InputWrapperContentProps): JSX.Element {
  let alive: readonly ClaimingInput[] = [];
  const [claims, setClaims] = createSignal(0, { ownedWrite: true });
  const claimant = (): ClaimingInput | undefined => {
    claims();
    return fieldHolderOf(alive);
  };
  const move = (change: ClaimChange<ClaimingInput>) => {
    const step = claimStep(alive, change);
    alive = step.alive;
    if (!isServer && step.holderChanged) setClaims((count) => count + 1);
  };
  const inputId = () => claimant()?.id() ?? props.inputId;
  const order = () => props.wrapper.inputWrapperOrder ?? defaultOrder;
  const placed = (item: InputWrapperOrderItem) => order().includes(item);
  const wiring = () =>
    inputWiring({
      required: claimant()?.required() ?? false,
      marked: props.wrapper.required,
      withAsterisk: props.wrapper.withAsterisk,
      withAria: props.withAria && (claimant()?.withAria() ?? true),
      labelIsDiv: props.wrapper.labelElement === "div" || claimant()?.labelable() === false,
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
  const claim = (input: ClaimingInput) => {
    move({ joins: input });
    if (!isServer) onCleanup(() => move({ leaves: input }));
    return {
      ...field,
      held: () => {
        claims();
        return holdsTheField(alive, input);
      },
    };
  };
  return (
    <InputWrapperContext value={{ ...props.carriers, claim }}>
      <InputWrapperLayout content={props} inputId={inputId} asterisk={() => wiring().asterisk} />
    </InputWrapperContext>
  );
}

type InputWrapperLayoutProps = {
  readonly content: InputWrapperContentProps;
  readonly inputId: () => string;
  readonly asterisk: () => boolean;
};

function InputWrapperLayout(props: InputWrapperLayoutProps): JSX.Element {
  const field = children(() => props.content.children);
  const order = () => props.content.wrapper.inputWrapperOrder ?? defaultOrder;
  untrack(() => order().includes("input") && field());
  return (
    <>
      <For each={order()}>
        {(item) => (
          <>
            <Show when={item === "label" && rendersSomething(props.content.label)}>
              <InputLabel<"label" | "div">
                component={props.content.wrapper.labelElement}
                id={`${props.inputId()}-label`}
                {...(props.content.wrapper.labelElement === "label"
                  ? { for: props.inputId() }
                  : {})}
                required={props.asterisk()}
                size={props.content.size}
              >
                {props.content.label}
              </InputLabel>
            </Show>
            <Show when={item === "description" && rendersSomething(props.content.description)}>
              <InputDescription id={`${props.inputId()}-description`} size={props.content.size}>
                {props.content.description}
              </InputDescription>
            </Show>
            <Show when={item === "input"}>
              {props.content.wrapper.inputContainer
                ? props.content.wrapper.inputContainer(field())
                : field()}
            </Show>
            <Show when={item === "error" && rendersSomething(props.content.error)}>
              <InputError id={`${props.inputId()}-error`} size={props.content.size}>
                {props.content.error}
              </InputError>
            </Show>
          </>
        )}
      </For>
      <Show when={rendersSomething(props.content.success)}>
        <InputSuccess id={`${props.inputId()}-success`} size={props.content.size}>
          {props.content.success}
        </InputSuccess>
      </Show>
    </>
  );
}
