import { isServer } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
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
  return () => {
    if (!isSelect()) return {};
    const value = first();
    return {
      defaultValue: undefined,
      ...(isServer && value !== undefined ? { value } : {}),
      ref: [props.ref, (element: HTMLSelectElement) => (select = element)],
    };
  };
}
