import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, merge, useContext } from "solid-js";
import { AroundAField } from "#/src/around-a-field.tsx";
import { callHandler } from "#/src/call-handler.ts";
import { FieldBox } from "#/src/field-box.ts";
import { InputBase } from "#/src/InputBase.tsx";
import {
  inputFamily,
  inputFieldDefaults,
  type InputBaseOwnProps,
} from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isNamedSize } from "#/src/named-size.ts";
import { PillsInputContext } from "#/src/pills-input-context.ts";
import { PillsInputField } from "#/src/PillsInputField.tsx";
import { given } from "#/src/renders-something.ts";
import { stableClassesLike } from "#/src/stable-class.ts";
import { TargetOfferContext } from "#/src/target-field.ts";
import { textId } from "#/src/text-id.ts";

const styles = stylex.create({
  root: {},
});

export type PillsInputProps = ElementProps<
  "div",
  typeof styles,
  Omit<InputBaseOwnProps, "inputSize" | "multiline" | "withAria"> & {
    /** Pills and one `PillsInput.Field`, in a `Pill.Group` that puts them in rows. `disabled` stops the field and not the buttons of the pills: give it to the `Pill.Group` too. */
    children?: JSX.Element;
    /** Names the field inside. The `for` of the label and the ids of the label and the messages follow it, and the root has none. */
    id?: string;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<PillsInputProps>(
  "PillsInput",
  inputFamily,
)({ size: inputFieldDefaults.size });

export function PillsInput(rawProps: PillsInputProps) {
  const props = withDefaults(defaults, rawProps);
  const error = children(() => props.error);
  const fields = new Set<HTMLInputElement>();
  const offer = useContext(TargetOfferContext);
  const focusTheField = ({
    currentTarget,
    target,
  }: {
    currentTarget: Element;
    target: unknown;
  }) => {
    const inside = [...currentTarget.querySelectorAll("input")].filter((input) =>
      fields.has(input),
    );
    (inside.find((field) => field === target) ?? inside[0])?.focus();
  };
  const { root } = createParts("PillsInput", styles, props, {
    keep: ["children", "error", "id", "wrapperProps"],
    wraps: Object.keys(InputBase.classes),
  });
  const wrapperProps = merge(() => props.wrapperProps ?? {}, {
    get id() {
      return textId(props.wrapperProps?.id) ?? textId(props.id);
    },
  });
  return (
    <AroundAField>
      <InputBase<typeof FieldBox>
        aria-disabled={props.disabled ? "true" : undefined}
        {...root}
        component={FieldBox}
        multiline
        withAria={false}
        data-no-overflow=""
        size={props.size}
        variant={props.variant}
        error={error()}
        wrapperProps={wrapperProps}
        onMouseDown={(event) => {
          event.preventDefault();
          callHandler(props.onMouseDown, event);
          focusTheField(event);
        }}
        onClick={(event) => {
          event.preventDefault();
          if (event.currentTarget.closest("fieldset:disabled") !== null) return;
          focusTheField(event);
          callHandler(props.onClick, event);
        }}
      >
        <PillsInputContext
          value={{
            size: () => (isNamedSize(props.size) ? props.size : undefined),
            isFilled: () => props.variant === "filled",
            isDisabled: () => props.disabled === true,
            isInvalid: () => given(error()),
            isLoading: () => props.loading === true,
            registerField: (field) => {
              fields.add(field);
              return () => fields.delete(field);
            },
          }}
        >
          <TargetOfferContext value={offer}>{props.children}</TargetOfferContext>
        </PillsInputContext>
      </InputBase>
    </AroundAField>
  );
}

PillsInput.Field = PillsInputField;
PillsInput.classes = stableClassesLike("PillsInput", InputBase.classes);
PillsInput.extend = extend<PillsInputProps>;
PillsInput.withProps = withProps(PillsInput);
