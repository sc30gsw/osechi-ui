import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const mentions = (props: Record<string, unknown> = {}) =>
  fixture("Mentions", { "aria-label": "Comment", ...props });

const box = { part: "input" };
const text = { part: "field" };
const mention = { part: "highlight" };

const written = fixture(
  "Mentions",
  { "aria-label": "Comment", defaultValue: "Hey @[Walter White](walter)" },
  [fixture("Mentions.Mention", {})],
);

export const mentionsLook: LookSpec = [
  ...schemes.map((scheme) =>
    looks(mentions(), "background-color", visualReference[scheme].surface, undefined, {
      at: box,
      scheme,
    }),
  ),
  looks(mentions({ singleLine: true }), "height", "40px", undefined, { at: box }),
  looks(mentions({ singleLine: true }), "height", "36px", undefined, {
    at: box,
    media: { width: "md" },
  }),
  looks(mentions(), "color", "rgba(0, 0, 0, 0)", undefined, { at: text }),
  looks(mentions({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at: box }),
  looks(mentions({ error: "Required" }), "outline-width", "1px", undefined, { at: box }),
  looks(written, "border-top-left-radius", "4px", undefined, { at: mention }),
];
