import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { sizeMod } from "#/src/box-mod.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { SwitchGroupContext } from "#/src/switch-context.ts";
import type { SwitchSize, SwitchValue } from "#/src/switch-types.ts";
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
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(labelledFieldLook, own);

export type SwitchGroupProps<Value extends SwitchValue = SwitchValue> = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    /** The values of the switches that are on. The group shows it, and changes only when it does. Giving `undefined` again gives the group back the values it had. */
    value?: readonly Value[];
    /** The values of the switches that are on at the start when no `value` is given. A reset of the form does not bring them back. */
    defaultValue?: readonly Value[];
    /** Called with the values a press asks for: the one pressed is added at the end, or taken out. It keeps the type it was given in, and a `Switch` with none adds `"on"`. */
    onChange?: (value: Value[]) => void;
    /** The size of the label, of the messages, and of each `Switch` that has none of its own. */
    size?: SwitchSize;
    /** Disables every `Switch` of the group. A form still sends the hidden input. */
    disabled?: boolean;
    /** Keeps the values of the group as they are. Each switch still takes focus and calls its own `onChange`. */
    readOnly?: boolean;
    /** Once that many values are chosen, every other `Switch` is disabled. `0` sets no limit. */
    maxSelectedValues?: number;
    /** The name of the hidden input that a form sends the values in. */
    name?: string;
    /** Stands between the values in the hidden input. */
    hiddenInputValuesSeparator?: string;
    /** The props of the hidden input, over what the group gives it, without `prop:` keys, since one such as `prop:selectionEnd` throws on a hidden input. */
    hiddenInputProps?: HiddenInputProps;
    /** The props of the root's `<div>`, under the ones given to the group itself. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    /** Names the element with role `group` around the switches. The ids of the label and the messages follow it, and the root has none. */
    id?: string;
    children?: JSX.Element;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<SwitchGroupProps>("SwitchGroup")({
  ...groupDefaults,
  hiddenInputValuesSeparator: ",",
});

export function SwitchGroup<Value extends SwitchValue = string>(rawProps: SwitchGroupProps<Value>) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const texts = createGroupTexts(props);
  const { values, ...group } = createGroupValues(props as SwitchGroupProps);
  const { root } = createParts("SwitchGroup", styles, props, {
    keep: [...groupKeys, "hiddenInputProps", "hiddenInputValuesSeparator", "maxSelectedValues"],
    mod: () => [sizeMod(props.size), texts.marks()],
  });
  const look = joinedLook(root, () => props.wrapperProps, theme);
  return (
    <div {...props.wrapperProps} {...root} {...look}>
      <SwitchGroupContext value={{ ...group, size: () => props.size }}>
        <GroupField
          group={props}
          texts={texts}
          messages={carrierOf("SwitchGroup", props, theme, { passesUnstyled: true })}
        >
          <input
            type="hidden"
            name={props.name}
            value={values().join(props.hiddenInputValuesSeparator)}
            {...props.hiddenInputProps}
          />
        </GroupField>
      </SwitchGroupContext>
    </div>
  );
}

SwitchGroup.classes = {
  root: stableClass("SwitchGroup", "root"),
  label: stableClass("SwitchGroup", "label"),
  required: stableClass("SwitchGroup", "required"),
  description: stableClass("SwitchGroup", "description"),
  error: stableClass("SwitchGroup", "error"),
  success: stableClass("SwitchGroup", "success"),
};
SwitchGroup.extend = extend<SwitchGroupProps>;
SwitchGroup.withProps = withProps(SwitchGroup);
