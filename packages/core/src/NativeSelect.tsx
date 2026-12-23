import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import type { ComboboxData } from "#/src/combobox-data.ts";
import { InputBase } from "#/src/InputBase.tsx";
import { type InputBaseOwnProps, inputFamily } from "#/src/input-field-props.ts";
import type { InputFieldPart, InputWrapperPart } from "#/src/input-wrapper-context.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClassesLike } from "#/src/stable-class.ts";

const styles = stylex.create({
  root: {},
});

export type NativeSelectProps = ElementProps<
  "select",
  typeof styles,
  Omit<InputBaseOwnProps, "pointer"> & {
    data?: ComboboxData;
    children?: JSX.Element;
    value?: string | number | string[];
    defaultValue?: string | number | string[];
  },
  InputWrapperPart | InputFieldPart
>;

const defaults = defaultsOf<NativeSelectProps>("NativeSelect", inputFamily)({});

export function NativeSelect(rawProps: NativeSelectProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts("NativeSelect", styles, props, {
    keep: ["children", "data", "defaultValue"],
    wraps: Object.keys(InputBase.classes),
  });
  return <InputBase<"select"> {...root} component="select" size={props.size} />;
}

NativeSelect.classes = stableClassesLike("NativeSelect", InputBase.classes);
NativeSelect.extend = extend<NativeSelectProps>;
NativeSelect.withProps = withProps(NativeSelect);
