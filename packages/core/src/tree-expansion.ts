export type TreeExpansionEvent = "expand" | "collapse" | "toggle";

export type TreeExpansionStep = {
  readonly expanded: boolean;
  readonly calls: "onNodeExpand" | "onNodeCollapse" | null;
};

export function treeExpansionAfter(
  expanded: boolean | undefined,
  event: TreeExpansionEvent,
): TreeExpansionStep {
  const next = event === "toggle" ? !expanded : event === "expand";
  if (expanded === next) return { expanded: next, calls: null };
  return { expanded: next, calls: next ? "onNodeExpand" : "onNodeCollapse" };
}

export type TreeLoad = "idle" | "loading" | "loaded" | "failed";

export type TreeLoadEvent = "request" | "resolve" | "reject" | "invalidate";

const loadAfter = {
  idle: { request: "loading" },
  loading: { resolve: "loaded", reject: "failed" },
  loaded: { invalidate: "idle" },
  failed: { request: "loading", invalidate: "idle" },
} as const satisfies Record<TreeLoad, { readonly [Event in TreeLoadEvent]?: TreeLoad }>;

export function treeLoadAfter(load: TreeLoad, event: TreeLoadEvent): TreeLoad {
  const steps: { readonly [Event in TreeLoadEvent]?: TreeLoad } = loadAfter[load];
  return steps[event] ?? load;
}
