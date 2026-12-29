import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { CheckboxGroupContext } from "#/src/checkbox-context.ts";
import type { CheckboxSize, CheckboxValue } from "#/src/checkbox-types.ts";
import { createGroupTexts, groupDefaults, GroupField, groupKeys } from "#/src/group-field.tsx";
import { createGroupValues } from "#/src/group-values.ts";
import {
  type HiddenInputProps,
  type InputDivProps,
  type InputWrapperOwnProps,
} from "#/src/input-field-props.ts";
import type { InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { joinedLook } from "#/src/joined-look.ts";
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
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(labelledFieldLook, own);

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
  ...groupDefaults,
  hiddenInputValuesSeparator: ",",
});

export function CheckboxGroup<Value extends CheckboxValue = string>(
  rawProps: CheckboxGroupProps<Value>,
) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const texts = createGroupTexts(props);
  const { values, ...group } = createGroupValues(props as CheckboxGroupProps);
  const { root } = createParts("CheckboxGroup", styles, props, {
    keep: [...groupKeys, "hiddenInputProps", "hiddenInputValuesSeparator", "maxSelectedValues"],
    mod: () => [sizeMod(props.size), texts.marks()],
  });
  const look = joinedLook(root, () => props.wrapperProps, theme);
  return (
    <div {...props.wrapperProps} {...root} {...look}>
      <CheckboxGroupContext value={{ ...group, size: () => props.size }}>
        <GroupField
          group={props}
          texts={texts}
          messages={carrierOf("CheckboxGroup", props, theme, { passesUnstyled: true })}
        >
          <input
            type="hidden"
            name={props.name}
            value={values().join(props.hiddenInputValuesSeparator)}
            {...props.hiddenInputProps}
          />
        </GroupField>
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
