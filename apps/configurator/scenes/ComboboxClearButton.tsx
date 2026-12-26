import { ComboboxClearButton, type ComboboxClearButtonProps } from "@osechi/core";

export function Demo(props: Omit<ComboboxClearButtonProps, "onClear">) {
  return <ComboboxClearButton onClear={() => {}} {...props} />;
}
