import * as stylex from "@stylexjs/stylex";
import { createEffect, untrack } from "solid-js";
import { agentField } from "#/src/agent-fields.ts";
import { callHandler } from "#/src/call-handler.ts";
import { createMaskedText } from "#/src/create-masked-text.ts";
import { giveRef } from "#/src/give-ref.ts";
import { InputBase } from "#/src/InputBase.tsx";
import {
  type InputBaseOwnProps,
  type InputControlChildren,
  inputFamily,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import type { MaskInputFormat, MaskInputPattern, MaskInputTokens } from "#/src/mask-types.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type MaskInputProps = ElementProps<
  "input",
  typeof styles,
  InputBaseOwnProps &
    InputControlChildren<"input"> & {
      type?: "text" | "tel" | "password" | "search" | "url";
      /** The pattern, such as `"(999) 999-9999"`: `9` takes a digit, `a` a letter, `A` a capital, `*` a letter or a digit, `#` a digit or a sign, what follows `?` can stay empty, and `\` makes the next character a plain one. A list takes a text for plain characters and a regular expression for each slot. */
      mask: MaskInputPattern;
      /** Tokens added to the ones of `mask`, or in place of them. */
      tokens?: MaskInputTokens;
      /** Gives another mask, tokens or slot character for a raw value, such as one for each brand of card. */
      modify?: (rawValue: string) => Partial<MaskInputFormat> | undefined;
      /** What an empty slot shows. A longer text gives each place of the mask its own character, such as `"DD/MM/YYYY"`, and `null` shows nothing. `_` unless given. */
      slotChar?: string | null;
      /** Shows the empty slots without the focus too, with a value or without. */
      alwaysShowMask?: boolean;
      /** Shows the empty slots of an empty field as it takes the focus. */
      showMaskOnFocus?: boolean;
      /** Changes each character that comes in, before its slot tests it. */
      transform?: (char: string) => string;
      /** Clears a value that is not complete as the focus leaves. */
      autoClear?: boolean;
      /** The characters in the slots, without the plain ones of the mask. While it is given, the app keeps the value and `onChange` asks it for each change. */
      value?: string;
      /** The characters in the slots at the start, when no `value` is given. A reset of the form brings them back. */
      defaultValue?: string;
      /** Called with the characters in the slots each time the user, `autoClear` or the function of `resetRef` changes them, and again when the app stores the text of an `input` event as the value. */
      onChange?: (value: string) => void;
      /** Called with the characters in the slots and with the text of the field each time the user, `autoClear` or the function of `resetRef` changes the characters. */
      onChangeRaw?: (rawValue: string, maskedValue: string) => void;
      /** Called with the text that shows without the focus and the characters in the slots when an edit fills the last slot that must be filled. */
      onComplete?: (maskedValue: string, rawValue: string) => void;
      /** Receives a function that clears the field. */
      resetRef?: (reset: () => void) => void;
    },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<MaskInputProps>(
  "MaskInput",
  inputFamily,
)({ alwaysShowMask: false, autoClear: false, showMaskOnFocus: true });

export function MaskInput(rawProps: MaskInputProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("MaskInput", styles, props, {
    keep: [
      "alwaysShowMask",
      "autoClear",
      "children",
      "defaultValue",
      "mask",
      "modify",
      "onChange",
      "onChangeRaw",
      "onComplete",
      "resetRef",
      "showMaskOnFocus",
      "slotChar",
      "tokens",
      "transform",
      "value",
    ],
    own: { type: "text" },
    wraps: Object.keys(InputBase.classes),
  });
  const masked = createMaskedText(props);
  createEffect(
    () => props.resetRef,
    (resetRef) => {
      resetRef?.(masked.reset);
    },
  );
  return (
    <InputBase
      {...root}
      defaultValue={masked.textAtTheStart}
      renderRoot={(control) => agentField("input", <input {...control} />)}
      size={props.size}
      variant={props.variant}
      ref={(element: HTMLInputElement) => {
        masked.adopt(element);
        giveRef(
          untrack(() => props.ref),
          element,
        );
      }}
      onInput={(event) => {
        callHandler(props.onInput, event);
        masked.hearText();
      }}
    />
  );
}

MaskInput.classes = stableClassesLike("MaskInput", InputBase.classes);
MaskInput.extend = extend<MaskInputProps>;
MaskInput.withProps = withProps(MaskInput);
