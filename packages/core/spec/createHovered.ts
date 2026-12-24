import { expect } from "vite-plus/test";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createHovered"],
} as const satisfies Reference;

const list = fixture("Box", {}, "List");

function hoveredIn({ exports, inside, update }: Rendered) {
  const { createHovered } = exports as unknown as typeof Library;
  const [hovered, { setHovered, resetHovered }] = inside(() => createHovered());
  const after = (run: () => void) => {
    run();
    update({});
    return hovered();
  };
  return { hovered, setHovered, resetHovered, after };
}

export const createHoveredSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createHovered.start.no-item",
      says: "createHovered starts at -1, which is no item",
      about: "export createHovered",
      fixture: list,
      assert: (rendered) => {
        expect(hoveredIn(rendered).hovered(), "at the start").toBe(-1);
      },
      status: "holds",
    },
    {
      id: "createHovered.set.holds-until-reset",
      says: "setHovered holds the index given and resetHovered goes back to -1",
      about: "export createHovered",
      fixture: list,
      assert: (rendered) => {
        const { after, setHovered, resetHovered } = hoveredIn(rendered);
        expect(
          after(() => setHovered(5)),
          "set to 5",
        ).toBe(5);
        expect(
          after(() => setHovered(0)),
          "set to 0",
        ).toBe(0);
        expect(after(resetHovered), "reset").toBe(-1);
      },
      status: "holds",
    },
    {
      id: "createHovered.set.null",
      says: "setHovered takes null and holds it",
      about: "export createHovered",
      fixture: list,
      assert: (rendered) => {
        const { after, setHovered } = hoveredIn(rendered);
        expect(
          after(() => setHovered(null)),
          "set to null",
        ).toBe(null);
      },
      status: "holds",
    },
    {
      id: "createHovered.set.from-the-held-one",
      says: "setHovered takes a function of the index it holds, and two in a row both count",
      about: "export createHovered",
      fixture: list,
      assert: (rendered) => {
        const { after, setHovered } = hoveredIn(rendered);
        const next = (index: number | null) => (index ?? 0) + 1;
        expect(
          after(() => {
            setHovered(next);
            setHovered(next);
          }),
          "two steps from -1",
        ).toBe(1);
      },
      status: "holds",
    },
  ],
};
