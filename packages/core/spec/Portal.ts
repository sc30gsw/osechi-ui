import { expect, vi } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: ["target", "reuseTargetNode", "class", "style", "id", "ref", "children", "withinPortal"],
  parts: [],
  variables: [],
  exports: ["Portal", "OptionalPortal"],
  factory: false,
} as const satisfies Reference;

const ref = vi.fn();

const shared = "[data-osechi-shared-portal-node]";
const own = `[data-portal]:not(${shared})`;

const portalsIn = (root: HTMLElement, selector: string) =>
  root.ownerDocument.querySelectorAll<HTMLElement>(selector);

export const portalSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "the library exports Portal",
      about: "export Portal",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.Portal, "Portal").toBe("function");
      },
      status: "holds",
    },
    {
      says: "the library exports OptionalPortal",
      about: "export OptionalPortal",
      fixture: fixture("Box", {}, "Content"),
      assert: ({ exports }) => {
        expect(typeof exports.OptionalPortal, "OptionalPortal").toBe("function");
      },
      status: "holds",
    },
    {
      says: "a Portal renders its children in a node of the body marked data-portal, not where it stands",
      about: "prop children",
      fixture: fixture("Box", {}, [fixture("Portal", {}, "Content")]),
      assert: ({ root }) => {
        expect(root.textContent, "where the Portal stands").toBe("");
        const node = portalsIn(root, "[data-portal]")[0];
        expect(node?.textContent, "the node").toBe("Content");
        expect(node?.parentElement, "its parent").toBe(root.ownerDocument.body);
        expect(node?.getAttribute("data-portal"), "data-portal").toBe("true");
      },
      status: "holds",
    },
    {
      says: "a Portal given a selector as target renders its children in the first element that matches, and in a node of the body when none does",
      about: "prop target",
      fixture: fixture("Box", { id: "portal-target" }, [
        fixture("Portal", { target: "#portal-target" }, "Matched"),
        fixture("Portal", { target: "#no-such-element" }, "Fallen back"),
      ]),
      assert: ({ root }) => {
        expect(root.textContent, "the matching element").toBe("Matched");
        const fallen = [...portalsIn(root, "[data-portal]")].find(
          (node) => node.textContent === "Fallen back",
        );
        expect(fallen?.parentElement, "the fallback node's parent").toBe(root.ownerDocument.body);
      },
      status: "holds",
    },
    {
      says: "Portals share one node of the body marked data-osechi-shared-portal-node unless reuseTargetNode is false",
      about: "prop reuseTargetNode",
      fixture: fixture("Box", {}, [
        fixture("Portal", {}, "First"),
        fixture("Portal", {}, "Second"),
        fixture("Portal", { reuseTargetNode: false }, "Own"),
      ]),
      assert: ({ root }) => {
        const nodes = portalsIn(root, shared);
        expect(nodes.length, "shared nodes").toBe(1);
        expect(nodes[0]?.textContent, "the shared node").toBe("FirstSecond");
        expect(portalsIn(root, own).length, "nodes of a portal's own").toBe(1);
        expect(portalsIn(root, own)[0]?.textContent, "the own node").toBe("Own");
      },
      status: "holds",
    },
    {
      says: "a Portal writes its class, split at its spaces, on the node it creates",
      about: "prop class",
      fixture: fixture("Box", {}, [
        fixture("Portal", { reuseTargetNode: false, class: "one  two", id: "made" }, "Content"),
      ]),
      assert: ({ root }) => {
        expect([...(portalsIn(root, "#made")[0]?.classList ?? [])], "classList").toEqual([
          "one",
          "two",
        ]);
      },
      status: "holds",
    },
    {
      says: "a Portal writes its id on the node it creates",
      about: "prop id",
      fixture: fixture("Box", {}, [
        fixture("Portal", { reuseTargetNode: false, id: "made" }, "Content"),
      ]),
      assert: ({ root }) => {
        const node = portalsIn(root, "#made")[0];
        expect(node?.id, "id").toBe("made");
        expect(node?.getAttribute("data-portal"), "data-portal").toBe("true");
      },
      status: "holds",
    },
    {
      says: "a Portal writes a style given as an object on the node it creates",
      about: "prop style",
      fixture: fixture("Box", {}, [
        fixture(
          "Portal",
          { reuseTargetNode: false, style: { color: "red" }, id: "objected" },
          "Content",
        ),
      ]),
      assert: ({ root }) => {
        expect(portalsIn(root, "#objected")[0]?.style.color, "style").toBe("red");
      },
      status: "holds",
    },
    {
      says: "a Portal writes a style given as a string on the node it creates",
      about: "prop style",
      fixture: fixture("Box", {}, [
        fixture("Portal", { reuseTargetNode: false, style: "color: blue", id: "styled" }, "x"),
      ]),
      assert: ({ root }) => {
        expect(portalsIn(root, "#styled")[0]?.style.color, "style").toBe("blue");
      },
      status: "holds",
    },
    {
      says: "a Portal gives the node its children are rendered in to ref",
      about: "prop ref",
      fixture: fixture("Box", {}, [fixture("Portal", { ref, reuseTargetNode: false }, "Content")]),
      assert: ({ root }) => {
        const node = portalsIn(root, own)[0];
        expect(node?.textContent, "the node").toBe("Content");
        expect(ref.mock.calls.at(-1)?.[0], "what ref was given").toBe(node);
      },
      status: "holds",
    },
    {
      says: "an OptionalPortal renders its children in a Portal, and in place when withinPortal is false",
      about: "prop withinPortal",
      fixture: fixture("Box", {}, [
        fixture("OptionalPortal", {}, "Portaled"),
        fixture("OptionalPortal", { withinPortal: false }, "In place"),
      ]),
      assert: ({ root }) => {
        expect(root.textContent, "in place").toBe("In place");
        expect(portalsIn(root, shared)[0]?.textContent, "portaled").toBe("Portaled");
      },
      status: "holds",
    },
  ],
};
