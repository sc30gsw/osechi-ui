import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, Props } from "#/spec/format.ts";
import { motion, schemes, visualReference } from "#/spec/look/reference.ts";

const undoButton = (props: Props = {}) =>
  unbuilt(
    "UndoButton",
    { onAct: () => {}, onUndo: () => {}, undoLabel: "Undo", ...props },
    "Archive",
  );

const text = { at: { part: "text" } } as const;
const reducedMotion = { media: { reducedMotion: true } } as const;

export const undoButtonLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground } = visualReference[scheme];
    return [
      looks(undoButton(), "background-color", accent, undefined, { scheme }),
      looks(undoButton(), "color", accentForeground, undefined, { scheme }),
      looks(undoButton(), "stroke", accentForeground, undefined, { at: { part: "arc" }, scheme }),
    ];
  }),
  looks(undoButton(), "transform", "scale(0.97)", undefined, { state: "pressed" }),
  looks(undoButton(), "height", "2.5rem", undefined, { media: { width: "narrow" } }),
  looks(undoButton(), "opacity", "1", undefined, text),
  looks(undoButton(), "transform", "none", undefined, text),
  looks(undoButton(), "transition-duration", motion.press, undefined, text),
  looks(undoButton(), "transition-timing-function", motion.out, undefined, text),
  looks(undoButton(), "transition-property", "opacity, transform, visibility", undefined, text),
  looks(undoButton(), "transition-property", "none", undefined, { ...text, ...reducedMotion }),
  looks(undoButton(), "opacity", "0.25", undefined, { at: { part: "track" } }),
  looks(undoButton(), "animation-duration", "6s", undefined, { at: { part: "arc" } }),
  looks(undoButton(), "animation-timing-function", "linear", undefined, { at: { part: "arc" } }),
];
