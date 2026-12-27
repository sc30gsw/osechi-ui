import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import {
  calendarHeaderReference,
  mix,
  motion,
  schemes,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const header = (props: Partial<PropsOf<"CalendarHeader">> = {}) =>
  fixture("CalendarHeader", { label: "March 2026", ...props });

const disabled = header({ previousDisabled: true });
const shownOnly = header({ hasNextLevel: false });

const control = { part: "calendarHeaderControl" } as const;
const level = { part: "calendarHeaderLevel" } as const;

const { controlRadius, controlSide, controlTransition, levelRadius, pressedScale } =
  calendarHeaderReference;

export const calendarHeaderLook: LookSpec = [
  looks(header(), "justify-content", "space-between"),
  looks(header(), "padding-bottom", calendarHeaderReference.paddingBottom),
  looks(header(), "width", controlSide, undefined, { at: control }),
  looks(header(), "height", controlSide, undefined, { at: control }),
  looks(header(), "border-start-start-radius", controlRadius, undefined, { at: control }),
  looks(header(), "transition-property", controlTransition.property, undefined, { at: control }),
  looks(header(), "transition-duration", controlTransition.duration, undefined, { at: control }),
  looks(header(), "transition-timing-function", motion.out, undefined, { at: control }),
  looks(header(), "transition-property", "none", undefined, {
    at: control,
    media: { reducedMotion: true },
  }),
  looks(header(), "transform", pressedScale, undefined, { at: control, state: "pressed" }),
  looks(disabled, "transform", "none", undefined, { at: control, state: "pressed" }),
  looks(disabled, "opacity", statuses.disabledOpacity, undefined, { at: control }),
  looks(disabled, "cursor", "not-allowed", undefined, { at: control }),
  looks(header(), "height", controlSide, undefined, { at: level }),
  looks(header(), "border-start-start-radius", levelRadius, undefined, { at: level }),
  looks(header(), "font-size", calendarHeaderReference.fontSize, undefined, { at: level }),
  looks(header(), "font-weight", calendarHeaderReference.fontWeight, undefined, { at: level }),
  looks(header(), "flex-grow", "1", undefined, { at: level }),
  looks(header(), "justify-content", "center", undefined, { at: level }),
  looks(header(), "cursor", "pointer", undefined, { at: level }),
  looks(shownOnly, "cursor", "default", undefined, { at: level }),
  ...schemes.flatMap((scheme) => {
    const { accent, foreground, neutral, softForeground } = visualReference[scheme];
    const [accentShare, foregroundShare] = softForeground;
    const arrow = mix(accent, accentShare, foreground, foregroundShare);
    const hovered = { scheme, state: "hover" } as const;
    const pressed = { scheme, state: "pressed" } as const;
    const focused = { scheme, state: "focus-visible" } as const;
    return [
      looks(header(), "color", arrow, undefined, { at: control, scheme }),
      looks(header(), "color", foreground, undefined, { at: level, scheme }),
      ...[control, level].flatMap((at) => [
        looks(header(), "background-color", "transparent", undefined, { at, scheme }),
        looks(header(), "background-color", neutral, undefined, { at, ...hovered }),
        looks(header(), "background-color", neutral, undefined, { at, ...pressed }),
        looks(header(), "outline-color", accent, undefined, { at, ...focused }),
        looks(header(), "outline-width", statuses.focusRingWidth, undefined, { at, ...focused }),
        looks(header(), "outline-offset", statuses.focusRingOffset, undefined, { at, ...focused }),
      ]),
      looks(disabled, "background-color", "transparent", undefined, { at: control, ...hovered }),
      looks(shownOnly, "background-color", "transparent", undefined, { at: level, ...hovered }),
      looks(shownOnly, "background-color", "transparent", undefined, { at: level, ...pressed }),
      looks(disabled, "background-color", "transparent", undefined, { at: control, ...pressed }),
    ];
  }),
];
