import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, Props } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const rows = (action: Props = {}) =>
  unbuilt("SwipeActions", { rowDescription: "Arrows show the actions" }, [
    unbuilt("SwipeActions.Row", { value: "ann" }, [
      unbuilt("SwipeActions.Content", {}, "Ann"),
      unbuilt("SwipeActions.Actions", { side: "end" }, [
        unbuilt("SwipeActions.Action", { label: "Delete", ...action }),
      ]),
    ]),
  ]);

const row = { at: { of: "SwipeActionsRow", part: "root" } } as const;
const content = { at: { of: "SwipeActionsContent", part: "root" } } as const;
const action = { at: { of: "SwipeActionsAction", part: "root" } } as const;
const label = { at: { of: "SwipeActionsAction", part: "label" } } as const;
const reduced = { media: { reducedMotion: true } } as const;

export const swipeActionsLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const { surface, accent, accentForeground } = visualReference[scheme];
    return [
      looks(rows(), "background-color", surface, undefined, { ...content, scheme }),
      looks(rows(), "background-color", accent, undefined, { ...action, scheme }),
      looks(rows(), "color", accentForeground, undefined, { ...action, scheme }),
    ];
  }),
  looks(rows(), "height", "2.75rem", undefined, action),
  looks(rows(), "font-size", "0.875rem", undefined, action),
  looks(rows(), "font-weight", "500", undefined, action),
  looks(rows(), "transition-duration", "250ms", undefined, row),
  looks(rows(), "transition-duration", "250ms", undefined, content),
  looks(rows(), "transition-duration", "100ms", undefined, label),
  looks(rows(), "transition-property", "none", undefined, { ...row, ...reduced }),
  looks(rows(), "transition-property", "none", undefined, { ...content, ...reduced }),
  looks(rows(), "transition-property", "none", undefined, { ...label, ...reduced }),
];
