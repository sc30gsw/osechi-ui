import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const select = (props: Record<string, unknown> = {}) =>
  fixture("Select", { "aria-label": "City", data: ["Tokyo", "Osaka"], ...props });

const opened = (props: Record<string, unknown> = {}) =>
  select({
    defaultDropdownOpened: true,
    defaultValue: "Tokyo",
    comboboxProps: { withinPortal: false },
    ...props,
  });

const at = { part: "input" };
const option = { of: "ComboboxOption", part: "root" } as const;

export const selectLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(select(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(select(), "background-color", visualReference[scheme].surface, undefined, { at, scheme }),
    looks(opened(), "background-color", visualReference[scheme].surface, undefined, {
      at: { of: "ComboboxDropdown", part: "root" },
      scheme,
    }),
  ]),
  looks(select(), "height", "40px", undefined, { at }),
  looks(select(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(select(), "cursor", "pointer", undefined, { at }),
  looks(select({ searchable: true }), "cursor", "text", undefined, { at }),
  looks(select({ error: "Pick one" }), "outline-width", "1px", undefined, { at }),
  looks(select({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(opened(), "height", "36px", undefined, { at: option }),
  looks(opened(), "border-top-left-radius", "16px", undefined, { at: option }),
];
