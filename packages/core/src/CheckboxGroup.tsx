import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createUncontrolled } from "@osechi/primitives";
import { children, createUniqueId, untrack } from "solid-js";
import { createAskedValue } from "#/src/asked-value.ts";
import { sizeMod } from "#/src/box-mod.ts";
import { CheckboxGroupContext } from "#/src/checkbox-context.ts";
import { CheckboxGroupItems } from "#/src/checkbox-group-items.tsx";
import type { CheckboxSize, CheckboxValue } from "#/src/checkbox-types.ts";
import { type GroupRules, isLocked, valuesAfter } from "#/src/group-values-states.ts";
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
    /** The values of the boxes ticked at the start when no `value` is given. */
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
    /** The props of the hidden input, over what the group gives it. */
    hiddenInputProps?: ComponentProps<"input">;
    /** The props of the root's `<div>`, under the ones given to the group itself. Its `class` joins the root's. */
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
  const [values, setValues] = createUncontrolled<readonly CheckboxValue[]>({
    value: () => props.value ?? undefined,
    defaultValue: () => props.defaultValue ?? undefined,
    finalValue: [],
    onChange: (next) => props.onChange?.([...next] as Value[]),
  });
  const asked = createAskedValue(values);
  const rules = (): GroupRules => ({
    disabled: props.disabled === true,
    readOnly: props.readOnly === true,
    maxSelectedValues: props.maxSelectedValues,
  });
  const group = {
    has: (value: unknown) => values().some((each) => each === value),
    locks: (value: unknown) => isLocked<unknown>(values(), value, rules()),
    press: (value: CheckboxValue) =>
      untrack(() => {
        const now = asked.now();
        const next = valuesAfter(now, value, rules());
        if (next === now) return;
        asked.ask(next);
        setValues(next);
      }),
    size: () => props.size,
  };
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
      <CheckboxGroupContext value={group}>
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
          <CheckboxGroupItems
            id={textId(props.id)}
            name={props.name}
            value={values().join(props.hiddenInputValuesSeparator)}
            inputProps={props.hiddenInputProps}
          >
            {props.children}
          </CheckboxGroupItems>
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
