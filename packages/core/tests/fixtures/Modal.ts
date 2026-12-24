import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const modalMotionStyle = {
  "--modal-enter-delay": "initial",
  "--modal-enter-duration": "200ms",
  "--modal-exit-delay": "initial",
  "--modal-exit-duration": "200ms",
  "--modal-in-opacity": "1",
  "--modal-in-transform": "translateY(0)",
  "--modal-out-opacity": "0",
  "--modal-out-transform": "translateY(-30px)",
  "--modal-timing-function": "var(--osechi-ease-smooth)",
  "--modal-in-transform-origin": "initial",
  "--modal-out-transform-origin": "initial",
  "--modal-transition-property": "opacity, transform",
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
