import type { Context, ESTree } from "vite-plus/lint/plugins";
import { bindingOf } from "#/scripts/lint/solid-syntax.ts";

export function writtenText(context: Context, node: ESTree.Node): string {
  if (node.type === "Literal") return typeof node.value === "string" ? node.value : "";
  if (node.type === "TemplateLiteral") {
    return node.quasis
      .map(({ value }, index) => {
        const held = node.expressions[index];
        return `${value.raw}${held === undefined ? "" : writtenText(context, held)}`;
      })
      .join("");
  }
  if (node.type !== "Identifier") return "";
  const declarator = bindingOf(context, node, node.name)?.defs[0]?.node;
  return declarator?.type === "VariableDeclarator" && declarator.init
    ? writtenText(context, declarator.init)
    : "";
}

export function keyText(
  context: Context,
  { key, computed }: Pick<ESTree.ObjectProperty, "key" | "computed">,
): string {
  return !computed && key.type === "Identifier" ? key.name : writtenText(context, key);
}
