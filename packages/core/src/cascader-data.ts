import type { JSX } from "@solidjs/web";
import type { ListedOptions } from "#/src/combobox-states.ts";

/** @public */
export type CascaderOption = {
  /** The value of the option, unlike that of the options beside it. */
  readonly value: string;
  /** What the option shows, its `value` unless given. */
  readonly label?: JSX.Element;
  /** The options of the next column. */
  readonly children?: readonly CascaderOption[] | undefined;
  /** The option cannot be chosen or opened, and nor can those below it. */
  readonly disabled?: boolean | undefined;
};

export type CascaderPath = readonly string[];

export type CascaderNode = {
  readonly option: CascaderOption;
  readonly value: string;
  readonly text: string;
  readonly disabled: boolean;
  readonly key: string;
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

const textOf = ({ label, value }: CascaderOption) =>
  typeof label === "string" || typeof label === "number" ? String(label) : value;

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
