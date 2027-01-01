import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { motion, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const stepper = (props: PropsOf<"Stepper"> = {}) =>
  fixture("Stepper", { defaultActive: 1, ...props }, [
    fixture("Stepper.Step", { label: "Next", description: "Later" }),
    fixture("Stepper.Step", { label: "Next" }),
  ]);

const inactive = stepper({ defaultActive: -1 });
const disabled = fixture("Stepper", { defaultActive: -1 }, [
  fixture("Stepper.Step", { label: "Next", disabled: true }),
]);
const active = stepper({ defaultActive: 0 });
const completed = stepper();

const part = (name: string) => ({ at: { of: "Stepper.Step", part: name } }) as const;
const icon = part("stepIcon");
const step = part("root");
const label = part("stepLabel");
const line = { at: { part: "separator" } } as const;
const hover = { light: "oklch(0.9108 0.0012 286.28)", dark: "oklch(0.3027 0.0058 286.03)" };
const colours = "background-color, border-color, color, transform";

export const stepperLook: LookSpec = [
  looks(inactive, "height", "2.25rem", undefined, icon),
  looks(inactive, "width", "2.25rem", undefined, icon),
  looks(inactive, "font-size", "1rem", undefined, icon),
  looks(inactive, "font-weight", "500", undefined, icon),
  looks(inactive, "border-top-width", "2px", undefined, icon),
  looks(inactive, "border-top-color", "transparent", undefined, icon),
  looks(active, "background-color", "transparent", undefined, icon),
  looks(completed, "border-top-color", "transparent", undefined, icon),
  looks(inactive, "font-size", "1rem", undefined, label),
  looks(inactive, "font-weight", "500", undefined, label),
  looks(inactive, "font-size", "0.875rem", undefined, part("stepDescription")),
  looks(inactive, "height", "2px", undefined, line),
  looks(inactive, "transition-property", colours, undefined, icon),
  looks(inactive, "transition-timing-function", motion.smooth, undefined, icon),
  looks(inactive, "transition-property", "transform", undefined, step),
  looks(inactive, "transition-duration", motion.press, undefined, step),
  looks(inactive, "cursor", "pointer", undefined, step),
  looks(stepper({ active: 0 }), "cursor", "default", undefined, step),
  looks(inactive, "transform", statuses.pressedScale, undefined, { ...step, state: "pressed" }),
  looks(active, "transform", "scale(0.94)", undefined, { ...icon, state: "pressed" }),
  looks(stepper({ active: 0 }), "transform", "none", undefined, { ...step, state: "pressed" }),
  looks(disabled, "pointer-events", "auto", undefined, step),
  looks(disabled, "transform", "none", undefined, { ...step, state: "pressed" }),
  ...[icon, step].map((at) =>
    looks(inactive, "transition-property", "none", undefined, {
      ...at,
      media: { reducedMotion: true },
    }),
  ),
  ...schemes.flatMap((scheme) => {
    const { accent, border, foreground, neutral } = visualReference[scheme];
    return [
      looks(inactive, "background-color", neutral, undefined, { ...icon, scheme }),
      looks(inactive, "color", foreground, undefined, { ...icon, scheme }),
      looks(inactive, "color", foreground, undefined, { ...label, scheme }),
      looks(inactive, "background-color", border, undefined, { ...line, scheme }),
      looks(active, "border-top-color", accent, undefined, { ...icon, scheme }),
      looks(completed, "background-color", accent, undefined, { ...icon, scheme }),
      looks(active, "color", foreground, undefined, { ...icon, scheme }),
      ...(["hover", "pressed"] as const).map((state) =>
        looks(inactive, "background-color", hover[scheme], undefined, { ...icon, scheme, state }),
      ),
      ...(["hover", "pressed"] as const).map((state) =>
        looks(disabled, "background-color", neutral, undefined, { ...icon, scheme, state }),
      ),
      looks(inactive, "outline-width", statuses.focusRingWidth, undefined, {
        ...step,
        scheme,
        state: "focus-visible",
      }),
      looks(inactive, "outline-color", accent, undefined, {
        ...step,
        scheme,
        state: "focus-visible",
      }),
    ];
  }),
];
