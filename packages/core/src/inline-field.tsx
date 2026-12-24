import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { InputDescription } from "#/src/InputDescription.tsx";
import { InputError } from "#/src/InputError.tsx";
import {
  type InputCarriers,
  InputWrapperContext,
  type InputWrapperPart,
} from "#/src/input-wrapper-context.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import type { ScaleValue } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";

export type InlineMessagePart = Extract<InputWrapperPart, "description" | "error">;

type InlineMessages = Readonly<Record<InlineMessagePart, JSX.Element>>;

export const inlineMessageId = (id: string, part: InlineMessagePart) => `${id}-${part}`;

export function inlineDescribedBy(
  id: string,
  messages: InlineMessages,
  given: unknown,
): string | undefined {
  const own = (["description", "error"] as const)
    .filter((part) => rendersSomething(messages[part]))
    .map((part) => inlineMessageId(id, part));
  return [...own, textId(given)].filter(Boolean).join(" ") || undefined;
}

type InlineFieldMessagesProps = InlineMessages & {
  readonly id: string;
  readonly size: ScaleValue<"font-size"> | undefined;
  readonly carrier: InputCarriers["messages"];
};

export function InlineFieldMessages(props: InlineFieldMessagesProps): JSX.Element {
  return (
    <InputWrapperContext value={{ messages: props.carrier, field: () => undefined }}>
      <Show when={rendersSomething(props.description)}>
        <InputDescription id={inlineMessageId(props.id, "description")} size={props.size}>
          {props.description}
        </InputDescription>
      </Show>
      <Show when={rendersSomething(props.error)}>
        <InputError id={inlineMessageId(props.id, "error")} size={props.size}>
          {props.error}
        </InputError>
      </Show>
    </InputWrapperContext>
  );
}
