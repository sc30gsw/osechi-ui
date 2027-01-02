import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const tagsInput = (props: Record<string, unknown> = {}) =>
  fixture("TagsInput", { "aria-label": "Cities", data: ["Tokyo", "Osaka"], ...props });

const chosen = (props: Record<string, unknown> = {}) =>
  tagsInput({ defaultValue: ["Tokyo"], ...props });

const opened = (props: Record<string, unknown> = {}) =>
  chosen({ defaultDropdownOpened: true, comboboxProps: { withinPortal: false }, ...props });

const at = { part: "input" };
const pill = { part: "pill" };
const option = { of: "ComboboxOption", part: "root" } as const;

export const tagsInputLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(tagsInput(), "background-color", visualReference[scheme].surface, undefined, {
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
  looks(tagsInput(), "height", "40px", undefined, { at }),
  looks(chosen(), "height", "40px", undefined, { at }),
  looks(chosen(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(chosen(), "cursor", "text", undefined, { at }),
  looks(tagsInput({ error: "Pick one" }), "outline-width", "1px", undefined, { at }),
  looks(tagsInput({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(opened(), "height", "36px", undefined, { at: option }),
];
