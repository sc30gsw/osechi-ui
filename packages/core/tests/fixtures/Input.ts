import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const inputFixtures = {
  Input: {
    outOfAnAgentsReach: "told by its parent",
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: {
      bottomSection: true,
      error: "state",
      leftSection: true,
      rightSection: true,
      success: "state",
    },
    props: {
      error: true,
      success: true,
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    hiddenBy: { success: "error" },
    controlPart: "input",
    stateMarks: [
      {
        props: {
          disabled: true,
          error: "Err",
          multiline: true,
          pointer: true,
          bottomSection: "Below",
        },
        marks: ["data-disabled", "data-error", "data-multiline", "data-pointer"],
      },
      {
        props: { error: undefined, success: "Done", withSuccessStyles: true },
        marks: ["data-success"],
      },
      {
        props: { leftSection: "L", rightSection: "R" },
        marks: ["data-with-left-section", "data-with-right-section"],
      },
    ],
  },
  InputClearButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Clear" },
    standalone: true,
    wraps: "CloseButton",
    keptStyle: { "pointer-events": "all" },
  },
  InputDescription: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputError: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputLabel: {
    tag: "label",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { required: true, children: "Content" },
    standalone: true,
  },
  InputPlaceholder: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputSuccess: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  InputWrapper: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      children: true,
      description: true,
      error: "flag",
      label: true,
      success: "flag",
    },
    props: {
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      withBlockChildren: true,
      children: "Field",
    },
    hiddenBy: { success: "error" },
    rootTakesNoId: true,
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof inputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
