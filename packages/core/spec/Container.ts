import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["size", "fluid", "strategy"],
  parts: ["root"],
  variables: ["--container-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const content = "Content";

export const containerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Container",
      reference,
      fixture: (props) => unbuilt("Container", props, content),
      statuses: layoutStatuses,
    }),
    {
      says: 'size="xs" gives --container-size the xs step and makes it the root\'s max-width, and a length is taken as it is',
      about: "variable --container-size",
      fixture: unbuilt("Container", { size: "xs" }, content),
      assert: ({ root, update }) => {
        const xs = computed(root, "max-width");
        expect(computed(root, "--container-size"), "--container-size").not.toBe("");
        update({ size: "md" });
        expect(computed(root, "max-width"), "xs against md").not.toBe(xs);
        update({ size: "12.5rem" });
        expect(computed(root, "max-width"), "a length").toBe("200px");
      },
      status: "holds",
    },
    {
      says: "size given a number of pixels sets that width in rem",
      about: "prop size",
      fixture: unbuilt("Container", { size: 200 }, content),
      assert: ({ root }) => {
        expect(computed(root, "max-width"), "max-width").toBe("200px");
      },
      status: "holds",
    },
    {
      says: "fluid writes data-fluid and takes the whole width, whatever size says",
      about: "prop fluid",
      fixture: unbuilt("Container", { fluid: true, size: "xs" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-fluid"), "data-fluid").toBe("true");
        expect(root.getBoundingClientRect().width, "width").toBe(
          root.parentElement?.getBoundingClientRect().width,
        );
      },
      status: "holds",
    },
    {
      says: 'strategy="grid" writes data-strategy="grid" and lays the root out as a grid, block being the default',
      about: "prop strategy",
      fixture: unbuilt("Container", {}, content),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-strategy"), "default strategy").toBe("block");
        update({ strategy: "grid" });
        expect(root.getAttribute("data-strategy"), "data-strategy").toBe("grid");
        expect(computed(root, "display"), "display").toBe("grid");
      },
      status: "holds",
    },
  ],
};
