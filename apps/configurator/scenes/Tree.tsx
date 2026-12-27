import { Tree, type TreeNodeData, type TreeProps } from "@osechi/core";

export function Demo(props: Omit<TreeProps, "data">) {
  const files: TreeNodeData[] = [
    {
      value: "src",
      label: "src",
      children: [
        {
          value: "src/components",
          label: "components",
          children: [
            { value: "src/components/Button.tsx", label: "Button.tsx" },
            { value: "src/components/Card.tsx", label: "Card.tsx" },
          ],
        },
        { value: "src/index.ts", label: "index.ts" },
      ],
    },
    { value: "package.json", label: "package.json" },
    { value: "readme.md", label: "readme.md" },
  ];
  return <Tree {...props} data={files} />;
}
