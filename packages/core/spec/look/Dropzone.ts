import { dropzone } from "#/spec/dropzone-actions.ts";
import { looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import {
  accordionReference,
  motion,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const resting = dropzone();
const disabled = dropzone({ disabled: true });
const loading = dropzone({ loading: true });
const content = { at: { part: "inner" } } as const;
const pressed = { state: "pressed" } as const;
const focused = { state: "focus-visible" } as const;

export const dropzoneLook: LookSpec = [
  looks(resting, "border-top-width", "1px"),
  looks(resting, "border-top-left-radius", "24px"),
  looks(resting, "padding-top", "16px"),
  looks(resting, "cursor", "pointer"),
  looks(dropzone({ activateOnClick: false }), "cursor", "default"),
  looks(loading, "cursor", "default"),
  looks(loading, "opacity", "0", undefined, content),
  looks(disabled, "cursor", "not-allowed"),
  looks(disabled, "box-shadow", "none"),
  looks(dropzone({ disabled: true, enablePointerEvents: true }), "transform", "none", undefined, {
    ...content,
    ...pressed,
  }),
  looks(dropzone({ enablePointerEvents: true }), "transform", statuses.pressedScale, undefined, {
    ...content,
    ...pressed,
  }),
  looks(resting, "border-top-color", "transparent"),
  looks(resting, "transition-property", "background-color, border-color"),
  looks(resting, "transition-duration", motion.colour),
  looks(resting, "transition-timing-function", motion.smooth),
  looks(resting, "transition-property", "none", undefined, { media: { reducedMotion: true } }),
  looks(resting, "transition-property", "opacity, transform", undefined, content),
  looks(resting, "transition-duration", `${motion.colour}, ${motion.press}`, undefined, content),
  looks(resting, "transition-property", "none", undefined, {
    ...content,
    media: { reducedMotion: true },
  }),
  looks(resting, "outline-style", "none"),
  looks(resting, "outline-style", "solid", undefined, focused),
  looks(resting, "outline-width", statuses.focusRingWidth, undefined, focused),
  looks(resting, "outline-offset", statuses.focusRingOffset, undefined, focused),
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    return [
      looks(resting, "background-color", tokens.surface, undefined, { scheme }),
      looks(resting, "box-shadow", tokens.surfaceShadow, undefined, { scheme }),
      looks(disabled, "background-color", tokens.surface, undefined, { scheme, state: "hover" }),
      looks(disabled, "color", tokens.muted, undefined, { scheme }),
      looks(resting, "background-color", accordionReference.surfaceSecondary[scheme], undefined, {
        scheme,
        ...pressed,
      }),
      looks(resting, "color", tokens.foreground, undefined, { scheme }),
      looks(resting, "background-color", accordionReference.surfaceSecondary[scheme], undefined, {
        scheme,
        state: "hover",
      }),
    ];
  }),
];
