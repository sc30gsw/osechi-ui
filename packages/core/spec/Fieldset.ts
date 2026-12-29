import { expect } from "vite-plus/test";
import { computed, fixture, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["legend", "legendPlacement", "radius", "variant", "disabled"],
  parts: ["root", "legend"],
  variables: ["--fieldset-radius"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { salmon } = testColours;
const { renderRoot: _renderRoot, ...sharedStatuses } = layoutStatuses;

const edges = ["top", "right", "bottom", "left"] as const;

const field = fixture("TextInput", { label: "City", name: "city", defaultValue: "Kyoto" });
const save = (props: PropsOf<"Button"> = {}) => fixture("Button", props, "Save");

const fieldset = (props: PropsOf<"Fieldset"> = {}) =>
  fixture("Fieldset", { legend: "Address", ...props }, [field, save()]);

const unbuiltFieldset = (props: Props) =>
  unbuilt("Fieldset", { legend: "Address", ...props }, [field]);

const nested = (outer: PropsOf<"Fieldset">, inner: PropsOf<"Fieldset"> = {}) =>
  fixture("Fieldset", { legend: "Outer", ...outer }, [
    fixture("Fieldset", { legend: "Inner", ...inner }, [save()]),
  ]);

const legendPart = { part: "legend" } as const;

const legendsOf = (root: HTMLElement) =>
  [...root.children].filter((child) => child.localName === "legend");

const innerOf = (root: HTMLElement) => {
  const inner = root.querySelector("fieldset");
  if (inner === null) throw new Error("The root holds no fieldset.");
  return inner;
};

const controlsOf = (root: HTMLElement) => {
  const input = root.querySelector("input");
  const button = root.querySelector("button");
  if (input === null || button === null) throw new Error("The root lacks a control.");
  return { input, button };
};

const cornerOf = (element: Element) => computed(element, "border-top-left-radius");

const bordersOf = (element: Element) =>
  edges.map(
    (edge) =>
      `${computed(element, `border-${edge}-width`)} ${computed(element, `border-${edge}-style`)}`,
  );

const paddingsOf = (element: Element) => edges.map((edge) => computed(element, `padding-${edge}`));

const everyEdge = (value: string) => edges.map(() => value);

const defaultCorner = "24px";

const calls = { onSave: 0 };

export const fieldsetSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Fieldset",
      reference,
      fixture: unbuiltFieldset,
      statuses: { ...sharedStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Fieldset", unbuiltFieldset),
    {
      id: "Fieldset.root.element",
      says: "the root is a native fieldset that takes the attributes of one, such as name and form",
      about: "part root",
      fixture: fieldset({ name: "address", form: "order" }),
      assert: ({ root }) => {
        expect(root.localName, "element").toBe("fieldset");
        expect(root.getAttribute("name"), "name").toBe("address");
        expect(root.getAttribute("form"), "form").toBe("order");
      },
      status: "holds",
    },
    {
      id: "Fieldset.root.children",
      says: "children render in the root after the legend",
      about: "part root",
      fixture: fieldset(),
      assert: ({ root }) => {
        const { input, button } = controlsOf(root);
        const legend = root.firstElementChild;
        expect(legend?.contains(input), "the field outside the legend").toBe(false);
        expect(
          input.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
          "the order the children are given in",
        ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.names",
      says: "legend renders in a native legend, the first child of the fieldset and its only one, which the part legend fills",
      about: "prop legend",
      fixture: fieldset(),
      assert: ({ root, at }) => {
        const [native, ...others] = legendsOf(root);
        expect(root.firstElementChild, "first child").toBe(native);
        expect(others, "other legends").toEqual([]);
        expect(
          [...native.childNodes].filter(({ textContent }) => textContent),
          "its content",
        ).toEqual([at(legendPart)]);
        expect(at(legendPart).textContent, "content").toBe("Address");
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.nothing",
      says: 'a legend that is not given, null, false or "" renders no legend, and one given later renders first',
      about: "part legend",
      fixture: fixture("Fieldset", {}, [save()]),
      assert: ({ root, update }) => {
        for (const legend of [undefined, null, false, ""]) {
          update({ legend });
          expect(legendsOf(root), `legend={${String(legend)}}`).toEqual([]);
        }
        update({ legend: "Later" });
        expect(root.firstElementChild?.localName, "a legend given later").toBe("legend");
        expect(root.firstElementChild?.textContent, "its content").toBe("Later");
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.element",
      says: "a legend that is an element renders inside the native legend",
      about: "prop legend",
      fixture: fieldset(),
      assert: ({ at, update }) => {
        const heading = document.createElement("h2");
        update({ legend: heading });
        expect([...at(legendPart).children], "the element").toEqual([heading]);
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.zero",
      says: "a legend of 0 shows in the legend",
      about: "prop legend",
      fixture: fieldset({ legend: 0 }),
      assert: ({ at }) => {
        expect(at(legendPart).textContent, "content").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Fieldset.legend.inside",
      says: "the legend stands inside the line and the padding, over the children, in every variant",
      about: "part legend",
      fixture: fieldset(),
      assert: ({ root, at, update }) => {
        for (const variant of ["default", "filled", "unstyled"] as const) {
          update({ variant });
          const box = root.getBoundingClientRect();
          const legend = at(legendPart).getBoundingClientRect();
          const [padding] = paddingsOf(root).map(Number.parseFloat);
          const line = Number.parseFloat(computed(root, "border-top-width"));
          expect(legend.top - box.top, `${variant}, over the legend`).toBe(line + padding);
          expect(
            controlsOf(root).input.getBoundingClientRect().top,
            `${variant}, under the legend`,
          ).toBeGreaterThan(legend.bottom);
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.layout",
      says: "the legend has a line of its own as wide as the content, over the children, when the root is a block, a flex row or a grid, with any padding and in both directions",
      about: "part legend",
      fixture: fieldset(),
      assert: ({ root, at }) => {
        const { input, button } = controlsOf(root);
        root.style.inlineSize = "601px";
        for (const direction of ["ltr", "rtl"]) {
          root.dir = direction;
          for (const padding of ["24px", "10px 40px"]) {
            root.style.padding = padding;
            for (const display of ["block", "flex", "grid"]) {
              Object.assign(root.style, { display, gridTemplateColumns: "1fr 1fr" });
              const where = `${direction}, ${padding}, ${display}`;
              const box = root.getBoundingClientRect();
              const legend = at(legendPart).getBoundingClientRect();
              const field = input.getBoundingClientRect();
              const [block, inline = block] = padding
                .split(" ")
                .map((edge) => 1 + Number.parseFloat(edge));
              expect([legend.top, legend.left, legend.right], where).toEqual([
                box.top + block,
                box.left + inline,
                box.right - inline,
              ]);
              expect(field.top, `${where}: the field`).toBeGreaterThanOrEqual(legend.bottom);
              if (display === "block") continue;
              const beside = button.getBoundingClientRect();
              expect(beside.top, `${where}: the button`).toBeLessThan(field.bottom);
              expect(beside.left > field.left, `${where}: the order`).toBe(direction === "ltr");
            }
          }
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.default",
      says: "legendPlacement is inside unless it is given",
      about: "prop legendPlacement",
      fixture: fieldset(),
      assert: ({ root, at, update }) => {
        const top = () =>
          at(legendPart).getBoundingClientRect().top - root.getBoundingClientRect().top;
        const byDefault = top();
        update({ legendPlacement: "border" });
        expect(top(), "border").toBeLessThan(byDefault);
        update({ legendPlacement: "inside" });
        expect(top(), "inside").toBe(byDefault);
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.border",
      says: "border puts the legend on the top line of the card, out of its padding and in line with the fields, and the line shows on every side",
      about: "prop legendPlacement",
      fixture: fieldset({ legendPlacement: "border", radius: 0 }),
      assert: ({ root, at, update }) => {
        root.style.inlineSize = "600px";
        for (const variant of ["default", "filled"] as const) {
          update({ variant });
          for (const direction of ["ltr", "rtl"] as const) {
            root.dir = direction;
            const where = `${variant}, ${direction}`;
            const start = direction === "ltr" ? "left" : "right";
            const { input } = controlsOf(root);
            const legend = at(legendPart).getBoundingClientRect();
            const box = root.getBoundingClientRect();
            expect(legend.top, `${where}, the top of the legend`).toBe(box.top);
            expect(
              root.children[1].getBoundingClientRect().top - legend.bottom,
              `${where}, the padding under the legend`,
            ).toBeCloseTo(24);
            expect(legend[start], `${where}, the start`).toBeCloseTo(
              input.getBoundingClientRect()[start],
            );
          }
          for (const edge of edges) {
            expect(computed(root, `border-${edge}-color`), `${variant}, ${edge}`).not.toBe(
              "rgba(0, 0, 0, 0)",
            );
          }
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.layout",
      says: "a legend on the border stays on the top line and takes no place in a flex row or a grid of the root, which does not wrap for it",
      about: "prop legendPlacement",
      fixture: fieldset({ legendPlacement: "border" }),
      assert: ({ root, at }) => {
        const { input, button } = controlsOf(root);
        root.style.inlineSize = "601px";
        for (const display of ["flex", "grid"]) {
          Object.assign(root.style, { display, gridTemplateColumns: "1fr 1fr" });
          expect(computed(root, "flex-wrap"), display).toBe("nowrap");
          const field = input.getBoundingClientRect();
          const legend = at(legendPart).getBoundingClientRect();
          expect(legend.top, `${display}: the legend`).toBe(root.getBoundingClientRect().top);
          expect(field.top, `${display}: the field`).toBeGreaterThan(legend.bottom);
          expect(button.getBoundingClientRect().top, `${display}: the button`).toBeLessThan(
            field.bottom,
          );
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.limits",
      says: "a legend on the border stays on the top line of a grid that has a maximum width and height of its own from its first layout",
      about: "prop legendPlacement",
      fixture: fieldset({
        legendPlacement: "border",
        display: "grid",
        maw: 500,
        mah: 400,
        style: { "grid-template-columns": "1fr 1fr" },
      }),
      assert: ({ root, at }) => {
        const { input, button } = controlsOf(root);
        const legend = at(legendPart).getBoundingClientRect();
        expect(legend.top, "the legend").toBe(root.getBoundingClientRect().top);
        const field = input.getBoundingClientRect();
        expect(field.top, "the field").toBeGreaterThan(legend.bottom);
        expect(button.getBoundingClientRect().top, "the button").toBeLessThan(field.bottom);
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.legendWidth",
      says: "a legend on the border stays on one line in a card as wide as its content, with a border-box reset too",
      about: "prop legendPlacement",
      fixture: fieldset({ legendPlacement: "border", style: { width: "fit-content" } }),
      assert: ({ root, at }) => {
        const legend = at(legendPart);
        const native = root.querySelector<HTMLElement>("legend");
        if (native === null) throw new Error("the root has no legend");
        native.style.boxSizing = "border-box";
        legend.textContent = "Personal";
        const oneLine = native.getBoundingClientRect().height;
        legend.textContent = "Personal information of the payer";
        expect(native.getBoundingClientRect().height, "the legend").toBe(oneLine);
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.height",
      says: "a height or a maximum height lower than the children holds with a legend in either place",
      about: "prop legendPlacement",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        for (const legendPlacement of ["inside", "border"]) {
          update({ legendPlacement });
          for (const limit of ["height", "maxHeight"] as const) {
            root.style[limit] = "80px";
            expect(root.offsetHeight, `${legendPlacement}: ${limit}`).toBe(80);
            root.style[limit] = "";
          }
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.grows",
      says: "a root that grows fills a flex row with a legend in either place",
      about: "prop legendPlacement",
      fixture: fieldset(),
      assert: ({ root, container, update }) => {
        Object.assign(container.style, { display: "flex", inlineSize: "900px" });
        Object.assign(root.style, { flex: "1", margin: "0" });
        for (const legendPlacement of ["inside", "border"]) {
          update({ legendPlacement });
          expect(root.offsetWidth, legendPlacement).toBe(900);
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.legendPlacement.unstyled",
      says: "the unstyled variant has no line, so its legend stands inside with either value",
      about: "prop legendPlacement",
      fixture: fieldset({ variant: "unstyled" }),
      assert: ({ root, at, update }) => {
        const places = () =>
          [at(legendPart), controlsOf(root).input].map((element) => {
            const { left, top, width } = element.getBoundingClientRect();
            return { left, top, width };
          });
        Object.assign(root.style, { display: "flex", inlineSize: "300px" });
        const inside = places();
        update({ legendPlacement: "border" });
        expect(places()).toEqual(inside);
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.wrap",
      says: "a root that is a flex row wraps while it has a legend, and not without one",
      about: "part root",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        expect(computed(root, "flex-wrap"), "with a legend").toBe("wrap");
        update({ legend: undefined });
        expect(computed(root, "flex-wrap"), "without one").toBe("nowrap");
      },
      status: "holds",
    },
    {
      id: "Fieldset.legend.card",
      says: "the root draws the whole card with a legend too, so the corners, the line and the shadow of the consumer reach all of it",
      about: "part root",
      fixture: fieldset(),
      assert: ({ root }) => {
        Object.assign(root.style, { borderRadius: "40px", border: "2px solid", boxShadow: "none" });
        const box = root.getBoundingClientRect();
        expect(bordersOf(root), "line").toEqual(everyEdge("2px solid"));
        const hit = (x: number, y: number) =>
          document.elementFromPoint(box.left + x, box.top + y) === root;
        expect(hit(2, 2), "outside the round corner").toBe(false);
        expect(hit(box.width / 2, 1), "the middle of the top line").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Fieldset.variant.default",
      says: "variant is default unless it is given, with a clear line of 1px all round, which a page in forced colours shows, and a padding of 24px",
      about: "prop variant",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        const look = () => ({
          variant: root.getAttribute("data-variant"),
          borders: bordersOf(root),
          paddings: paddingsOf(root),
        });
        const expected = {
          variant: "default",
          borders: everyEdge("1px solid"),
          paddings: everyEdge("24px"),
        };
        expect(look(), "no variant").toEqual(expected);
        update({ variant: "default" });
        expect(look(), "default").toEqual(expected);
      },
      status: "holds",
    },
    {
      id: "Fieldset.variant.filled",
      says: "filled keeps the line and the padding of default and takes another background",
      about: "prop variant",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        const box = () => [
          bordersOf(root),
          paddingsOf(root),
          computed(root, "border-top-color"),
          cornerOf(root),
        ];
        const inDefault = { box: box(), background: computed(root, "background-color") };
        update({ variant: "filled" });
        expect(box(), "line, padding and corners").toEqual(inDefault.box);
        expect(computed(root, "background-color"), "background").not.toBe(inDefault.background);
      },
      status: "holds",
    },
    {
      id: "Fieldset.variant.unstyled",
      says: "unstyled as a variant has no line, no padding, no background and square corners even with a radius, and no padding on the legend",
      about: "prop variant",
      fixture: fieldset({ variant: "unstyled", radius: "xl" }),
      assert: ({ root, at }) => {
        expect(
          edges.map((edge) => computed(root, `border-${edge}-width`)),
          "line",
        ).toEqual(everyEdge("0px"));
        expect(paddingsOf(root), "padding").toEqual(everyEdge("0px"));
        expect(computed(root, "background-color"), "background").toBe("rgba(0, 0, 0, 0)");
        expect(cornerOf(root), "corners").toBe("0px");
        expect(paddingsOf(at(legendPart)), "padding of the legend").toEqual(everyEdge("0px"));
      },
      status: "holds",
    },
    {
      id: "Fieldset.variant.legend-space",
      says: "the space under the legend is the padding of the card, and the sm step of the spacing scale in the unstyled variant",
      about: "part legend",
      fixture: fieldset(),
      assert: ({ at, update }) => {
        const space = () => computed(at(legendPart), "margin-bottom");
        expect(space(), "default").toBe("24px");
        update({ variant: "filled" });
        expect(space(), "filled").toBe("24px");
        update({ variant: "unstyled" });
        expect(space(), "unstyled").toBe("12px");
      },
      status: "holds",
    },
    {
      id: "Fieldset.variant.nested",
      says: "a default Fieldset inside an unstyled one keeps the line, the padding and the legend of default",
      about: "prop variant",
      fixture: nested({ variant: "unstyled" }),
      assert: ({ root }) => {
        const inner = innerOf(root);
        const legend = inner.querySelector("legend > *");
        expect(bordersOf(inner), "line").toEqual(everyEdge("1px solid"));
        expect(paddingsOf(inner), "padding").toEqual(everyEdge("24px"));
        expect(legend && computed(legend, "margin-bottom"), "space under the legend").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "Fieldset.variant.other",
      says: "a variant of the consumer's own keeps the padding and the corners, and takes the line of the browser and no background of the library",
      about: "prop variant",
      fixture: unbuiltFieldset({ variant: "mine" }),
      assert: ({ root, update }) => {
        expect(paddingsOf(root), "padding").toEqual(everyEdge("24px"));
        expect(cornerOf(root), "corners").toBe(defaultCorner);
        const bare = document.createElement("fieldset");
        root.append(bare);
        expect(bordersOf(root), "line").toEqual(bordersOf(bare));
        expect(computed(root, "border-top-color"), "colour of the line").toBe(
          computed(bare, "border-top-color"),
        );
        expect(computed(root, "background-color"), "background").toBe("rgba(0, 0, 0, 0)");
        update({ styles: { root: { border: `3px dashed ${salmon}` } } });
        expect(bordersOf(root), "the consumer's line").toEqual(everyEdge("3px dashed"));
      },
      status: "holds",
    },
    {
      id: "Fieldset.radius.scale",
      says: "radius takes each key of the radius scale, xs to xl",
      about: "prop radius",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(cornerOf(root), radius).toBe(length);
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.radius.length",
      says: "radius takes a number as pixels, 0 and digits in a string included, and a CSS length, and is 24px unless it is given",
      about: "prop radius",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        expect(cornerOf(root), "no radius").toBe(defaultCorner);
        update({ radius: 13 });
        expect(cornerOf(root), "a number").toBe("13px");
        update({ radius: 0 });
        expect(cornerOf(root), "0").toBe("0px");
        update({ radius: "10" });
        expect(cornerOf(root), "digits in a string").toBe("10px");
        update({ radius: "2rem" });
        expect(cornerOf(root), "a length").toBe("32px");
        update({ radius: undefined });
        expect(cornerOf(root), "taken away").toBe(defaultCorner);
      },
      status: "holds",
    },
    {
      id: "Fieldset.radius.theme-default",
      says: "with no radius the corners take the theme's defaultRadius, and a radius given wins",
      about: "prop radius",
      fixture: { ...fieldset(), provider: { props: { theme: { defaultRadius: "xl" } } } },
      assert: ({ root, update }) => {
        expect(cornerOf(root), "the theme's").toBe(radiusLengths.xl);
        update({ radius: "xs" });
        expect(cornerOf(root), "its own").toBe(radiusLengths.xs);
      },
      status: "holds",
    },
    {
      id: "Fieldset.radius.variable",
      says: "--fieldset-radius holds the radius on the root, and the default radius unless it is given",
      about: "variable --fieldset-radius",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        const held = () => computed(root, "--fieldset-radius");
        const byDefault = held();
        expect(byDefault, "no radius").not.toBe("");
        update({ radius: "2rem" });
        expect(held(), "a radius").toBe("2rem");
        update({ radius: undefined });
        expect(held(), "taken away").toBe(byDefault);
      },
      status: "holds",
    },
    {
      id: "Fieldset.radius.nested",
      says: "a Fieldset inside one with a radius starts from the default radius, not the outer one, and takes its own when given",
      about: "variable --fieldset-radius",
      fixture: nested({ radius: 15 }),
      assert: ({ root, update }) => {
        expect(cornerOf(innerOf(root)), "none of its own").toBe(defaultCorner);
        update({ radius: 5 }, 1);
        expect(cornerOf(innerOf(root)), "its own").toBe("5px");
        expect(cornerOf(root), "the outer").toBe("15px");
      },
      status: "holds",
    },
    {
      id: "Fieldset.layout.shrinks",
      says: "the root is no wider than its container when its content is",
      about: "part root",
      fixture: fieldset(),
      assert: ({ root, container }) => {
        const wide = document.createElement("div");
        wide.style.width = "900px";
        container.style.width = "300px";
        root.append(wide);
        expect(root.getBoundingClientRect().width, "width without its margins").toBe(296);
      },
      status: "holds",
    },
    {
      id: "Fieldset.layout.block",
      says: "the root is a block whose padding and line count in its width, with the 2px at each side that browsers give a fieldset as its only margin",
      about: "part root",
      fixture: fieldset({ w: 200 }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(root.offsetWidth, "width").toBe(200);
        expect(
          edges.map((edge) => computed(root, `margin-${edge}`)),
          "margin",
        ).toEqual(["0px", "2px", "0px", "2px"]);
      },
      status: "holds",
    },
    {
      id: "Fieldset.disabled.controls",
      says: "disabled is the native attribute, with which the browser disables a TextInput and a Button inside, and enables them once it is gone",
      about: "prop disabled",
      fixture: fieldset(),
      assert: ({ root, update }) => {
        const { input, button } = controlsOf(root);
        const disabled = () => [
          root.hasAttribute("disabled"),
          input.matches(":disabled"),
          button.matches(":disabled"),
        ];
        expect(disabled(), "not given").toEqual([false, false, false]);
        update({ disabled: true });
        expect(disabled(), "true").toEqual([true, true, true]);
        update({ disabled: false });
        expect(disabled(), "false").toEqual([false, false, false]);
      },
      status: "holds",
    },
    {
      id: "Fieldset.disabled.look",
      says: "a TextInput and a Button in a disabled Fieldset take their disabled look with no attribute of their own",
      about: "prop disabled",
      fixture: fieldset({ disabled: true }),
      assert: ({ root }) => {
        for (const control of Object.values(controlsOf(root))) {
          for (const animation of control.getAnimations()) animation.finish();
          expect(computed(control, "opacity"), `${control.localName} opacity`).toBe("0.5");
          expect(
            ["disabled", "aria-disabled", "data-disabled"].filter((name) =>
              control.hasAttribute(name),
            ),
            `${control.localName} attributes`,
          ).toEqual([]);
        }
      },
      status: "holds",
    },
    {
      id: "Fieldset.disabled.presses",
      says: "in a disabled Fieldset neither control takes focus and a click on the Button does not reach its onClick",
      about: "prop disabled",
      fixture: fixture("Fieldset", { legend: "Address", disabled: true }, [
        field,
        save({ onClick: () => (calls.onSave += 1) }),
      ]),
      assert: ({ root, update }) => {
        calls.onSave = 0;
        const { input, button } = controlsOf(root);
        for (const control of [input, button]) {
          control.focus();
          expect(document.activeElement, `focus on the ${control.localName}`).not.toBe(control);
        }
        button.click();
        expect(calls.onSave, "a click while disabled").toBe(0);
        update({ disabled: false });
        button.click();
        expect(calls.onSave, "a click once enabled").toBe(1);
      },
      status: "holds",
    },
    {
      id: "Fieldset.disabled.form",
      says: "a form leaves the values of a disabled Fieldset out",
      about: "prop disabled",
      fixture: fieldset({ form: "order" }),
      assert: ({ root, container, update }) => {
        const form = document.createElement("form");
        form.id = "order";
        container.append(form);
        const { input } = controlsOf(root);
        input.setAttribute("form", "order");
        const values = () => [...new FormData(form)];
        expect(values(), "enabled").toEqual([["city", "Kyoto"]]);
        update({ disabled: true });
        expect(values(), "disabled").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Fieldset.disabled.legend",
      says: "a control in the legend of a disabled Fieldset stays enabled",
      about: "prop disabled",
      fixture: fieldset({ disabled: true }),
      assert: ({ at, update }) => {
        const toggle = document.createElement("button");
        update({ legend: toggle });
        expect(at(legendPart).contains(toggle), "in the legend").toBe(true);
        expect(toggle.matches(":disabled"), "disabled").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Fieldset.disabled.nested",
      says: "a disabled Fieldset disables the controls of a Fieldset inside it, which keeps no attribute of its own",
      about: "prop disabled",
      fixture: nested({ disabled: true }),
      assert: ({ root }) => {
        const inner = innerOf(root);
        expect(inner.querySelector("button")?.matches(":disabled"), "the inner control").toBe(true);
        expect(inner.hasAttribute("disabled"), "the inner attribute").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Fieldset.accessibility.axe",
      says: "a Fieldset around a labelled field and a Button has no accessibility violation, enabled or disabled",
      about: "every part",
      fixture: fieldset(),
      assert: async ({ update, axe }) => {
        expect(await axe(), "enabled").toEqual([]);
        update({ disabled: true });
        expect(await axe(), "disabled").toEqual([]);
      },
      status: "holds",
    },
  ],
};
