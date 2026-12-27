import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const shown = (props: PropsOf<"Editable"> = {}) =>
  fixture("Editable", { defaultValue: "Tea", ...props }, [
    fixture("Editable.Preview", {}),
    fixture("Editable.Input", {}),
    fixture("Editable.EditTrigger", {}, "Edit"),
  ]);
const tabbed = shown({ activationMode: "click" });
const edited = shown({ defaultEditing: true, submitMode: "none" });
const inLines = fixture("Editable", { defaultEditing: true, multiline: true, submitMode: "none" }, [
  fixture("Editable.Textarea", {}),
]);

const preview = { of: "Editable.Preview", part: "root" } as const;
const input = { of: "Editable.Input", part: "root" } as const;
const textarea = { of: "Editable.Textarea", part: "root" } as const;
const trigger = { of: "Editable.EditTrigger", part: "root" } as const;

const ring = (fixtureShown: typeof edited, at: typeof preview | typeof input | typeof trigger) => {
  const focused = { at, state: "focus-visible" } as const;
  return [
    looks(fixtureShown, "outline-width", statuses.focusRingWidth, undefined, focused),
    looks(fixtureShown, "outline-offset", statuses.focusRingOffset, undefined, focused),
    ...schemes.map((scheme) =>
      looks(fixtureShown, "outline-color", visualReference[scheme].accent, undefined, {
        ...focused,
        scheme,
      }),
    ),
  ];
};

export const editableLook: LookSpec = [
  looks(shown(), "column-gap", "0.5rem"),
  looks(shown(), "padding-inline-start", "0.375rem", undefined, { at: preview }),
  looks(shown(), "height", "1.5rem", undefined, { at: preview }),
  looks(shown(), "cursor", "text", undefined, { at: preview }),
  looks(shown(), "white-space", "pre-wrap", undefined, { at: preview }),
  looks(shown({ readOnly: true }), "cursor", "default", undefined, { at: preview }),
  looks(shown({ disabled: true }), "cursor", "not-allowed", undefined, { at: preview }),
  looks(shown({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at: preview }),
  looks(edited, "padding-inline-start", "0.375rem", undefined, { at: input }),
  looks(edited, "border-top-width", "0px", undefined, { at: input }),
  looks(inLines, "padding-inline-start", "0.375rem", undefined, { at: textarea }),
  looks(shown(), "height", "1.5rem", undefined, { at: trigger }),
  looks(shown(), "cursor", "pointer", undefined, { at: trigger }),
  looks(shown({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at: trigger }),
  ...ring(tabbed, preview),
  ...ring(tabbed, trigger),
  ...ring(edited, input),
  ...schemes.flatMap((scheme) => [
    looks(
      shown({ defaultValue: "", placeholder: "No name" }),
      "color",
      `color-mix(in oklab, ${visualReference[scheme].foreground} 75%, transparent)`,
      undefined,
      { at: preview, scheme },
    ),
  ]),
];
