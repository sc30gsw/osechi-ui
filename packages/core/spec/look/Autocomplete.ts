import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const autocomplete = (props: Record<string, unknown> = {}) =>
  fixture("Autocomplete", { "aria-label": "City", data: ["Tokyo", "Osaka"], ...props });

const opened = (props: Record<string, unknown> = {}) =>
  autocomplete({
    defaultDropdownOpened: true,
    comboboxProps: { withinPortal: false },
    ...props,
  });

const at = { part: "input" };
const option = { of: "ComboboxOption", part: "root" } as const;

export const autocompleteLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(autocomplete(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(autocomplete(), "background-color", visualReference[scheme].surface, undefined, {
      at,
      scheme,
    }),
    looks(opened(), "background-color", visualReference[scheme].surface, undefined, {
      at: { of: "ComboboxDropdown", part: "root" },
      scheme,
    }),
  ]),
  looks(autocomplete(), "height", "40px", undefined, { at }),
  looks(autocomplete(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(autocomplete(), "cursor", "text", undefined, { at }),
  looks(autocomplete({ error: "Pick one" }), "outline-width", "1px", undefined, { at }),
  looks(autocomplete({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(opened(), "height", "36px", undefined, { at: option }),
  looks(opened(), "border-top-left-radius", "16px", undefined, { at: option }),
];
