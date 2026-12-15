import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: ["children", "initialDirection", "detectDirection"],
  parts: [],
  variables: [],
  exports: ["DirectionProvider", "createDirection"],
  factory: false,
  polymorphic: false,
} as const satisfies Reference;

const content = () => [fixture("Box", {}, "Content")];

export const directionProviderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "the library exports DirectionProvider",
      about: "export DirectionProvider",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.DirectionProvider, "DirectionProvider").toBe("function");
      },
      status: "holds",
    },
    {
      says: "the library exports createDirection",
      about: "export createDirection",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.createDirection, "createDirection").toBe("function");
      },
      status: "holds",
    },
    {
      says: "a DirectionProvider renders its children as they are, with no element of its own",
      about: "prop children",
      fixture: fixture("DirectionProvider", {}, content()),
      assert: ({ root, container }) => {
        expect(root.textContent, "the root's text").toBe("Content");
        expect(container.firstElementChild, "the first element in the container").toBe(root);
        expect(container.childElementCount, "the elements in the container").toBe(1);
      },
      status: "holds",
    },
    {
      says: "a DirectionProvider given initialDirection writes no dir on <html> when it mounts",
      about: "prop initialDirection",
      fixture: fixture("DirectionProvider", { initialDirection: "rtl" }, content()),
      assert: ({ root }) => {
        expect(root.ownerDocument.documentElement.hasAttribute("dir"), "dir on <html>").toBe(false);
        expect(getComputedStyle(root).direction, "the children's direction").toBe("ltr");
      },
      status: "holds",
    },
    {
      says: "a DirectionProvider that does not detect the direction writes no dir on <html> when it mounts",
      about: "prop detectDirection",
      fixture: fixture(
        "DirectionProvider",
        { detectDirection: false, initialDirection: "rtl" },
        content(),
      ),
      assert: ({ root }) => {
        expect(root.ownerDocument.documentElement.hasAttribute("dir"), "dir on <html>").toBe(false);
      },
      status: "holds",
    },
  ],
};
