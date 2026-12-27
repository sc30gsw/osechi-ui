import { isServer } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
import { isGiven } from "#/src/is-given.ts";
import { focusOnceAdded } from "#/src/focus-once-added.ts";
import { giveRef } from "#/src/give-ref.ts";
import { type NativeSelectValue, ownValue, showDefaultValue } from "#/src/native-select-value.ts";

type SelectProps = {
  readonly defaultValue?: NativeSelectValue | null;
  readonly value?: NativeSelectValue | null;
  readonly ref?: unknown;
};

export function createDefaultOption(
  isSelect: () => boolean,
  props: SelectProps,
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
  const given = focusOnceAdded(props, {
    get ref() {
      return props.ref;
    },
  });
  const ref = (element: HTMLSelectElement) => {
    select = element;
    giveRef(given.ref, element);
  };
  const showsTheDefault = () =>
    props.defaultValue !== undefined && !(isServer && isGiven(props.value));
  return () => {
    if (!isSelect()) return showsTheDefault() ? { defaultValue: props.defaultValue } : {};
    const value = isServer ? first() : undefined;
    return { defaultValue: undefined, ...(value === undefined ? {} : { value }), ref };
  };
}
