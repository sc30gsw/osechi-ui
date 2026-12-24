import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { CheckboxGroupContext } from "#/src/checkbox-context.ts";
import type { CheckboxSize, CheckboxValue } from "#/src/checkbox-types.ts";
import { GroupItems } from "#/src/group-items.tsx";
import { createGroupValues } from "#/src/group-values.ts";
import {
  type HiddenInputProps,
  type InputDivProps,
  inputWrapperDefaults,
  inputWrapperKeys,
  type InputWrapperOwnProps,
  ownWrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { joinedLook } from "#/src/joined-look.ts";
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
import { textId } from "#/src/text-id.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    display: "grid",
    lineHeight: 1.55,
    rowGap: "0.25rem",
  },
});

export type CheckboxGroupProps<Value extends CheckboxValue = CheckboxValue> = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    /** The values of the ticked boxes. The group shows it, and changes only when it does. Giving `undefined` again gives the group back the values it had. */
    value?: readonly Value[];
    /** The values of the boxes ticked at the start when no `value` is given. A reset of the form does not bring them back. */
    defaultValue?: readonly Value[];
    /** Called with the values a press asks for: the one pressed is added at the end, or taken out. A `Checkbox` given a number as `value` adds that number, and any other adds its text. */
    onChange?: (value: Value[]) => void;
    /** The size of the label, of the messages, and of each `Checkbox` that has none of its own. */
    size?: CheckboxSize;
    /** Disables every `Checkbox` of the group, but no `Checkbox.Card`: disable each card itself. A form still sends the hidden input. */
    disabled?: boolean;
    /** Keeps the values of the group as they are. Each box still takes focus and calls its own `onChange`. */
    readOnly?: boolean;
    /** Once that many values are chosen, every other `Checkbox` is disabled and a press on another `Checkbox.Card` adds nothing. `0` sets no limit. */
    maxSelectedValues?: number;
    /** The name of the hidden input that a form sends the values in. */
    name?: string;
    /** Stands between the values in the hidden input. */
    hiddenInputValuesSeparator?: string;
    /** The props of the hidden input, over what the group gives it, without `prop:` keys, since one such as `prop:selectionEnd` throws on a hidden input. */
    hiddenInputProps?: HiddenInputProps;
    /** The props of the root's `<div>`, under the ones given to the group itself. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    /** Names the element with role `group` around the boxes. The ids of the label and the messages follow it, and the root has none. */
    id?: string;
    children?: JSX.Element;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<CheckboxGroupProps>("CheckboxGroup")({
  ...inputWrapperDefaults,
  hiddenInputValuesSeparator: ",",
  labelElement: "div",
});

export function CheckboxGroup<Value extends CheckboxValue = string>(
  rawProps: CheckboxGroupProps<Value>,
) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const { values, ...group } = createGroupValues(props as CheckboxGroupProps);
  const { root } = createParts("CheckboxGroup", styles, props, {
    keep: [
      ...inputWrapperKeys,
      "children",
      "defaultValue",
      "disabled",
      "hiddenInputProps",
      "hiddenInputValuesSeparator",
      "id",
      "maxSelectedValues",
      "name",
      "onChange",
      "readOnly",
      "size",
      "value",
      "wrapperProps",
    ],
    mod: () => [
      sizeMod(props.size),
      { success: given(success()) && !given(error()), error: given(error()) },
    ],
  });
  const look = joinedLook(root, () => props.wrapperProps, theme);
  return (
    <div {...props.wrapperProps} {...root} {...look}>
      <CheckboxGroupContext value={{ ...group, size: () => props.size }}>
        <InputWrapperContent
          carriers={{
            messages: carrierOf("CheckboxGroup", props, theme, { passesUnstyled: true }),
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
          <GroupItems id={textId(props.id)}>{props.children}</GroupItems>
          <input
            type="hidden"
            name={props.name}
            value={values().join(props.hiddenInputValuesSeparator)}
            {...props.hiddenInputProps}
          />
        </InputWrapperContent>
      </CheckboxGroupContext>
    </div>
  );
}

CheckboxGroup.classes = {
  root: stableClass("CheckboxGroup", "root"),
  label: stableClass("CheckboxGroup", "label"),
  required: stableClass("CheckboxGroup", "required"),
  description: stableClass("CheckboxGroup", "description"),
  error: stableClass("CheckboxGroup", "error"),
  success: stableClass("CheckboxGroup", "success"),
};
CheckboxGroup.extend = extend<CheckboxGroupProps>;
CheckboxGroup.withProps = withProps(CheckboxGroup);
