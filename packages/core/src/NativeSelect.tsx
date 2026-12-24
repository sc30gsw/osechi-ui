import * as stylex from "@stylexjs/stylex";
import { applyRef, isServer, type JSX } from "@solidjs/web";
import { children, onSettled, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { ComboboxChevron } from "#/src/combobox-chevron.tsx";
import type { ComboboxData } from "#/src/combobox-data.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { type InputBaseOwnProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { NativeSelectOptions } from "#/src/native-select-options.tsx";
import { type NativeSelectValue, showDefaultValue, showValue } from "#/src/native-select-value.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type NativeSelectProps = ElementProps<
  "select",
  typeof styles,
  Omit<InputBaseOwnProps, "pointer"> & {
    /** The options: strings, `{ value, label, disabled }` items, or groups of them. `children` replaces them. */
    data?: ComboboxData;
    /** The options as elements, in place of `data`. */
    children?: JSX.Element;
    /** The value of the chosen option, or with `multiple` the values. The select keeps showing it until the app gives another. */
    value?: NativeSelectValue;
    /** The value chosen first, with no `value` given. A reset of the form brings it back. */
    defaultValue?: NativeSelectValue;
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<NativeSelectProps>(
  "NativeSelect",
  inputFamily,
)({
  rightSectionPointerEvents: "none",
  size: "sm",
});

function RightSection(props: {
  readonly given: JSX.Element;
  readonly disabled: boolean | undefined;
  readonly unstyled: boolean | undefined;
}) {
  const given = children(() => props.given);
  return (
    <Show
      when={rendersSomething(given())}
      fallback={<ComboboxChevron disabled={props.disabled} unstyled={props.unstyled} />}
    >
      {given()}
    </Show>
  );
}

export function NativeSelect(rawProps: NativeSelectProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("NativeSelect", styles, props, {
    keep: ["children", "data", "defaultValue", "value"],
    wraps: Object.keys(InputBase.classes),
  });
  const held = () => props.value ?? undefined;
  const written = () => held() ?? (isServer ? props.defaultValue : undefined);
  const elements: HTMLSelectElement[] = [];
  const showHeld = () => {
    queueMicrotask(() => {
      const value = held();
      const [select] = elements;
      if (value !== undefined && select !== undefined) showValue(select, value);
    });
  };
  onSettled(() => {
    const [select] = elements;
    const value = props.defaultValue ?? undefined;
    if (value !== undefined && select !== undefined && held() === undefined) {
      showDefaultValue(select, value);
    }
  });
  return (
    <InputBase<"select">
      {...root}
      {...(written() === undefined ? {} : { value: written() })}
      component="select"
      pointer
      renderRoot={(control) => <select {...control} />}
      size={props.size}
      variant={props.variant}
      rightSection={
        <RightSection
          given={props.rightSection}
          disabled={props.disabled}
          unstyled={props.unstyled}
        />
      }
      ref={(element: HTMLSelectElement) => {
        elements[0] = element;
        if (props.ref) applyRef(props.ref as (element: HTMLSelectElement) => void, element);
      }}
      onChange={(event) => {
        callHandler(props.onChange, event);
        showHeld();
      }}
    >
      <NativeSelectOptions data={props.data} value={props.value} onChanged={showHeld}>
        {props.children}
      </NativeSelectOptions>
    </InputBase>
  );
}

NativeSelect.classes = stableClassesLike("NativeSelect", InputBase.classes);
NativeSelect.extend = extend<NativeSelectProps>;
NativeSelect.withProps = withProps(NativeSelect);
