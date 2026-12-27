import type { RenderTreeNodePayload, TreeNodeData } from "@osechi/core";
import { Show } from "solid-js";

export const projectFiles: TreeNodeData[] = [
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

export function Chevron(props: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      style={{ flex: "none", transform: props.open ? "rotate(90deg)" : undefined }}
    >
      <path d="m6 4 4 4-4 4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export function FileIcon(props: { folder: boolean; open: boolean }) {
  const outline = () => {
    if (!props.folder) return "M4 2h5l3 3v9H4zM9 2v3h3";
    return props.open ? "M2 13V3h4l2 2h6v2M2 13l2-6h11l-2 6z" : "M2 3h4l2 2h6v8H2z";
  };
  return (
    <svg
      aria-hidden="true"
      data-icon={props.folder ? "folder" : "file"}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      style={{ flex: "none" }}
    >
      <path d={outline()} stroke-linejoin="round" />
    </svg>
  );
}

export function FileRow(props: { row: RenderTreeNodePayload }) {
  return (
    <div {...props.row.elementProps}>
      <FileIcon folder={props.row.hasChildren} open={props.row.expanded} />
      <span>{props.row.node.label}</span>
    </div>
  );
}

export function FolderRow(props: { row: RenderTreeNodePayload }) {
  return (
    <div {...props.row.elementProps}>
      <Show when={props.row.hasChildren} fallback={<span style={{ width: "16px" }} />}>
        <Chevron open={props.row.expanded} />
      </Show>
      <span>{props.row.node.label}</span>
    </div>
  );
}

export function nodeOf(canvasElement: HTMLElement, value: string): HTMLElement {
  const found = canvasElement.querySelector<HTMLElement>(
    `[role="treeitem"][data-value="${value}"]`,
  );
  if (found === null) throw new Error(`the tree shows no ${value}.`);
  return found;
}

export function rowOf(canvasElement: HTMLElement, value: string): HTMLElement {
  const row = nodeOf(canvasElement, value).querySelector<HTMLElement>("[data-value]");
  if (row === null) throw new Error(`the node ${value} has no row.`);
  return row;
}

export const shownValues = (canvasElement: HTMLElement): (string | null)[] =>
  [...canvasElement.querySelectorAll('[role="treeitem"]')].map((node) =>
    node.getAttribute("data-value"),
  );

export const selectedValues = (canvasElement: HTMLElement): (string | null)[] =>
  [...canvasElement.querySelectorAll('[role="treeitem"][aria-selected="true"]')].map((node) =>
    node.getAttribute("data-value"),
  );

export function focusNode(canvasElement: HTMLElement, value: string): void {
  nodeOf(canvasElement, value).focus();
}
