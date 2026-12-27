import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { createTree, FlatTreeNode, Tree } = library;

const node = { value: "readme.md", label: "readme.md" };

const reads = {
  FlatTreeNode: [["root", theApps, byTestId("FlatTreeNode")]],
  Tree: [["root", theApps, byTestId("Tree")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const treeFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Tree data-testid="Tree" aria-label="Files" data={[node]} />
      <div role="tree" aria-label="More files" data-tree-root="">
        <FlatTreeNode
          data-testid="FlatTreeNode"
          node={node}
          level={1}
          parent={null}
          hasChildren={false}
          expanded={false}
          store={createTree()}
        />
      </div>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
