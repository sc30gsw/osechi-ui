import { createTree, FlatTreeNode, type FlatTreeNodeProps } from "@osechi/core";

export function Demo(props: FlatTreeNodeProps) {
  const store = createTree();
  return (
    <div role="tree" data-tree-root="" aria-label="Files">
      <FlatTreeNode {...props} store={store} />
    </div>
  );
}
