import type { ComponentProps } from "@solidjs/web";
import { omit } from "solid-js";
import { cssValue } from "#/src/style-props.ts";
import { mergedStyle } from "#/src/styles-api.ts";

type InlineIconProps = ComponentProps<"svg"> & { readonly size?: number | string };

export function InlineIcon(props: InlineIconProps) {
  const box = () => {
    if (props.size === undefined || props.size === null) return undefined;
    const length = cssValue({ kind: "length" }, props.size);
    return { width: length, height: length };
  };
  return (
    <svg
      fill="none"
      aria-hidden="true"
      {...omit(props, "children", "size", "style")}
      style={mergedStyle([box(), props.style || undefined])}
    >
      {props.children}
    </svg>
  );
}
