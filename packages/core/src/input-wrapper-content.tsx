import { isServer, type JSX, type ValidComponent } from "@solidjs/web";
import { children, createSignal, For, onCleanup, Show, untrack } from "solid-js";
import {
  type ClaimChange,
  claimStep,
  fieldHolderOf,
  holdsTheField,
  inputWiring,
  wrapperMessage,
} from "#/src/input-states.ts";
import {
  type ClaimingInput,
  type InputCarriers,
  InputMessagesContext,
  InputWrapperContext,
} from "#/src/input-wrapper-context.ts";
import type { InputWrapperOwnProps } from "#/src/input-field-props.ts";
import { InputDescription } from "#/src/InputDescription.tsx";
import { InputError } from "#/src/InputError.tsx";
import { InputLabel } from "#/src/InputLabel.tsx";
import { InputSuccess } from "#/src/InputSuccess.tsx";
import { isGiven } from "#/src/is-given.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import type { ScaleValue } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";

export type InputWrapperOrderItem = "label" | "input" | "description" | "error";

const defaultOrder: readonly InputWrapperOrderItem[] = ["label", "description", "input", "error"];

type PartIds = {
  readonly [Part in "label" | "description" | "error" | "success"]: () => string;
};

type InputWrapperContentProps = {
  readonly carriers: InputCarriers;
  readonly id: string | undefined;
  readonly generatedId: string;
  readonly label: JSX.Element;
  readonly description: JSX.Element;
  readonly error: JSX.Element;
  readonly success: JSX.Element;
  readonly wrapper: Omit<
    InputWrapperOwnProps,
    "label" | "description" | "error" | "success" | "required" | "labelElement"
  > & {
    readonly required: boolean;
    readonly labelElement: "label" | "div";
  };
  readonly withAria: boolean;
  readonly size: ScaleValue<"font-size"> | null | undefined;
  readonly variant: string | undefined;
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
  const inputId = (nextInputId = props.generatedId) => props.id ?? claimant()?.id() ?? nextInputId;
  const labelId = (nextInputId?: string) =>
    textId(props.wrapper.labelProps?.id) ?? `${inputId(nextInputId)}-label`;
  const ids: PartIds = {
    label: () => labelId(),
    description: () => textId(props.wrapper.descriptionProps?.id) ?? `${inputId()}-description`,
    error: () => textId(props.wrapper.errorProps?.id) ?? `${inputId()}-error`,
    success: () => textId(props.wrapper.successProps?.id) ?? `${inputId()}-success`,
  };
  const labelIsDiv = () =>
    isGiven(props.wrapper.labelProps?.renderRoot) ||
    (props.wrapper.labelProps?.component ?? props.wrapper.labelElement) !== "label";
  const order = () => props.wrapper.inputWrapperOrder ?? defaultOrder;
  const placed = (item: InputWrapperOrderItem) => order().includes(item);
  const message = () => wrapperMessage({ error: props.error, success: props.success });
  const labelShown = () => rendersSomething(props.label) && placed("label");
  const wiring = () =>
    inputWiring({
      required: claimant()?.required() ?? false,
      marked: props.wrapper.required,
      withAsterisk: props.wrapper.withAsterisk,
      withAria: props.withAria && (claimant()?.withAria() ?? true),
      labelIsDiv: labelIsDiv() || claimant()?.labelable() === false,
      message: placed("error") ? message() : undefined,
      shown: {
        label: labelShown(),
        description: rendersSomething(props.description) && placed("description"),
      },
    });
  const field = {
    id: inputId,
    wiring,
    describedBy: () => {
      const described = wiring().describedBy.map((part) => ids[part]());
      return described.length > 0 ? described.join(" ") : undefined;
    },
    labelledBy: () => (wiring().labelledBy ? ids.label() : undefined),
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
    <InputWrapperContext
      value={{
        field: props.carriers.field,
        claim,
        labelIdOf: (nextInputId) => (labelShown() ? labelId(nextInputId) : undefined),
      }}
    >
      <InputMessagesContext value={props.carriers.messages}>
        <InputWrapperLayout
          content={props}
          inputId={inputId}
          ids={ids}
          asterisk={() => wiring().asterisk}
          message={message}
        />
      </InputMessagesContext>
    </InputWrapperContext>
  );
}

type InputWrapperLayoutProps = {
  readonly ids: PartIds;
  readonly content: InputWrapperContentProps;
  readonly inputId: () => string;
  readonly asterisk: () => boolean;
  readonly message: () => ReturnType<typeof wrapperMessage>;
};

function InputWrapperLayout(props: InputWrapperLayoutProps): JSX.Element {
  const field = children(() => props.content.children);
  const order = () => props.content.wrapper.inputWrapperOrder ?? defaultOrder;
  const messageProps = (message: "description" | "error" | "success") => {
    const given = () => props.content.wrapper[`${message}Props`];
    return {
      get id() {
        return props.ids[message]();
      },
      get size() {
        return given()?.size ?? props.content.size;
      },
      get variant() {
        return props.content.variant ?? given()?.variant;
      },
    };
  };
  untrack(() => order().includes("input") && field());
  return (
    <>
      <For each={order()}>
        {(item) => (
          <>
            <Show when={item === "label" && rendersSomething(props.content.label)}>
              <InputLabel<ValidComponent>
                {...props.content.wrapper.labelProps}
                component={
                  props.content.wrapper.labelProps?.component ?? props.content.wrapper.labelElement
                }
                id={props.ids.label()}
                for={props.content.wrapper.labelProps?.for || props.inputId()}
                required={props.content.wrapper.labelProps?.required ?? props.asterisk()}
                size={props.content.wrapper.labelProps?.size ?? props.content.size}
                variant={props.content.wrapper.labelProps?.variant ?? props.content.variant}
              >
                {props.content.label}
              </InputLabel>
            </Show>
            <Show when={item === "description" && rendersSomething(props.content.description)}>
              <InputDescription<ValidComponent>
                {...props.content.wrapper.descriptionProps}
                {...messageProps("description")}
              >
                {props.content.description}
              </InputDescription>
            </Show>
            <Show when={item === "input"}>
              {props.content.wrapper.inputContainer
                ? props.content.wrapper.inputContainer(field())
                : field()}
            </Show>
            <Show when={item === "error" && props.message() === "error"}>
              <InputError<ValidComponent>
                {...props.content.wrapper.errorProps}
                {...messageProps("error")}
              >
                {props.content.error}
              </InputError>
            </Show>
            <Show when={item === "error" && props.message() === "success"}>
              <InputSuccess<ValidComponent>
                {...props.content.wrapper.successProps}
                {...messageProps("success")}
              >
                {props.content.success}
              </InputSuccess>
            </Show>
          </>
        )}
      </For>
    </>
  );
}
