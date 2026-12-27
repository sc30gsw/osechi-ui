import { Tree, type TreeNodeData, type TreeProps } from "@osechi/core";

export function Demo(props: Omit<TreeProps, "data">) {
  const data: TreeNodeData[] = [
    {
      value: "docs",
      label: "Documents",
      children: [
        { value: "docs/plan", label: "Plan" },
        { value: "docs/notes", label: "Notes" },
      ],
    },
    { value: "photos", label: "Photos", children: [{ value: "photos/sea", label: "Sea" }] },
    { value: "readme", label: "Read me" },
  ];
  return <Tree {...props} data={data} />;
}
