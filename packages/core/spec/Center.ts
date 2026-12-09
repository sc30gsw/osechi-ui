import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["component", "inline"],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

const content = "Content";

export const centerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Center",
      reference,
      fixture: (props) => unbuilt("Center", props, content),
      statuses: layoutStatuses,
    }),
    {
      says: "the root centres its children on both axes with display flex, and inline makes it inline-flex with data-inline",
      about: "prop inline",
      fixture: unbuilt("Center", {}, content),
      assert: ({ root, update }) => {
        expect(computed(root, "display"), "display").toBe("flex");
        expect(computed(root, "align-items"), "align-items").toBe("center");
        expect(computed(root, "justify-content"), "justify-content").toBe("center");
        update({ inline: true });
        expect(computed(root, "display"), "inline display").toBe("inline-flex");
        expect(root.getAttribute("data-inline"), "data-inline").toBe("true");
      },
      status: "holds",
    },
    {
      says: 'component="span" renders the root as that element, a centred inline flex row when inline',
      about: "prop component",
      fixture: unbuilt("Center", { component: "span", inline: true }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("span");
        expect(computed(root, "display"), "display").toBe("inline-flex");
      },
      status: "holds",
    },
  ],
};
