import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import {
  inputWrapperDefaults,
  inputWrapperKeys,
  type InputWrapperOwnProps,
  ownWrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { labelledFieldLook } from "#/src/labelled-field-look.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { given } from "#/src/renders-something.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleValue } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { useTheme } from "#/src/theme-context.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(labelledFieldLook, own);

export type InputWrapperProps = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    /** Names the input, over the `id` of the `Input` inside. The label's `for` and the ids of the label and the messages follow it, and the root has none. */
    id?: string;
    /** The size of the label and the messages, those written inside as `Input.Label`, `Input.Description`, `Input.Error` and `Input.Success` among them. A `size` on one of those wins. */
    size?: ScaleValue<"font-size">;
    children?: JSX.Element;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<InputWrapperProps>("InputWrapper")(inputWrapperDefaults);

export function InputWrapper(rawProps: InputWrapperProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const { root } = createParts("InputWrapper", styles, props, {
    keep: [...inputWrapperKeys, "children", "id", "size"],
    mod: () => [
      sizeMod(props.size),
      { success: given(success()) && !given(error()), error: given(error()) },
    ],
  });
  return (
    <div {...root}>
      <InputWrapperContent
        carriers={{
          messages: carrierOf("InputWrapper", props, theme, { passesUnstyled: true }),
          field: () => undefined,
        }}
        wrapper={ownWrapperProps(props)}
        id={textId(props.id)}
        generatedId={generatedId}
        label={label()}
        description={description()}
        error={error()}
        success={success()}
        withAria
        size={props.size}
        variant={props.variant}
      >
        {props.children}
      </InputWrapperContent>
    </div>
  );
}

InputWrapper.classes = {
  root: stableClass("InputWrapper", "root"),
  label: stableClass("InputWrapper", "label"),
  required: stableClass("InputWrapper", "required"),
  description: stableClass("InputWrapper", "description"),
  error: stableClass("InputWrapper", "error"),
  success: stableClass("InputWrapper", "success"),
};
InputWrapper.extend = extend<InputWrapperProps>;
InputWrapper.withProps = withProps(InputWrapper);
