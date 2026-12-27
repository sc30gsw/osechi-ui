const isStylexCall = (node) =>
  node?.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  node.callee.object.name === "stylex";

const isTopLevelConstant = (path) =>
  path.isVariableDeclarator() &&
  path.parentPath.parentPath.isProgram() &&
  path.node.id.type === "Identifier";

const reachesStylex = (path, seen = new Set()) => {
  if (!isTopLevelConstant(path) || seen.has(path.node)) return false;
  seen.add(path.node);
  return path.scope
    .getBinding(path.node.id.name)
    ?.referencePaths.some((reference) =>
      reference.findParent((outer) => isStylexCall(outer.node) || reachesStylex(outer, seen)),
    );
};

export const strykerPlugins = [
  {
    kind: "Ignore",
    name: "stylex",
    value: {
      shouldIgnore: (path) =>
        isStylexCall(path.node) || reachesStylex(path)
          ? "StyleX reads this at build time."
          : undefined,
    },
  },
];
