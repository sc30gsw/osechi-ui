import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const toggle = (props: Partial<PropsOf<"ColorSchemeToggle">> = {}) => ({
  ...fixture("ColorSchemeToggle", { "aria-label": "Dark mode", ...props }),
  provider: { props: {} },
});

export const colorSchemeToggleLook: LookSpec = [
  looks(toggle(), "width", "2.5rem"),
  looks(toggle(), "height", "2.5rem"),
  looks(toggle({ size: "lg" }), "width", "3rem"),
  looks(toggle(), "border-top-left-radius", "1.5rem"),
  looks(toggle({ disabled: true }), "opacity", statuses.disabledOpacity),
  ...schemes.map((scheme) =>
    looks(toggle(), "background-color", visualReference[scheme].accent, undefined, { scheme }),
  ),
];
