import { isServer, type JSX } from "@solidjs/web";
import type { CascaderNode } from "#/src/cascader-data.ts";

function copyOf(content: JSX.Element): JSX.Element {
  if (typeof content === "function") return copyOfMade(content);
  if (Array.isArray(content)) return content.map(copyOf);
  return !isServer && content instanceof Node ? content.cloneNode(true) : content;
}

function copyOfMade(make: () => JSX.Element): JSX.Element {
  const made = make();
  const isMadeOnce = made === make();
  return isMadeOnce ? copyOf(made) : made;
}

export const labelOf = ({ option: { label }, value }: CascaderNode): JSX.Element =>
  (typeof label === "function" ? label() : label) ?? value;

export const labelCopyOf = ({ option: { label }, value }: CascaderNode): JSX.Element =>
  (typeof label === "function" ? copyOfMade(label) : copyOf(label)) ?? value;
