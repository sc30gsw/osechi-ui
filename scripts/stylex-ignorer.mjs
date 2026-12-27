const isStylexCall = (node) =>
  node?.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  node.callee.object.name === "stylex";

const reachesStylex = (path) =>
  path.isVariableDeclarator() &&
  path.parentPath.parentPath.isProgram() &&
  path.node.id.type === "Identifier" &&
  path.scope
    .getBinding(path.node.id.name)
    ?.referencePaths.some((reference) => reference.findParent(({ node }) => isStylexCall(node)));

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
