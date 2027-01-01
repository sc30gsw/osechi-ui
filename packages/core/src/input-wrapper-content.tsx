import type { JSX, ValidComponent } from "@solidjs/web";
import { children, For, Show, untrack } from "solid-js";
import type { Ticket } from "#/src/field-box.ts";
import { createFieldClaims } from "#/src/field-claims.ts";
import { inputOffsets } from "#/src/input-offsets.ts";
import { inputWiring, wrapperMessage } from "#/src/input-states.ts";
import {
  type ClaimingInput,
  type InputCarriers,
  InputMessagesContext,
  InputOffsetsContext,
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
  readonly box?: Ticket;
  readonly inOneBlock?: (content: () => JSX.Element) => JSX.Element;
  readonly children: JSX.Element;
};

export function InputWrapperContent(props: InputWrapperContentProps): JSX.Element {
  const claims = createFieldClaims<ClaimingInput>();
  const claimant = claims.holder;
  const inputId = (nextInputId = props.generatedId) =>
    claimant()?.idFromItsTarget?.() ?? props.id ?? claimant()?.id() ?? nextInputId;
  const labelId = (nextInputId?: string) =>
    textId(props.wrapper.labelProps?.id) ?? `${inputId(nextInputId)}-label`;
  const ids: PartIds = {
    label: () => labelId(),
    description: () => textId(props.wrapper.descriptionProps?.id) ?? `${inputId()}-description`,
    error: () => textId(props.wrapper.errorProps?.id) ?? `${inputId()}-error`,
    success: () => textId(props.wrapper.successProps?.id) ?? `${inputId()}-success`,
  };
  const labelElement = () => props.wrapper.labelProps?.labelElement ?? props.wrapper.labelElement;
  const labelIsDiv = () =>
    isGiven(props.wrapper.labelProps?.renderRoot) ||
    (props.wrapper.labelProps?.component ?? labelElement()) !== "label";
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
  const offsets = () =>
    inputOffsets(order(), {
      description: rendersSomething(props.description),
      error: wrapperMessage(props) !== undefined,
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
    const holdsAField = props.box?.take() ?? false;
    return { ...field, holdsAField, held: holdsAField ? () => false : claims.claim(input) };
  };
  return (
    <InputWrapperContext
      value={{
        field: props.carriers.field,
        claim,
        labelIdOf: (nextInputId) => (labelShown() ? labelId(nextInputId) : undefined),
      }}
    >
      <InputMessagesContext
        value={{
          carry: props.carriers.messages,
          size: () => props.size,
          field: {
            controlId: () => inputId(),
            labelId: () => (labelShown() ? ids.label() : undefined),
          },
        }}
      >
        <InputOffsetsContext value={offsets}>
          <InputWrapperLayout
            content={props}
            inputId={inputId}
            ids={ids}
            asterisk={() => wiring().asterisk}
            labelElement={labelElement}
            message={message}
          />
        </InputOffsetsContext>
      </InputMessagesContext>
    </InputWrapperContext>
  );
}

type InputWrapperLayoutProps = {
  readonly ids: PartIds;
  readonly content: InputWrapperContentProps;
  readonly inputId: () => string;
  readonly asterisk: () => boolean;
  readonly labelElement: () => "label" | "div";
  readonly message: () => ReturnType<typeof wrapperMessage>;
};

function InputWrapperLayout(props: InputWrapperLayoutProps): JSX.Element {
  const field = children(() => props.content.children);
  const contained = () =>
    props.content.wrapper.inputContainer ? props.content.wrapper.inputContainer(field()) : field();
  const order = () => props.content.wrapper.inputWrapperOrder ?? defaultOrder;
  const messageProps = (message: "description" | "error" | "success") => {
    const given = () => props.content.wrapper[`${message}Props`];
    return {
      get id() {
        return props.ids[message]();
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
                labelElement={props.labelElement()}
                id={props.ids.label()}
                for={props.content.wrapper.labelProps?.for || props.inputId()}
                required={props.content.wrapper.labelProps?.required ?? props.asterisk()}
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
              {props.content.inOneBlock ? props.content.inOneBlock(contained) : contained()}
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
