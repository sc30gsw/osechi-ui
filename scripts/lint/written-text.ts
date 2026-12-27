import type { Context, ESTree } from "vite-plus/lint/plugins";
import { bindingOf } from "#/scripts/lint/solid-syntax.ts";

type Property = Exclude<ESTree.ObjectExpression["properties"][number], ESTree.SpreadElement>;
type Key = Pick<Property, "key" | "computed">;

export function written(context: Context, node: ESTree.Node): ESTree.Node {
  if (node.type === "TSAsExpression" || node.type === "TSSatisfiesExpression") {
    return written(context, node.expression);
  }
  if (node.type === "MemberExpression") {
    const name = keyText(context, { ...node, key: node.property });
    const member = name === "" ? undefined : propertyNamed(context, node.object, name);
    return member === undefined ? node : written(context, member.value);
  }
  if (node.type !== "Identifier") return node;
  const declarator = bindingOf(context, node, node.name)?.defs[0]?.node;
  return declarator?.type === "VariableDeclarator" &&
    declarator.id.type === "Identifier" &&
    declarator.init
    ? written(context, declarator.init)
    : node;
}

export function propertiesOf(context: Context, node: ESTree.Node): Property[] {
  const object = written(context, node);
  if (object.type !== "ObjectExpression") return [];
  return object.properties.flatMap((property) =>
    property.type === "SpreadElement" ? propertiesOf(context, property.argument) : [property],
  );
}

export function propertyNamed(
  context: Context,
  node: ESTree.Node,
  name: string,
): Property | undefined {
  return propertiesOf(context, node).findLast((property) => keyText(context, property) === name);
}

export function writtenText(context: Context, given: ESTree.Node): string {
  const node = written(context, given);
  if (node.type === "Literal") return typeof node.value === "string" ? node.value : "";
  if (node.type !== "TemplateLiteral") return "";
  return node.quasis
    .map(({ value }, index) => {
      const held = node.expressions[index];
      return `${value.raw}${held === undefined ? "" : writtenText(context, held)}`;
    })
    .join("");
}

export function keyText(context: Context, { key, computed }: Key): string {
  return !computed && key.type === "Identifier" ? key.name : writtenText(context, key);
}
