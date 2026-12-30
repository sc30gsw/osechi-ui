import { createSignal, flush } from "solid-js";
import { expect } from "vite-plus/test";
import { commanded, controllerOf } from "#/spec/accordion-controller.ts";
import { fixture } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createAccordion"],
} as const satisfies Reference;

const target = fixture("Box", {}, "Target");

function holding<Multiple extends boolean = false>(
  rendered: Rendered,
  options: Library.AccordionOptions<Multiple> = {},
) {
  const told: unknown[] = [];
  const items = controllerOf<Multiple>(rendered, {
    onChange: (value) => void told.push(value),
    ...options,
  });
  flush();
  return {
    items,
    told: () => told.splice(0),
    run: (command: () => void) => {
      commanded(command);
      return items.value();
    },
  };
}

export const createAccordionSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createAccordion.options.defaults",
      says: "with no options no item is open and one can be at most, and it knows no item before an Accordion shows it",
      about: "export createAccordion",
      fixture: target,
      assert: (rendered) => {
        const { items } = holding(rendered);
        expect(items.multiple, "multiple").toBe(false);
        expect(items.disableCollapse(), "disableCollapse").toBe(false);
        expect(items.value(), "value").toBeNull();
        expect(items.getExpandedItems(), "getExpandedItems").toEqual([]);
        expect(items.getItems(), "getItems").toEqual([]);
        expect(holding(rendered, { multiple: true }).items.value(), "with multiple").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createAccordion.commands.single",
      says: "without multiple, expand opens one item in place of another, toggle and collapse close it, a command that changes nothing tells nothing, and expandAll does nothing",
      about: "export createAccordion",
      fixture: target,
      assert: (rendered) => {
        const { items, told, run } = holding(rendered, { defaultValue: "a" });
        expect(
          run(() => items.expand("a")),
          "open already",
        ).toBe("a");
        expect(
          run(() => items.collapse("b")),
          "closed already",
        ).toBe("a");
        expect(run(items.expandAll), "expandAll").toBe("a");
        expect(told(), "nothing changed").toEqual([]);
        expect(
          run(() => items.expand("b")),
          "expand",
        ).toBe("b");
        expect([items.isExpanded("a"), items.isExpanded("b")], "isExpanded").toEqual([false, true]);
        expect(
          run(() => items.toggle("b")),
          "toggle",
        ).toBeNull();
        expect(
          run(() => items.toggle("c")),
          "toggle again",
        ).toBe("c");
        expect(run(items.collapseAll), "collapseAll").toBeNull();
        expect(told(), "onChange").toEqual(["b", null, "c", null]);
      },
      status: "holds",
    },
    {
      id: "createAccordion.commands.multiple",
      says: "with multiple, the commands of one handler build on each other, and getValue and getExpandedItems tell the result at once; one that changes nothing tells nothing",
      about: "export createAccordion",
      fixture: target,
      assert: (rendered) => {
        const { items, told, run } = holding(rendered, { multiple: true, defaultValue: ["a"] });
        run(() => {
          items.expand("b");
          items.toggle("c");
          items.collapse("a");
          expect(items.getValue(), "getValue").toEqual(["b", "c"]);
          expect(items.getExpandedItems(), "getExpandedItems").toEqual(["b", "c"]);
        });
        expect(items.value(), "value").toEqual(["b", "c"]);
        expect(told(), "onChange").toEqual([
          ["a", "b"],
          ["a", "b", "c"],
          ["b", "c"],
        ]);
        expect(run(items.collapseAll), "collapseAll").toEqual([]);
        expect(told(), "collapseAll").toEqual([[]]);
        run(items.collapseAll);
        run(() => items.collapse("a"));
        expect(told(), "nothing open").toEqual([]);
        const [value] = createSignal<string | null>(null);
        const held = holding(rendered, { value });
        held.run(held.items.collapseAll);
        expect(held.told(), "nothing open, held by the app").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createAccordion.commands.expand-all",
      says: "expandAll keeps the open items that no Accordion shows, and tells nothing when every item is open",
      about: "export createAccordion",
      fixture: target,
      assert: (rendered) => {
        const { items, told, run } = holding(rendered, { multiple: true, defaultValue: ["a"] });
        expect(run(items.expandAll), "expandAll").toEqual(["a"]);
        expect(told(), "onChange").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createAccordion.disable-collapse.keeps",
      says: "with disableCollapse, given or an accessor, collapse, toggle and collapseAll leave the open item, expand and setValue do not, and multiple ignores it",
      about: "export createAccordion",
      fixture: target,
      assert: (rendered) => {
        const [disableCollapse, setDisableCollapse] = createSignal<boolean | undefined>(true);
        const { items, told, run } = holding(rendered, { defaultValue: "a", disableCollapse });
        for (const command of [() => items.collapse("a"), () => items.toggle("a")]) {
          expect(run(command), "the open item").toBe("a");
        }
        expect(run(items.collapseAll), "collapseAll").toBe("a");
        expect(told(), "onChange").toEqual([]);
        expect(
          run(() => items.expand("b")),
          "expand",
        ).toBe("b");
        expect(
          run(() => items.setValue(null)),
          "setValue",
        ).toBeNull();
        run(() => items.expand("a"));
        setDisableCollapse(false);
        flush();
        expect(
          run(() => items.collapse("a")),
          "switched off",
        ).toBeNull();
        const many = holding(rendered, {
          multiple: true,
          defaultValue: ["a"],
          disableCollapse: true,
        });
        expect(many.run(many.items.collapseAll), "with multiple").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "createAccordion.value.controlled",
      says: "while a value is given the app decides: a command asks it, and the value stays until the app takes the change",
      about: "export createAccordion",
      fixture: target,
      assert: (rendered) => {
        const [value, setValue] = createSignal<string | null>("a");
        const { items, told, run } = holding(rendered, { value });
        expect(
          run(() => items.expand("b")),
          "refused",
        ).toBe("a");
        expect(items.getValue(), "getValue").toBe("a");
        expect(told(), "asked").toEqual(["b"]);
        setValue("b");
        flush();
        expect(items.value(), "taken").toBe("b");
      },
      status: "holds",
    },
  ],
};
