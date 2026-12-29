import type { JSX } from "@solidjs/web";
import type { ListedOptions } from "#/src/combobox-states.ts";

/** @public */
export type CascaderOption = {
  /** The value of the option, unlike that of the options beside it. */
  readonly value: string;
  /** What the option shows, its `value` unless given. Where only a text fits, as in the field and the search, `value` takes the place of a label that is not a text or a number. In the list of whole paths one element shows as it is in the first path, and as a still copy in the others. A function that makes the element gives each path one of its own. */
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

export const labelOf = ({ option, value }: CascaderNode): JSX.Element =>
  (typeof option.label === "function" ? option.label() : option.label) ?? value;

export const isLastLevel = (node: CascaderNode): boolean => node.children.length === 0;

export const pathOf = (node: CascaderNode): CascaderPath => node.chain.map(({ value }) => value);

export const optionsOf = (node: CascaderNode): readonly CascaderOption[] =>
  node.chain.map(({ option }) => option);

export const isText = (given: unknown): given is string | number =>
  typeof given === "string" || typeof given === "number";

const textOf = ({ label, value }: CascaderOption) => (isText(label) ? String(label) : value);

export function parsedCascaderData(
  data: readonly CascaderOption[] | null | undefined,
  above: readonly CascaderNode[] = [],
): readonly CascaderNode[] {
  const seen = new Set<string>();
  return (data ?? []).map((option, index) => {
    const { value } = option;
    if (seen.has(value)) {
      throw new Error(
        `Two options side by side in \`data\` have the value ${JSON.stringify(value)}. Give each a value of its own.`,
      );
    }
    seen.add(value);
    const parent = above.at(-1);
    const chain: CascaderNode[] = [...above];
    const node = {
      option,
      value,
      text: textOf(option),
      disabled: option.disabled === true || parent?.disabled === true,
      key: keyOfPath([...above.map((each) => each.value), value]),
      level: above.length,
      chain,
      place: [...(parent?.place ?? []), index],
      children: [] as readonly CascaderNode[],
    };
    chain.push(node);
    node.children = parsedCascaderData(option.children, chain);
    return node;
  });
}

export function flatNodes(nodes: readonly CascaderNode[]): readonly CascaderNode[] {
  return nodes.flatMap((node) => [node, ...flatNodes(node.children)]);
}

export function nodesAlong(
  nodes: readonly CascaderNode[],
  path: CascaderPath,
): readonly CascaderNode[] {
  const [value, ...rest] = path;
  const node = nodes.find((each) => each.value === value);
  return node === undefined ? [] : [node, ...nodesAlong(node.children, rest)];
}

export const listedNodes = (nodes: readonly CascaderNode[]): ListedOptions => ({
  total: nodes.length,
  isDisabled: (index) => nodes[index]?.disabled === true,
});
