import type { NodePath, types } from "@babel/core";

const isStylexCall = (node: types.Node | null | undefined): boolean =>
  node?.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  node.callee.object.type === "Identifier" &&
  node.callee.object.name === "stylex";

const topLevelConstant = (path: NodePath): string | undefined =>
  path.isVariableDeclarator() &&
  path.parentPath.parentPath?.isProgram() &&
  path.node.id.type === "Identifier"
    ? path.node.id.name
    : undefined;

const reachesStylex = (path: NodePath, seen = new Set<types.Node>()): boolean => {
  const name = topLevelConstant(path);
  if (name === undefined || seen.has(path.node)) return false;
  seen.add(path.node);
  const references = path.scope.getBinding(name)?.referencePaths ?? [];
  return references.some(
    (reference) =>
      reference.findParent((outer) => isStylexCall(outer.node) || reachesStylex(outer, seen)) !==
      null,
  );
};

export const strykerPlugins = [
  {
    kind: "Ignore",
    name: "stylex",
    value: {
      shouldIgnore: (path: NodePath) =>
        isStylexCall(path.node) || reachesStylex(path)
          ? "StyleX reads this at build time."
          : undefined,
    },
  },
];
