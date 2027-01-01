import {
  type CascaderNode,
  type CascaderOption,
  type CascaderPath,
  isText,
  keyOfPath,
} from "#/src/cascader-data.ts";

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

export function nodesAlong(
  nodes: readonly CascaderNode[],
  path: CascaderPath,
): readonly CascaderNode[] {
  const [value, ...rest] = path;
  const node = nodes.find((each) => each.value === value);
  return node === undefined ? [] : [node, ...nodesAlong(node.children, rest)];
}
