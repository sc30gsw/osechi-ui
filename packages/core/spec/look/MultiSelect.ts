import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const multiSelect = (props: Record<string, unknown> = {}) =>
  fixture("MultiSelect", { "aria-label": "Cities", data: ["Tokyo", "Osaka"], ...props });

const chosen = (props: Record<string, unknown> = {}) =>
  multiSelect({ defaultValue: ["Tokyo"], ...props });

const opened = (props: Record<string, unknown> = {}) =>
  chosen({ defaultDropdownOpened: true, comboboxProps: { withinPortal: false }, ...props });

const at = { part: "input" };
const pill = { part: "pill" };
const option = { of: "ComboboxOption", part: "root" } as const;

export const multiSelectLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(multiSelect(), "background-color", visualReference[scheme].surface, undefined, {
      at,
      scheme,
    }),
    looks(chosen(), "background-color", visualReference[scheme].neutral, undefined, {
      at: pill,
      scheme,
    }),
    looks(opened(), "background-color", visualReference[scheme].surface, undefined, {
      at: { of: "ComboboxDropdown", part: "root" },
      scheme,
    }),
  ]),
  looks(multiSelect(), "height", "40px", undefined, { at }),
  looks(chosen(), "height", "40px", undefined, { at }),
  looks(chosen(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(chosen(), "cursor", "pointer", undefined, { at }),
  looks(chosen({ searchable: true }), "cursor", "text", undefined, { at }),
  looks(multiSelect({ error: "Pick one" }), "outline-width", "1px", undefined, { at }),
  looks(multiSelect({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(opened(), "height", "36px", undefined, { at: option }),
];
