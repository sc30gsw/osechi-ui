import * as stylex from "@stylexjs/stylex";
import { isServer, type JSX } from "@solidjs/web";
import { children, createEffect, Show } from "solid-js";
import { createMutationObserver } from "@osechi/primitives";
import { agentField } from "#/src/agent-fields.ts";
import { callHandler } from "#/src/call-handler.ts";
import { NativeSelectChevron } from "#/src/native-select-chevron.tsx";
import type { ComboboxData } from "#/src/combobox-data.ts";
import { giveRef } from "#/src/give-ref.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { inputFamily, type InputBaseOwnProps } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import { NativeSelectOptions } from "#/src/native-select-options.tsx";
import {
  hasOptionOf,
  type NativeSelectValue,
  showDefaultValue,
  showValue,
} from "#/src/native-select-value.ts";
import { newestOf } from "#/src/newest-of.ts";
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
  const inMarkup = () => {
    const value = isServer ? (held() ?? ownValue(props.defaultValue)) : undefined;
    return value === undefined ? {} : { value };
  };
  let select: HTMLSelectElement | undefined;
  let committed: NativeSelectValue | undefined;
  let started = false;
  let onPage = false;
  let tellAgentWhatIsShown = () => {};
  const show = (element: HTMLSelectElement, value: NativeSelectValue | undefined) => {
    showValue(element, value);
    tellAgentWhatIsShown();
  };
  const showNewest = () => {
    if (select === undefined || !onPage) return;
    const pending = newestOf(
      () => ({ value: held() }),
      () => ({ value: committed }),
    );
    if (pending === undefined) return;
    const { value: newest } = pending;
    show(select, newest === undefined || hasOptionOf(select, newest) ? newest : committed);
  };
  const observed = createMutationObserver<HTMLSelectElement>(showNewest, optionChanges);
  createEffect(
    () => {
      const value = held();
      return { value, initial: value === undefined ? ownValue(props.defaultValue) : undefined };
    },
    ({ value, initial }) => {
      committed = value;
      if (select !== undefined) {
        if (!started && initial !== undefined) showDefaultValue(select, initial);
        show(select, value);
      }
      started = true;
      onPage = true;
      return () => {
        onPage = false;
      };
    },
  );
  return (
    <InputBase<"select">
      {...root}
      {...inMarkup()}
      component="select"
      pointer
      renderRoot={(control) =>
        agentField("select", <select {...control} />, {
          onTold: (tellWhatIsShown) => {
            tellAgentWhatIsShown = tellWhatIsShown;
          },
        })
      }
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
        giveRef(props.ref, element);
      }}
      onChange={(event) => {
        callHandler(props.onChange, event);
        setTimeout(showNewest);
      }}
    >
      <NativeSelectOptions data={props.data}>{props.children}</NativeSelectOptions>
    </InputBase>
  );
}

NativeSelect.classes = stableClassesLike("NativeSelect", InputBase.classes);
NativeSelect.extend = extend<NativeSelectProps>;
NativeSelect.withProps = withProps(NativeSelect);
