import * as stylex from "@stylexjs/stylex";
import { type CompiledPart, compiledClass } from "#/src/part-sources.ts";

const motions = stylex.create({
  panel: {
    boxSizing: "border-box",
    height: {
      default: "var(--panel-motion-height)",
      ':not([data-orientation="horizontal"]):is([data-starting-style], [data-ending-style])': 0,
    },
    opacity: {
      default: 1,
      ":not([data-fixed-opacity]):is(:not([data-open]), [data-starting-style])": 0,
    },
    overflow: { default: null, "[data-moving]": "clip" },
    transitionDuration: {
      default: "var(--panel-motion-duration)",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionProperty: {
      default: "height, opacity",
      '[data-orientation="horizontal"]': "width, opacity",
      "[data-fixed-opacity]": "height",
      '[data-fixed-opacity][data-orientation="horizontal"]': "width",
    },
    transitionTimingFunction: "var(--panel-motion-timing-function)",
    width: {
      default: null,
      '[data-orientation="horizontal"]': "var(--panel-motion-width)",
      '[data-orientation="horizontal"]:is([data-starting-style], [data-ending-style])': 0,
    },
  },
  Collapse: {
    "--collapse-transition-duration": "200ms",
    "--collapse-transition-timing-function": "ease",
    "--panel-motion-duration": "var(--collapse-transition-duration)",
    "--panel-motion-height": "var(--collapsible-panel-height)",
    "--panel-motion-timing-function": "var(--collapse-transition-timing-function)",
    "--panel-motion-width": "var(--collapsible-panel-width)",
  },
  AccordionPanel: {
    "--panel-motion-duration": "var(--accordion-transition-duration, 200ms)",
    "--panel-motion-height": "var(--accordion-panel-height)",
    "--panel-motion-timing-function": "ease",
  },
});

export type MovingPanel = Exclude<keyof typeof motions, "panel">;

const compiled: Readonly<Record<keyof typeof motions, CompiledPart>> = motions;

export function panelMotionClass(panel: MovingPanel): string {
  return `${compiledClass(compiled.panel)} ${compiledClass(compiled[panel])}`;
}
