import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId, merge } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import {
  inputWrapperDefaults,
  inputWrapperKeys,
  type InputWrapperOwnProps,
  ownWrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputWrapperPart } from "#/src/input-wrapper-context.ts";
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
import { stableClass } from "#/src/stable-class.ts";
import type { ScaleValue } from "#/src/style-props.ts";
import { textId } from "#/src/text-id.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    display: "grid",
    lineHeight: 1.55,
    rowGap: "0.25rem",
  },
  childrenWrapper: {},
});

export type InputWrapperProps = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    /** Names the input, over the `id` of the `Input` inside. The label's `for` and the ids of the label and the messages follow it, and the root has none. */
    id?: string;
    /** The size of the label and the messages, those written inside as `Input.Label`, `Input.Description`, `Input.Error` and `Input.Success` among them. A `size` on one of those wins. */
    size?: ScaleValue<"font-size">;
    /** Puts the content in one `<div>`, the part `childrenWrapper`, as far from the messages as an `Input` is. For content that is no `Input`, such as a group of buttons, whose elements the wrapper would lay out one below the other. */
    withBlockChildren?: boolean;
    children?: JSX.Element;
  },
  InputWrapperPart | "childrenWrapper"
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
  const { root, part } = createParts("InputWrapper", styles, props, {
    keep: [...inputWrapperKeys, "children", "id", "size", "withBlockChildren"],
    mod: () => [
      sizeMod(props.size),
      { success: given(success()) && !given(error()), error: given(error()) },
    ],
  });
  const inOneBlock = (field: JSX.Element) => (
    <div {...part("childrenWrapper")}>
      {props.inputContainer ? props.inputContainer(field) : field}
    </div>
  );
  const wrapper = merge(ownWrapperProps(props), {
    get inputContainer() {
      return props.withBlockChildren ? inOneBlock : props.inputContainer;
    },
  });
  return (
    <div {...root}>
      <InputWrapperContent
        carriers={{
          messages: carrierOf("InputWrapper", props, theme, { passesUnstyled: true }),
          field: () => undefined,
        }}
        wrapper={wrapper}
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
  childrenWrapper: stableClass("InputWrapper", "childrenWrapper"),
  label: stableClass("InputWrapper", "label"),
  required: stableClass("InputWrapper", "required"),
  description: stableClass("InputWrapper", "description"),
  error: stableClass("InputWrapper", "error"),
  success: stableClass("InputWrapper", "success"),
};
InputWrapper.extend = extend<InputWrapperProps>;
InputWrapper.withProps = withProps(InputWrapper);
