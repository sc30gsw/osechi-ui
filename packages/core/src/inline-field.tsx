import type { JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { InputDescription } from "#/src/InputDescription.tsx";
import { InputError } from "#/src/InputError.tsx";
import {
  type InputCarriers,
  InputMessagesContext,
  type InputWrapperPart,
} from "#/src/input-wrapper-context.ts";
import { given, rendersSomething } from "#/src/renders-something.ts";
import type { ScaleValue } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";

export type InlineMessagePart = Extract<InputWrapperPart, "description" | "error">;

type InlineFieldProps = {
  readonly id?: unknown;
  readonly label?: JSX.Element;
  readonly description?: JSX.Element;
  readonly error?: JSX.Element;
  readonly "aria-describedby"?: unknown;
};

type InlineField = {
  readonly [Shown in "label" | InlineMessagePart]: () => JSX.Element;
} & {
  readonly id: () => string;
  readonly describedBy: () => string | undefined;
  readonly isInvalid: () => boolean;
};

const inlineMessageId = (id: string, part: InlineMessagePart) => `${id}-${part}`;

export function createInlineField(props: InlineFieldProps): InlineField {
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const id = () => textId(props.id) ?? generatedId;
  const messages = { description, error };
  return {
    id,
    label,
    ...messages,
    describedBy: () => {
      const own = (["description", "error"] as const)
        .filter((part) => rendersSomething(messages[part]()))
        .map((part) => inlineMessageId(id(), part));
      return [...own, textId(props["aria-describedby"])].filter(Boolean).join(" ") || undefined;
    },
    isInvalid: () => given(error()),
  };
}

export const inlineFieldKeys = [
  "checked",
  "children",
  "defaultChecked",
  "description",
  "disabled",
  "error",
  "label",
  "labelPosition",
  "readOnly",
  "readonly",
  "rootRef",
  "size",
  "type",
  "wrapperProps",
] as const;

export const valueInAForm = <Value,>(value: Value) => value ?? "on";

type PressedProps = {
  readonly readOnly?: boolean;
  readonly onClick?: unknown;
};

export function clickUnlessReadOnly(props: PressedProps) {
  return (event: MouseEvent) => {
    if (props.readOnly) event.preventDefault();
    callHandler(props.onClick, event);
  };
}

type InlineFieldMessagesProps = {
  readonly field: InlineField;
  readonly size: ScaleValue<"font-size"> | undefined;
  readonly carrier: InputCarriers["messages"];
};

export function InlineFieldMessages(props: InlineFieldMessagesProps): JSX.Element {
  return (
    <InputMessagesContext
      value={{
        carry: props.carrier,
        size: () => props.size,
        field: { controlId: () => props.field.id() },
      }}
    >
      <Show when={rendersSomething(props.field.description())}>
        <InputDescription id={inlineMessageId(props.field.id(), "description")}>
          {props.field.description()}
        </InputDescription>
      </Show>
      <Show when={rendersSomething(props.field.error())}>
        <InputError id={inlineMessageId(props.field.id(), "error")}>
          {props.field.error()}
        </InputError>
      </Show>
    </InputMessagesContext>
  );
}
