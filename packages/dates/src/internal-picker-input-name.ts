import type { JSX } from "@solidjs/web";
import { rendersSomething } from "@osechi/core/authoring";
import { createUniqueId } from "solid-js";

type NamedInput = {
  readonly id?: unknown;
  readonly "aria-label"?: unknown;
  readonly "aria-labelledby"?: JSX.AriaAttributes["aria-labelledby"];
  readonly inputWrapperOrder?: readonly string[];
  readonly labelProps?: { readonly id?: unknown };
  readonly withAria?: boolean;
  readonly wrapperProps?: { readonly id?: unknown };
};

const textOf = (id: unknown) => (typeof id === "string" && id !== "" ? id : undefined);

/** Names a button that looks like an input by its label and by what it shows, since a label alone would hide the value from a screen reader. */
export function createPickerInputName(props: NamedInput, label: () => JSX.Element) {
  const generated = createUniqueId();
  const id = () => textOf(props.wrapperProps?.id) ?? textOf(props.id) ?? generated;
  const valueId = () => `${id()}-value`;
  const labelId = () => {
    const isShown =
      rendersSomething(label()) && props.inputWrapperOrder?.includes("label") !== false;
    return isShown ? (textOf(props.labelProps?.id) ?? `${id()}-label`) : undefined;
  };
  const labelledBy = () => {
    const given = props["aria-labelledby"];
    if (given !== undefined || props.withAria === false) return given;
    const named = labelId() ?? (textOf(props["aria-label"]) === undefined ? undefined : id());
    return named === undefined ? undefined : `${named} ${valueId()}`;
  };
  return { id, valueId, labelledBy };
}
