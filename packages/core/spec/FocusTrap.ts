import { expect, vi } from "vite-plus/test";
import { button, fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: ["children", "active", "innerRef"],
  parts: [],
  variables: [],
  exports: [],
  factory: false,
} as const satisfies Reference;

const innerRef = vi.fn();

const trapped = (props: { active?: boolean; innerRef?: (element: HTMLElement) => void } = {}) =>
  fixture("FocusTrap", props, [fixture("Box", {}, [button()])]);

export const focusTrapSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "a FocusTrap renders its child element as it is, with no element of its own",
      about: "prop children",
      fixture: trapped(),
      assert: ({ root, container }) => {
        expect(root.tagName, "the root element").toBe("DIV");
        expect(container.firstElementChild, "the first element in the container").toBe(root);
      },
      status: "holds",
    },
    {
      says: "an active FocusTrap moves focus into its element",
      about: "prop active",
      fixture: trapped(),
      assert: async ({ root }) => {
        await vi.waitFor(() =>
          expect(root.contains(document.activeElement), "focus is inside").toBe(true),
        );
      },
      status: "holds",
    },
    {
      says: "a FocusTrap with active false leaves focus where it is",
      about: "prop active",
      fixture: trapped({ active: false }),
      assert: async ({ root }) => {
        await new Promise((resolve) => setTimeout(resolve, 0));
        await new Promise((resolve) => requestAnimationFrame(resolve));
        await new Promise((resolve) => requestAnimationFrame(resolve));
        expect(root.contains(document.activeElement), "focus is inside").toBe(false);
      },
      status: "holds",
    },
    {
      says: "a FocusTrap gives the element it holds focus in to innerRef",
      about: "prop innerRef",
      fixture: trapped({ innerRef }),
      assert: async ({ root }) => {
        await vi.waitFor(() =>
          expect(innerRef.mock.calls.at(-1)?.[0], "what innerRef got").toBe(root),
        );
      },
      status: "holds",
    },
  ],
};
