import { ComboboxClearButton } from "@osechi/core";

export function Demo(props: Omit<Parameters<typeof ComboboxClearButton>[0], "onClear">) {
  return <ComboboxClearButton onClear={() => {}} {...props} />;
}
