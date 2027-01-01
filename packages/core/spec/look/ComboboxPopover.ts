import { openComboboxPopover } from "#/spec/combobox-popover-reference.ts";
import { looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const option = { of: "ComboboxOption", part: "root" } as const;
const search = { of: "ComboboxSearch", part: "input" } as const;

export const comboboxPopoverLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(openComboboxPopover(), "background-color", visualReference[scheme].surface, undefined, {
      at: { of: "ComboboxDropdown", part: "root" },
      scheme,
    }),
  ),
  looks(openComboboxPopover(), "height", "36px", undefined, { at: option }),
  looks(openComboboxPopover(), "border-top-left-radius", "16px", undefined, { at: option }),
  looks(openComboboxPopover({ searchable: true }), "height", "40px", undefined, { at: search }),
];
