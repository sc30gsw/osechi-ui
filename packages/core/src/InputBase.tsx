import * as stylex from "@stylexjs/stylex";
import type { JSX, ValidComponent } from "@solidjs/web";
import { children, createUniqueId, omit } from "solid-js";
import { sizeMod } from "#/src/box-mod.ts";
import { Input } from "#/src/Input.tsx";
import {
  forwardedFieldProps,
  inputFieldDefaults,
  inputFamily,
  inputFieldKeys,
  type InputBaseOwnProps,
  type InputControlProps,
  inputWrapperDefaults,
  inputWrapperKeys,
  ownWrapperProps,
} from "#/src/input-field-props.ts";
import { InputWrapperContent } from "#/src/input-wrapper-content.tsx";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { labelledFieldLook } from "#/src/labelled-field-look.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { createTicket, takesTheFieldBox } from "#/src/field-box.ts";
import { given } from "#/src/renders-something.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";
import { useTheme } from "#/src/theme-context.ts";
import { wrappedRoot } from "#/src/wrapped-root.ts";

const own = stylex.create({ root: {} });

const styles = withSharedLook(labelledFieldLook, own);

export type InputBaseProps<T extends ValidComponent = "input"> = PolymorphicProps<
  T,
  typeof styles,
  InputBaseOwnProps & InputControlProps<T>,
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<InputBaseProps>(
  "InputBase",
  inputFamily,
)({
  ...inputFieldDefaults,
  ...inputWrapperDefaults,
  component: "input",
});

export function InputBase<T extends ValidComponent = "input">(
  props: InputBaseProps<T>,
): JSX.Element;
export function InputBase(props: InputBaseProps): JSX.Element;
export function InputBase(rawProps: InputBaseProps) {
  const props = withDefaults(defaults, rawProps);
  const box = takesTheFieldBox() ? createTicket() : undefined;
  const theme = useTheme();
  const generatedId = createUniqueId();
  const label = children(() => props.label);
  const description = children(() => props.description);
  const error = children(() => props.error);
  const success = children(() => props.success);
  const { root, part } = createParts("InputBase", styles, props, {
    forwards: "input",
    keep: [...inputFieldKeys, ...inputWrapperKeys, "children", "defaultValue"],
    mod: () => [
      sizeMod(props.size),
      {
        variant: props.variant,
        error: given(error()),
        success: given(success()) && !given(error()),
      },
    ],
  });
  const wrapped = wrappedRoot(root, props, () => omit(props.wrapperProps ?? {}, "id"));
  const carried = carrierOf("InputBase", props, theme, { passesUnstyled: true });
  return (
    <div {...root} {...wrapped}>
      <InputWrapperContent
        carriers={{ messages: carried, field: carried }}
        wrapper={ownWrapperProps(props)}
        id={textId(props.wrapperProps?.id) ?? textId(props.id)}
        generatedId={generatedId}
        box={box}
        label={label()}
        description={description()}
        error={error()}
        success={success()}
        withAria={props.withAria || box !== undefined}
        size={props.size}
        variant={props.variant}
      >
        <Input
          {...part("input")}
          {...forwardedFieldProps(props)}
          component={props.component}
          defaultValue={props.defaultValue}
          renderRoot={props.renderRoot}
          error={given(error())}
          success={given(success())}
        >
          {props.children}
        </Input>
      </InputWrapperContent>
    </div>
  );
}

InputBase.classes = {
  root: stableClass("InputBase", "root"),
  label: stableClass("InputBase", "label"),
  required: stableClass("InputBase", "required"),
  description: stableClass("InputBase", "description"),
  wrapper: stableClass("InputBase", "wrapper"),
  input: stableClass("InputBase", "input"),
  section: stableClass("InputBase", "section"),
  bottomSection: stableClass("InputBase", "bottomSection"),
  error: stableClass("InputBase", "error"),
  success: stableClass("InputBase", "success"),
};
InputBase.extend = extend<InputBaseProps>;
const generic: <T extends ValidComponent = "input">(props: InputBaseProps<T>) => JSX.Element =
  InputBase;
InputBase.withProps = withProps(generic);
