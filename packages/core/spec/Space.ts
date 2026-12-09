import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["w", "h"],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

export const spaceSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Space",
      reference,
      fixture: (props) => unbuilt("Space", props),
      statuses: layoutStatuses,
    }),
    {
      says: "w sets the root's minimum width, and miw replaces it",
      about: "prop w",
      fixture: unbuilt("Space", { w: "3rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "min-width"), "min-width").toBe("48px");
        update({ miw: "1rem" });
        expect(computed(root, "min-width"), "miw").toBe("16px");
      },
      status: "holds",
    },
    {
      says: "h sets the root's minimum height, and mih replaces it",
      about: "prop h",
      fixture: unbuilt("Space", { h: "3rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "min-height"), "min-height").toBe("48px");
        update({ mih: "1rem" });
        expect(computed(root, "min-height"), "mih").toBe("16px");
      },
      status: "holds",
    },
  ],
};
