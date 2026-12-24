import * as stylex from "@stylexjs/stylex";
import { applyRef, isServer, type JSX } from "@solidjs/web";
import { children, createEffect, Show } from "solid-js";
import { createMutationObserver } from "@osechi/primitives";
import { callHandler } from "#/src/call-handler.ts";
import { NativeSelectChevron } from "#/src/native-select-chevron.tsx";
import type { ComboboxData } from "#/src/combobox-data.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { inputFamily, type InputBaseOwnProps } from "#/src/input-field-props.ts";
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
    children?: JSX.Element;
    /** The value of the chosen option, or with `multiple` the values. A choice the app does not take is undone. Without `multiple`, when no option has that value, the first enabled one shows. A reset of the form does not restore it: it shows the options the page's HTML marks as `selected`, or else the first enabled one, or none with `multiple`. */
    value?: NativeSelectValue;
    /** The value, or with `multiple` the values, chosen at the start when no `value` is given, among the options there then. Without `multiple`, an `<option>` with a literal `selected` among the children wins over it. A reset of the form brings it back while those options stay the same. */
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

const optionChanges = {
  attributeFilter: ["disabled", "multiple", "value"],
  characterData: true,
  childList: true,
  subtree: true,
};

const ownValue = (value: NativeSelectValue | null | undefined) =>
  typeof value === "object" && value !== null ? [...value] : (value ?? undefined);

function RightSection(props: {
  readonly given: JSX.Element;
  readonly disabled: boolean | undefined;
  readonly unstyled: boolean | undefined;
}) {
  const given = children(() => props.given);
  return (
    <Show
      when={rendersSomething(given())}
      fallback={<NativeSelectChevron disabled={props.disabled} unstyled={props.unstyled} />}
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
  const held = () => ownValue(props.value);
  const inMarkup = () => (isServer ? (held() ?? ownValue(props.defaultValue)) : undefined);
  let select: HTMLSelectElement | undefined;
  let appValue: NativeSelectValue | undefined;
  let started = false;
  const showHeld = () => {
    if (select !== undefined) showValue(select, appValue);
  };
  const observed = createMutationObserver<HTMLSelectElement>(showHeld, optionChanges);
  createEffect(
    () => {
      const value = held();
      return { value, initial: value === undefined ? ownValue(props.defaultValue) : undefined };
    },
    ({ value, initial }) => {
      appValue = value;
      if (!started && initial !== undefined && select !== undefined) {
        showDefaultValue(select, initial);
      }
      showHeld();
      started = true;
      return () => {
        appValue = undefined;
      };
    },
  );
  return (
    <InputBase<"select">
      {...root}
      {...(inMarkup() === undefined ? {} : { value: inMarkup() })}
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
        select = element;
        observed(element);
        if (props.ref) applyRef(props.ref as (element: HTMLSelectElement) => void, element);
      }}
      onChange={(event) => {
        callHandler(props.onChange, event);
        setTimeout(showHeld);
      }}
    >
      <NativeSelectOptions data={props.data}>{props.children}</NativeSelectOptions>
    </InputBase>
  );
}

NativeSelect.classes = stableClassesLike("NativeSelect", InputBase.classes);
NativeSelect.extend = extend<NativeSelectProps>;
NativeSelect.withProps = withProps(NativeSelect);
