import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const modalMotionStyle = {
  "--layer-enter-delay": "initial",
  "--layer-enter-duration": "200ms",
  "--layer-exit-delay": "initial",
  "--layer-exit-duration": "200ms",
  "--layer-in-opacity": "1",
  "--layer-in-transform": "translateY(0)",
  "--layer-out-opacity": "0",
  "--layer-out-transform": "translateY(-30px)",
  "--layer-timing-function": "var(--osechi-ease-smooth)",
  "--layer-in-transform-origin": "initial",
  "--layer-out-transform-origin": "initial",
  "--layer-transition-property": "opacity, transform",
};

export const modalFixtures = {
  Modal: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, label: true },
    props: { label: "Label", opened: true, withinPortal: false, children: "Content" },
    rendersWith: ["opened"],
    wraps: "ModalRoot",
    keptStyle: modalMotionStyle,
  },
  ModalBody: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ModalRoot",
  },
  ModalCloseButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true },
    props: { icon: "x", children: "Content" },
    carrier: "ModalRoot",
    wraps: "CloseButton",
  },
  ModalContent: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ModalRoot",
  },
  ModalHeader: {
    tag: "header",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ModalRoot",
  },
  ModalOverlay: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ModalRoot",
    wraps: "Overlay",
  },
  ModalRoot: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { opened: true, withinPortal: false, children: "Content" },
    rendersWith: ["opened"],
    standalone: true,
    keptStyle: modalMotionStyle,
  },
  ModalTitle: {
    tag: "h2",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ModalRoot",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof modalFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
