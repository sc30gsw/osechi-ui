import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const passwordInput = (props: PropsOf<"PasswordInput"> = {}) =>
  fixture("PasswordInput", { "aria-label": "Password", ...props });

const input = { at: { part: "input" } } as const;
const toggle = { at: { part: "visibilityToggle" } } as const;

export const passwordInputLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(passwordInput(), "background-color", visualReference[scheme].surface, undefined, {
      ...input,
      scheme,
    }),
  ),
  looks(passwordInput(), "height", "40px", undefined, input),
  looks(passwordInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, input),
  looks(passwordInput({ error: "Wrong" }), "outline-width", "1px", undefined, input),
  looks(passwordInput({ size: "xs" }), "width", "24px", undefined, toggle),
  looks(passwordInput(), "width", "26px", undefined, toggle),
  looks(passwordInput({ size: "md" }), "width", "28px", undefined, toggle),
  looks(passwordInput({ size: "lg" }), "width", "32px", undefined, toggle),
  looks(passwordInput({ size: "xl" }), "width", "40px", undefined, toggle),
];
