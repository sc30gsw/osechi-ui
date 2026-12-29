import { isServer } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { ownFieldRef } from "#/src/focus-once-added.ts";
import { giveRef } from "#/src/give-ref.ts";
import { type NativeSelectValue, ownValue, showDefaultValue } from "#/src/native-select-value.ts";

type SelectProps = {
  readonly defaultValue?: NativeSelectValue | null;
  readonly value?: NativeSelectValue | null;
};

export function createDefaultOption(
  isSelect: () => boolean,
  props: SelectProps,
  offeredRef: () => unknown,
): () => Readonly<Record<string, unknown>> {
  const first = () =>
    isSelect() && ownValue(props.value) === undefined ? ownValue(props.defaultValue) : undefined;
  let select: HTMLSelectElement | undefined;
  createEffect(
    () => untrack(first),
    (value) => {
      if (select !== undefined && value !== undefined) showDefaultValue(select, value);
    },
  );
  const ownRef = ownFieldRef(props);
  const ref = (element: HTMLSelectElement) => {
    select = element;
    giveRef(
      untrack(() => offeredRef() ?? ownRef()),
      element,
    );
  };
  const showsTheDefault = () =>
    props.defaultValue !== undefined && !(isServer && isGiven(props.value));
  return () => {
    if (!isSelect()) return showsTheDefault() ? { defaultValue: props.defaultValue } : {};
    const value = isServer ? first() : undefined;
    return { defaultValue: undefined, ...(value === undefined ? {} : { value }), ref };
  };
}
