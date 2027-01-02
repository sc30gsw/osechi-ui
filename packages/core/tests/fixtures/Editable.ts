import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const editableFixtures = {
  Editable: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", defaultValue: "Tea" },
    namesAPart: ["aria-label", "aria-labelledby", "aria-describedby"],
    standalone: true,
  },
  EditableArea: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Editable",
  },
  EditableCancelTrigger: {
    outOfAnAgentsReach: "a text that turns into a field",
    tag: "button",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Editable",
    carrierProps: { defaultEditing: true },
  },
  EditableControl: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Editable",
  },
  EditableEditTrigger: {
    outOfAnAgentsReach: "a text that turns into a field",
    tag: "button",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Editable",
  },
  EditableInput: {
    outOfAnAgentsReach: "a text that turns into a field",
    tag: "input",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {},
    carrier: "Editable",
    carrierProps: { defaultEditing: true },
  },
  EditablePreview: {
    outOfAnAgentsReach: "a text that turns into a field",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Editable",
  },
  EditableSubmitTrigger: {
    outOfAnAgentsReach: "a text that turns into a field",
    tag: "button",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Editable",
    carrierProps: { defaultEditing: true },
  },
  EditableTextarea: {
    outOfAnAgentsReach: "a text that turns into a field",
    tag: "textarea",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {},
    carrier: "Editable",
    carrierProps: { defaultEditing: true },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof editableFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
