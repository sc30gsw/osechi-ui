import { expect } from "vite-plus/test";
import { fixture, modal, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: [
    "zIndex",
    "withOverlay",
    "withCloseButton",
    "closeButtonProps",
    "keepMounted",
    "keepMountedMode",
    "stackId",
  ],
  parts: [],
  variables: ["--mb-z-index"],
  exports: [],
} as const satisfies Reference;

const closed = (props: Record<string, unknown>) =>
  fixture("Modal", { label: "Dialog", opened: false, ...props }, "Body");

export const modalSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      says: "a Modal whose stackId names no Modal.Stack draws its overlay as a lone Modal does",
      about: "prop stackId",
      fixture: fixture("Modal", { label: "Dialog", opened: true, stackId: "settings" }, "Body"),
      assert: ({ at }) => {
        expect(
          getComputedStyle(at({ part: "overlay" })).backgroundColor,
          "the overlay's background",
        ).not.toBe("rgba(0, 0, 0, 0)");
      },
      status: "holds",
    },
    {
      says: "an open Modal draws its overlay, and withOverlay={false} draws none",
      about: "prop withOverlay",
      fixture: modal(),
      assert: ({ all, update }) => {
        expect(all({ part: "overlay" }), "overlays by default").toHaveLength(1);
        update({ withOverlay: false });
        expect(all({ part: "overlay" }), "overlays with withOverlay false").toHaveLength(0);
      },
      status: "holds",
    },
    {
      says: "an open Modal has a Close button in its header, and withCloseButton={false} has none",
      about: "prop withCloseButton",
      fixture: modal(),
      assert: ({ all, at, update }) => {
        expect(all({ part: "close" }), "close buttons by default").toHaveLength(1);
        expect(at({ part: "close" }).closest("header"), "the header holds it").toBe(
          at({ part: "header" }),
        );
        update({ withCloseButton: false });
        expect(all({ part: "close" }), "close buttons with withCloseButton false").toHaveLength(0);
        expect(all({ part: "title" }), "the heading stays").toHaveLength(1);
      },
      status: "holds",
    },
    {
      says: "closeButtonProps reach the Close button, which keeps its type",
      about: "prop closeButtonProps",
      fixture: fixture(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          closeButtonProps: { "aria-label": "Dismiss", "data-test-id": "dismiss" },
        },
        "Body",
      ),
      assert: ({ at }) => {
        const close = at({ part: "close" });
        expect(close.getAttribute("aria-label"), "its label").toBe("Dismiss");
        expect(close.dataset.testId, "its attribute").toBe("dismiss");
        expect(close.getAttribute("type"), "its type").toBe("button");
      },
      status: "holds",
    },
    {
      says: "a closed Modal mounts no header and no body, and keepMounted keeps both",
      about: "prop keepMounted",
      fixture: closed({}),
      assert: ({ all, update }) => {
        expect(all({ part: "header" }), "headers while closed").toHaveLength(0);
        expect(all({ part: "body" }), "bodies while closed").toHaveLength(0);
        update({ keepMounted: true });
        expect(all({ part: "header" }), "headers while closed and kept").toHaveLength(1);
        expect(all({ part: "body" }), "bodies while closed and kept").toHaveLength(1);
      },
      status: "holds",
    },
    {
      says: 'a kept closed Modal with keepMountedMode="display-none" writes display: none on its root, and "activity" does not',
      about: "prop keepMountedMode",
      fixture: closed({ keepMounted: true }),
      assert: ({ root, update }) => {
        expect(root.style.display, "display with the default mode").toBe("");
        update({ keepMountedMode: "display-none" });
        expect(root.style.display, "display with display-none").toBe("none");
      },
      status: "holds",
    },
    {
      says: "zIndex={0} sets --mb-z-index to 0 on the Modal's root",
      about: "prop zIndex",
      fixture: modal({ zIndex: 0 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--mb-z-index"), "--mb-z-index").toBe("0");
      },
      status: { until: "Modal 8", fails: "--mb-z-index: expected '' to be '0'" },
      decision: "Q173",
    },
    {
      says: "with no zIndex, --mb-z-index is set to the default layer",
      about: "variable --mb-z-index",
      fixture: modal(),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--mb-z-index"), "--mb-z-index").not.toBe(
          "",
        );
      },
      status: { until: "Modal 8", fails: "--mb-z-index: expected '' not to be ''" },
      decision: "Q173",
    },
    {
      says: "attributes add to the root and to the parts they name, and change no attribute the Modal gives them",
      about: "shared attributes",
      fixture: fixture(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          attributes: {
            root: { "data-test-id": "root" },
            content: { "aria-labelledby": "elsewhere" },
            title: { id: "elsewhere" },
            close: { type: "submit", "data-test-id": "close" },
          },
        },
        "Body",
      ),
      assert: ({ root, at }) => {
        const heading = at({ part: "title" });
        const close = at({ part: "close" });
        expect(root.dataset.testId, "the root's attribute").toBe("root");
        expect(close.dataset.testId, "the close part's attribute").toBe("close");
        expect(at({ part: "header" }).hasAttribute("data-test-id"), "a part not named").toBe(false);
        expect(heading.id, "the heading's id").not.toBe("elsewhere");
        expect(at({ part: "content" }).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          heading.id,
        );
        expect(close.getAttribute("type"), "the close part's type").toBe("button");
      },
      status: "holds",
    },
    {
      says: "a prop, or a key of the root's or a part's attributes, whose name is not an attribute name writes nothing, and the others are written",
      about: "shared attributes",
      fixture: unbuilt(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          "a b": 1,
          "data-prop": "prop",
          attributes: {
            root: { "": 0, "data-root": "root" },
            close: { "a=b": 1, "data-close": "close" },
          },
        },
        "Body",
      ),
      assert: ({ root, at }) => {
        expect(root.dataset.prop, "the prop with an attribute name").toBe("prop");
        expect(root.dataset.root, "the root's attribute name").toBe("root");
        expect(at({ part: "close" }).dataset.close, "the close part's attribute name").toBe(
          "close",
        );
      },
      status: "holds",
    },
  ],
};
