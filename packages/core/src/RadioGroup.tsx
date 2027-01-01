import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { agentRef } from "#/src/agent-fields.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { createGroupTexts, groupDefaults, GroupField, groupKeys } from "#/src/group-field.tsx";
import { type InputDivProps, type InputWrapperOwnProps } from "#/src/input-field-props.ts";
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
import { RadioGroupContext } from "#/src/radio-context.ts";
import { createRadioGroup } from "#/src/radio-group.ts";
import type { RadioSize, RadioValue } from "#/src/radio-types.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(labelledFieldLook, own);

export type RadioGroupProps<Value extends RadioValue = RadioValue> = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    /** The value of the chosen radio, and `null` for none. The group shows it, and changes only when it does. Giving `undefined` again gives the group back the value it had. */
    value?: Value | null;
    /** The value chosen at the start when no `value` is given. A reset of the form does not bring it back. */
    defaultValue?: Value | null;
    /** Called with the value a press or an arrow key asks for. It keeps the type it was given in, and a `Radio` with none asks for `"on"`. A press on the `Radio.Card` that is chosen already calls it again. */
    onChange?: (value: Value) => void;
    /** The size of the label, of the messages, and of each `Radio` that has none of its own. */
    size?: RadioSize;
    /** Disables every `Radio` of the group, but no `Radio.Card`: disable each card itself. */
    disabled?: boolean;
    /** Keeps the value of the group as it is. Each `Radio` still takes focus and calls its own `onChange`. */
    readOnly?: boolean;
    /** The name of every radio of the group that has none of its own, which a form sends the value of the chosen `Radio` in. Made by the library unless given. */
    name?: string;
    /** The props of the root's `<div>`, under the ones given to the group itself. Its `class` joins the root's, and its `style` sits over `style`. */
    wrapperProps?: InputDivProps;
    /** Names the element with role `radiogroup` around the radios. The ids of the label and the messages follow it, and the root has none. */
    id?: string;
    children?: JSX.Element;
  },
  InputWrapperPart
>;

const defaults = defaultsOf<RadioGroupProps>("RadioGroup")({
  ...groupDefaults,
});

export function RadioGroup<Value extends RadioValue = string>(rawProps: RadioGroupProps<Value>) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const texts = createGroupTexts(props);
  const group = createRadioGroup(props as RadioGroupProps);
  const tellAgent = agentRef("radios", { chosen: group.value, valueOfCard: group.valueOfCard });
  const { root } = createParts("RadioGroup", styles, props, {
    keep: groupKeys,
    mod: () => [sizeMod(props.size), texts.marks()],
  });
  const look = joinedLook(root, () => props.wrapperProps, theme);
  return (
    <div {...props.wrapperProps} {...root} {...look}>
      <RadioGroupContext value={group}>
        <GroupField
          group={props}
          texts={texts}
          messages={carrierOf("RadioGroup", props, theme, { passesUnstyled: true })}
          role="radiogroup"
          invalid={texts.marks().error}
          required={props.required}
          readOnly={props.readOnly}
          itemsRef={(element) => {
            group.itemsRef(element);
            tellAgent?.(element);
          }}
        />
      </RadioGroupContext>
    </div>
  );
}

RadioGroup.classes = {
  root: stableClass("RadioGroup", "root"),
  label: stableClass("RadioGroup", "label"),
  required: stableClass("RadioGroup", "required"),
  description: stableClass("RadioGroup", "description"),
  error: stableClass("RadioGroup", "error"),
  success: stableClass("RadioGroup", "success"),
};
RadioGroup.extend = extend<RadioGroupProps>;
RadioGroup.withProps = withProps(RadioGroup);
