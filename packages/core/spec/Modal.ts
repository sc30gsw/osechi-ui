import { expect } from "vite-plus/test";
import { fixture, modal } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: ["zIndex"],
  parts: [],
  variables: ["--mb-z-index"],
  exports: [],
} as const satisfies Reference;

export const modalSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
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
            root: { "aria-labelledby": "elsewhere", "data-test-id": "root" },
            heading: { id: "elsewhere" },
            close: { type: "button", "data-test-id": "close" },
          },
        },
        "Body",
      ),
      assert: ({ root, at }) => {
        const heading = at({ part: "heading" });
        const close = at({ part: "close" });
        expect(root.dataset.testId, "the root's attribute").toBe("root");
        expect(close.dataset.testId, "the close part's attribute").toBe("close");
        expect(at({ part: "header" }).hasAttribute("data-test-id"), "a part not named").toBe(false);
        expect(heading.id, "the heading's id").not.toBe("elsewhere");
        expect(root.getAttribute("aria-labelledby"), "the root's label").toBe(heading.id);
        expect(close.getAttribute("type"), "the close part's type").toBe("submit");
      },
      status: "holds",
    },
  ],
};
