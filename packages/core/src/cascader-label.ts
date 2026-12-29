import { isServer, type JSX } from "@solidjs/web";
import type { CascaderNode } from "#/src/cascader-data.ts";

function copyOf(content: JSX.Element): JSX.Element {
  if (Array.isArray(content)) return content.map(copyOf);
  return !isServer && content instanceof Node ? content.cloneNode(true) : content;
}

export const labelOf = ({ option: { label }, value }: CascaderNode): JSX.Element =>
  (typeof label === "function" ? label() : label) ?? value;

export function labelCopyOf({ option: { label }, value }: CascaderNode): JSX.Element {
  if (typeof label !== "function") return copyOf(label) ?? value;
  const made = label();
  const isMadeOnce = made === label();
  return (isMadeOnce ? copyOf(made) : made) ?? value;
}
