export type TreeExpansionEvent = "expand" | "collapse" | "toggle";

export type TreeExpansionStep = {
  readonly expanded: boolean;
  readonly calls: "onNodeExpand" | "onNodeCollapse" | null;
};

export type TreeLoad = {
  readonly status: "idle" | "loading" | "loaded" | "failed";
  readonly stale: boolean;
};

export type TreeLoadEvent = "request" | "resolve" | "reject" | "invalidate";

export function notLoaded(): TreeLoad {
  return { status: "idle", stale: false };
}

export function treeExpansionAfter(
  expanded: boolean | undefined,
  event: TreeExpansionEvent,
): TreeExpansionStep {
  const next = event === "toggle" ? !expanded : event === "expand";
  if (expanded === next) return { expanded: next, calls: null };
  return { expanded: next, calls: next ? "onNodeExpand" : "onNodeCollapse" };
}

export function loadsOnExpand({ stale }: TreeLoad, waitsForChildren: boolean): boolean {
  return stale || waitsForChildren;
}

export function treeLoadAfter(load: TreeLoad, event: TreeLoadEvent): TreeLoad {
  const isLoading = load.status === "loading";
  switch (event) {
    case "request":
      return isLoading || load.status === "loaded" ? load : { status: "loading", stale: false };
    case "resolve":
      return isLoading ? { ...load, status: load.stale ? "idle" : "loaded" } : load;
    case "reject":
      return isLoading ? { ...load, status: "failed" } : load;
    case "invalidate":
      return { status: isLoading ? "loading" : "idle", stale: true };
    default: {
      const exhaustive: never = event;
      return exhaustive;
    }
  }
}
