import { isServer } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { giveRef } from "#/src/give-ref.ts";
import { type NativeSelectValue, ownValue, showDefaultValue } from "#/src/native-select-value.ts";

type SelectProps = {
  readonly defaultValue?: NativeSelectValue | null;
  readonly value?: NativeSelectValue | null;
};

export function createDefaultOption(
  isSelect: () => boolean,
  props: SelectProps,
  ownRef: () => unknown,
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
  const ref = (element: HTMLSelectElement) => {
    select = element;
    giveRef(untrack(ownRef), element);
  };
  const showsTheDefault = () =>
    props.defaultValue !== undefined && !(isServer && isGiven(props.value));
  return () => {
    if (!isSelect()) return showsTheDefault() ? { defaultValue: props.defaultValue } : {};
    const value = isServer ? first() : undefined;
    return { defaultValue: undefined, ...(value === undefined ? {} : { value }), ref };
  };
}
