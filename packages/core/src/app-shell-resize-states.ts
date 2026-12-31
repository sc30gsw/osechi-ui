export const appShellSections = ["navbar", "aside", "header", "footer"] as const;

export type AppShellSectionName = (typeof appShellSections)[number];

/** @public */
export type AppShellResizeSizes = { readonly [Section in AppShellSectionName]?: number };

export type ResizeLimits = {
  readonly min: number;
  readonly max: number;
  readonly collapseThreshold: number | undefined;
};

export type HeldSize = number | "configured" | undefined;

type Drag = {
  readonly section: AppShellSectionName;
  readonly from: number;
  readonly to: number | undefined;
  readonly collapsed: boolean;
};

export type ResizeState = { readonly held: HeldSize; readonly drag: Drag | undefined };

export type ResizeSignal =
  | { readonly name: "press"; readonly from: number }
  | { readonly name: "drag" | "set"; readonly to: number }
  | { readonly name: "key"; readonly from: number; readonly to: number }
  | { readonly name: "release" | "cancel" | "drop" | "reset" };

export type ResizeStep = {
  readonly state: ResizeState;
  readonly collapse?: boolean;
  readonly resize?: number;
  readonly end?: number;
};

function within({ min, max }: ResizeLimits, size: number): number {
  return Math.max(Math.min(min, max), Math.min(size, max));
}

function isCollapsed({ collapseThreshold }: ResizeLimits, size: number): boolean {
  return collapseThreshold !== undefined && size < collapseThreshold;
}

function crossing(before: boolean, after: boolean): Pick<ResizeStep, "collapse"> {
  return before === after ? {} : { collapse: after };
}

export function sizeHeld(held: HeldSize, initial: number | undefined): number | undefined {
  if (held === undefined) return initial;
  return held === "configured" ? undefined : held;
}

export function afterSignal(
  section: AppShellSectionName,
  state: ResizeState,
  signal: ResizeSignal,
  limits: ResizeLimits,
): ResizeStep {
  const { held, drag } = state;
  if (signal.name === "reset") return { state: { held: "configured", drag } };
  if (signal.name === "set") return { state: { held: signal.to, drag } };
  if (signal.name === "press") {
    if (drag !== undefined) return { state };
    const collapsed = isCollapsed(limits, signal.from);
    return { state: { held, drag: { section, from: signal.from, to: undefined, collapsed } } };
  }
  if (signal.name === "key") {
    if (drag !== undefined) return { state };
    const end = within(limits, signal.to);
    return {
      state: { held: end, drag },
      end,
      ...crossing(isCollapsed(limits, signal.from), isCollapsed(limits, signal.to)),
    };
  }
  if (drag === undefined || drag.section !== section) return { state };
  if (signal.name === "drop") return { state: { held, drag: undefined } };
  if (signal.name === "drag") {
    const to = within(limits, signal.to);
    const collapsed = isCollapsed(limits, signal.to);
    return {
      state: { held, drag: { section, from: drag.from, to, collapsed } },
      resize: to,
      ...crossing(drag.collapsed, collapsed),
    };
  }
  if (signal.name === "release" && drag.to !== undefined) {
    return { state: { held: drag.to, drag: undefined }, end: drag.to };
  }
  return {
    state: { held, drag: undefined },
    ...crossing(drag.collapsed, isCollapsed(limits, drag.from)),
  };
}
