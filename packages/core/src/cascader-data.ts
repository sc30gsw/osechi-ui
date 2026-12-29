import type { JSX } from "@solidjs/web";
import { firstIndex, type ListedOptions } from "#/src/combobox-states.ts";

/** @public */
export type CascaderOption = {
  /** The value of the option, unlike that of the options beside it. */
  readonly value: string;
  /** What the option shows, its `value` unless given. Where only a text fits, as in the field and the search, `value` takes the place of a label that is not a text or a number. The list of whole paths shows a still copy of an element in each path: give a function that makes the element for one that changes or that answers to a press. */
  readonly label?: JSX.Element | (() => JSX.Element);
  /** The options of the next column. */
  readonly children?: readonly CascaderOption[] | undefined;
  /** The option cannot be chosen or opened, and nor can those below it. */
  readonly disabled?: boolean | undefined;
};

/** @public */
export type CascaderFormatValueInput = {
  /** The values from the first column to the option. */
  readonly value: readonly string[];
  /** The options of those values. */
  readonly options: readonly CascaderOption[];
};

export type CascaderPath = readonly string[];

export type CascaderNode = {
  readonly option: CascaderOption;
  readonly value: string;
  readonly text: string;
  readonly disabled: boolean;
  readonly key: string;
  readonly level: number;
  readonly chain: readonly CascaderNode[];
  readonly place: readonly number[];
  readonly children: readonly CascaderNode[];
};

export const keyOfPath = (path: CascaderPath): string => JSON.stringify(path);

export const keyOf = (path: CascaderPath | null | undefined): string | null | undefined => {
  if (path === undefined) return undefined;
  return path === null || path.length === 0 ? null : keyOfPath(path);
};

export const pathOfKey = (key: string | null): string[] | null =>
  key === null ? null : (JSON.parse(key) as string[]);

export const isLastLevel = (node: CascaderNode): boolean => node.children.length === 0;

export const pathOf = (node: CascaderNode): CascaderPath => node.chain.map(({ value }) => value);

export const optionsOf = (node: CascaderNode): readonly CascaderOption[] =>
  node.chain.map(({ option }) => option);

export const isText = (given: unknown): given is string | number =>
  typeof given === "string" || typeof given === "number";

export function flatNodes(nodes: readonly CascaderNode[]): readonly CascaderNode[] {
  return nodes.flatMap((node) => [node, ...flatNodes(node.children)]);
}

export const listedNodes = (nodes: readonly CascaderNode[]): ListedOptions => ({
  total: nodes.length,
  isDisabled: (index) => nodes[index]?.disabled === true,
});

export function pathInto(node: CascaderNode): CascaderPath {
  const first = node.children[firstIndex(listedNodes(node.children))];
  return pathOf(first ?? node);
}
