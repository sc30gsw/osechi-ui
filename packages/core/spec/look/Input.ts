import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses } from "#/spec/look/reference.ts";

const input = (props: PropsOf<"Input"> = {}) =>
  fixture("Input", { "aria-label": "Field", ...props });

const wrapper = (props: PropsOf<"InputWrapper">) =>
  fixture("InputWrapper", props, [fixture("Input")]);

const success = {
  light: "oklch(0.437 0.0759 188.22)",
  dark: "oklch(0.855 0.138 181.07)",
} as const;

const successBorders = schemes.flatMap((scheme) => [
  ...(["default", "filled"] as const).map((variant) =>
    looks(input({ success: true, variant }), "border-top-color", success[scheme], undefined, {
      at: { part: "input" },
      scheme,
    }),
  ),
  looks(input({ success: true }), "border-top-color", success[scheme], undefined, {
    at: { part: "input" },
    scheme,
    state: "focus-visible",
  }),
]);

export const inputLook: LookSpec = [
  looks(input(), "border-top-width", "1px", undefined, { at: { part: "input" } }),
  looks(input({ variant: "unstyled" }), "background-color", "transparent", undefined, {
    at: { part: "input" },
  }),
  looks(input({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, {
    at: { part: "input" },
  }),
  looks(input({ error: true }), "border-top-width", "2px", undefined, { at: { part: "input" } }),
  ...successBorders,
  ...(["date", "datetime-local", "month", "time", "week"] as const).map((type) =>
    looks(input({ type }), "outline-style", "solid", undefined, {
      at: { part: "input" },
      state: "focus-visible",
    }),
  ),
  looks(input({ pointer: true }), "cursor", "pointer", undefined, { at: { part: "input" } }),
  looks(wrapper({ label: "Mail" }), "font-size", "14px", undefined, {
    at: { of: "Input.Label", part: "root" },
  }),
  looks(wrapper({ label: "Mail" }), "font-weight", "500", undefined, {
    at: { of: "Input.Label", part: "root" },
  }),
  looks(wrapper({ description: "Helps" }), "font-size", "12px", undefined, {
    at: { of: "Input.Description", part: "root" },
  }),
  looks(wrapper({ error: "Wrong" }), "font-size", "12px", undefined, {
    at: { of: "Input.Error", part: "root" },
  }),
  looks(wrapper({ success: "Fine" }), "font-size", "12px", undefined, {
    at: { of: "Input.Success", part: "root" },
  }),
];
