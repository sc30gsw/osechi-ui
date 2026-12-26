import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, createUniqueId } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { GroupItems } from "#/src/group-items.tsx";
import {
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
import { RadioGroupContext } from "#/src/radio-context.ts";
import { createRadioGroup } from "#/src/radio-group.ts";
import type { RadioSize, RadioValue } from "#/src/radio-types.ts";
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

export type RadioGroupProps<Value extends RadioValue = RadioValue> = ElementProps<
  "div",
  typeof styles,
  InputWrapperOwnProps & {
    /** The value of the chosen radio, and `null` for none. The group shows it, and changes only when it does. Giving `undefined` again gives the group back the value it had. */
    value?: Value | null;
    /** The value chosen at the start when no `value` is given. A reset of the form does not bring it back. */
    defaultValue?: Value | null;
    /** Called with the value a press or an arrow key asks for. The value comes as the `Radio` or the `Radio.Card` was given it, a number or a boolean included, and a `Radio` with none asks for `"on"`. A press on the `Radio.Card` that is chosen already calls it again. */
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
  ...inputWrapperDefaults,
  labelElement: "div",
});

export function RadioGroup<Value extends RadioValue = string>(rawProps: RadioGroupProps<Value>) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const group = createRadioGroup(props as RadioGroupProps);
  const { root } = createParts("RadioGroup", styles, props, {
    keep: [
      ...inputWrapperKeys,
      "children",
      "defaultValue",
      "disabled",
      "id",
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
      <RadioGroupContext value={group}>
        <InputWrapperContent
          carriers={{
            messages: carrierOf("RadioGroup", props, theme, { passesUnstyled: true }),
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
          <GroupItems
            id={textId(props.id)}
            role="radiogroup"
            invalid={given(error())}
            required={props.required}
            readOnly={props.readOnly}
            ref={group.itemsRef}
          >
            {props.children}
          </GroupItems>
        </InputWrapperContent>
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
