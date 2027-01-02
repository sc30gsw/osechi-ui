import type { ToolbarContextValue } from "#/src/toolbar-context.ts";

export function createToolbarGroup({ behaviour, orientation, carried }: ToolbarContextValue) {
  return {
    behaviour,
    options: {
      mod: () => ({ orientation: orientation() }),
      carried: carried({ root: "group" }),
    },
    root: { slot: "group", ours: ["data-orientation", "data-slot"] },
  } as const;
}
