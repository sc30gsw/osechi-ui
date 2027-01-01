import { expect } from "vite-plus/test";
import {
  atRest,
  computed,
  computedAs,
  elementRoot,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
} from "#/spec/format.ts";
import { layoutStatuses, still } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "orientation",
    "loop",
    "size",
    "radius",
    "withBorder",
    "color",
    "variant",
    "autoContrast",
    "active",
    "disabled",
    "autoWidth",
    "component",
    "type",
    "value",
    "defaultValue",
    "onChange",
    "children",
  ],
  parts: ["root", "group", "toggle", "divider"],
  variables: [
    "--toolbar-toggle-size",
    "--toolbar-padding",
    "--toolbar-gap",
    "--toolbar-radius",
    "--toolbar-toggle-active-bg",
    "--toolbar-toggle-active-hover",
    "--toolbar-toggle-active-color",
  ],
  exports: [
    "ToolbarDivider",
    "ToolbarGroup",
    "ToolbarToggle",
    "ToolbarToggleGroup",
    "ToolbarToggleItem",
  ],
  polymorphic: false,
} as const satisfies Reference;

type ToolbarEntry = FunctionEntry<typeof reference>;

const toggles = { of: "ToolbarToggle", part: "root" } as const;
const items = { of: "ToolbarToggleItem", part: "root" } as const;
const group = { of: "ToolbarGroup", part: "root" } as const;
const toggleGroup = { of: "ToolbarToggleGroup", part: "root" } as const;
const divider = { of: "ToolbarDivider", part: "root" } as const;
const { olive, salmon } = testColours;

const named = { "aria-label": "Text" } as const;

const toggle = (props: Props = {}, label = "Bold") => unbuilt("ToolbarToggle", props, label);

const toolbar = (props: Props, children: Node<"ToolbarToggle">["children"]) =>
  unbuilt("Toolbar", { ...named, ...props }, children);

const letters = ["a", "b", "c"] as const;

const choice = (props: Props, disabled?: string) =>
  toolbar({}, [
    unbuilt(
      "ToolbarToggleGroup",
      { "aria-label": "Choice", ...props },
      letters.map((value) =>
        unbuilt("ToolbarToggleItem", { value, disabled: value === disabled }, value.toUpperCase()),
      ),
    ),
  ]);

const attributesOf = (element: HTMLElement, ...names: string[]) =>
  names.map((name) => element.getAttribute(name));

const allOf = (elements: readonly HTMLElement[], name: string) =>
  elements.map((element) => element.getAttribute(name));

const isPressed = (elements: readonly HTMLElement[]) => allOf(elements, "aria-pressed");

const sides = (element: HTMLElement) => [computed(element, "width"), computed(element, "height")];

async function clicked(element: HTMLElement): Promise<MouseEvent> {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  element.dispatchEvent(event);
  await atRest();
  return event;
}

function recorded(make: (record: (name: string) => (call: unknown) => void) => Fixture) {
  const calls: unknown[] = [];
  return {
    fixture: make((name) => (call) => {
      calls.push(call instanceof Event ? name : [name, call]);
    }),
    taken: () => calls.splice(0),
  };
}

const rootEntries: ToolbarEntry[] = [
  {
    id: "Toolbar.root.role",
    says: 'the root is a toolbar, horizontal unless orientation="vertical" is given, in aria-orientation and data-orientation',
    about: "prop orientation",
    fixture: toolbar({}, [toggle(), toggle()]),
    assert: ({ root, all, update }) => {
      const tops = () => new Set(all(toggles).map((each) => each.getBoundingClientRect().top)).size;
      const written = () => attributesOf(root, "role", "aria-orientation", "data-orientation");
      expect(written(), "unset").toEqual(["toolbar", "horizontal", "horizontal"]);
      expect(tops(), "one row").toBe(1);
      update({ orientation: "vertical" });
      expect(written(), "vertical").toEqual(["toolbar", "vertical", "vertical"]);
      expect(tops(), "one below the other").toBe(2);
    },
    status: "holds",
  },
  {
    id: "Toolbar.loop.keys",
    says: "ArrowRight on the last toggle goes to the first, and stays with loop={false}",
    about: "prop loop",
    fixture: toolbar({}, [toggle({}, "A"), toggle({}, "B")]),
    assert: async ({ all, update }) => {
      const [first, last] = all(toggles);
      const next = async () => {
        document.activeElement?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
        );
        await atRest();
      };
      last.focus();
      await next();
      expect(document.activeElement, "round").toBe(first);
      update({ loop: false });
      last.focus();
      await next();
      expect(document.activeElement, "loop={false}").toBe(last);
    },
    status: "holds",
  },
  {
    id: "Toolbar.root.children",
    says: "children of any kind render inside the root",
    about: "prop children",
    fixture: toolbar({}, "Content"),
    assert: ({ root }) => {
      expect(root.textContent, "children").toBe("Content");
    },
    status: "holds",
  },
  {
    id: "Toolbar.border.default",
    says: "a border of one pixel and data-with-border are there unless withBorder={false}",
    about: "prop withBorder",
    fixture: toolbar({}, [toggle()]),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-with-border"), "data-with-border").toBe(true);
      expect(computed(root, "border-top-width"), "border").toBe("1px");
      update({ withBorder: false });
      expect(root.hasAttribute("data-with-border"), "withBorder={false}").toBe(false);
      expect(computed(root, "border-top-width"), "no border").toBe("0px");
    },
    status: "holds",
  },
  {
    id: "Toolbar.size.scale",
    says: "each size from xs to xl makes every toggle a larger square, with no smaller padding or gap, and no size is sm",
    about: "prop size",
    fixture: toolbar({}, [toggle(), toggle()]),
    assert: ({ root, at, update }) => {
      const seen = ["xs", "sm", "md", "lg", "xl"].map((size) => {
        update({ size });
        const [width, height] = sides(at(toggles)).map(Number.parseFloat);
        expect(width, `${size} is square`).toBe(height);
        return [height, computed(root, "padding-top"), computed(root, "column-gap")].map((each) =>
          Number.parseFloat(String(each)),
        );
      });
      for (const [measure, name] of ["height", "padding", "gap"].entries()) {
        const steps = seen.map((each) => each[measure]);
        expect(steps, name).toEqual([...steps].sort((one, other) => one - other));
      }
      expect(new Set(seen.map(([height]) => height)).size, "heights").toBe(5);
      update({ size: undefined });
      expect(Number.parseFloat(computed(at(toggles), "height")), "no size").toBe(seen[1][0]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.size.variable",
    says: "a size of 40 or 2.5rem sets the toggles through --toolbar-toggle-size, and vars sets another",
    about: "variable --toolbar-toggle-size",
    fixture: toolbar({ size: 40 }, [toggle()]),
    assert: ({ at, update }) => {
      expect(sides(at(toggles)), "a number of pixels").toEqual(["40px", "40px"]);
      update({ size: "2.5rem" });
      expect(sides(at(toggles)), "a CSS length").toEqual(["40px", "40px"]);
      update({ vars: () => ({ root: { "--toolbar-toggle-size": "61px" } }) });
      expect(sides(at(toggles)), "vars").toEqual(["61px", "61px"]);
    },
    status: "holds",
  },
  ...(
    [
      ["padding", "padding-top"],
      ["gap", "column-gap"],
    ] as const
  ).map(([name, property]): ToolbarEntry => ({
    id: `Toolbar.${name}.variable`,
    says: `--toolbar-${name} holds the ${property} of the root, and styles sets another`,
    about: `variable --toolbar-${name}`,
    fixture: toolbar({}, [toggle()]),
    assert: ({ root, update }) => {
      expect(computedAs("width", computed(root, `--toolbar-${name}`)), "the variable").toBe(
        computed(root, property),
      );
      update({ styles: { root: { [`--toolbar-${name}`]: "13px" } } });
      expect(computed(root, property), "styles").toBe("13px");
    },
    status: "holds",
  })),
  {
    id: "Toolbar.radius.scale",
    says: "each radius from xs to xl rounds the root through --toolbar-radius, and a length does too",
    about: "prop radius",
    fixture: toolbar({}, [toggle()]),
    assert: ({ root, update }) => {
      for (const [radius, length] of Object.entries(radiusLengths)) {
        update({ radius });
        expect(computed(root, "border-top-left-radius"), radius).toBe(computedAs("width", length));
      }
      update({ radius: 13 });
      expect(computed(root, "border-top-left-radius"), "a number of pixels").toBe("13px");
    },
    status: "holds",
  },
  {
    id: "Toolbar.radius.toggles",
    says: "the corners of a toggle are those of the root less the padding, at least 2 pixels, and square in a square root",
    about: "variable --toolbar-radius",
    fixture: toolbar({ radius: 12 }, [toggle()]),
    assert: ({ root, at, update }) => {
      const corner = () => computed(at(toggles), "border-top-left-radius");
      const padding = Number.parseFloat(computed(root, "padding-top"));
      expect(corner(), "12").toBe(`${12 - padding}px`);
      update({ radius: 3 });
      expect(corner(), "3").toBe("2px");
      update({ radius: 0 });
      expect(corner(), "0").toBe("0px");
    },
    status: "holds",
  },
];

const colourVariables = [
  ["bg", "background-color"],
  ["color", "color"],
] as const;

const colourEntries: ToolbarEntry[] = [
  {
    id: "Toolbar.variant.unset",
    says: 'data-variant on the root is "filled" unless variant="light" is given, and the two paint an active toggle apart',
    about: "prop variant",
    fixture: toolbar({}, [toggle({ active: true, ...still })]),
    assert: ({ root, at, update }) => {
      const filled = computed(at(toggles), "background-color");
      expect(root.getAttribute("data-variant"), "unset").toBe("filled");
      update({ variant: "light" });
      expect(root.getAttribute("data-variant"), "light").toBe("light");
      expect(computed(at(toggles), "background-color"), "the paint").not.toBe(filled);
    },
    status: "holds",
  },
  {
    id: "Toolbar.color.value",
    says: "color paints the active toggles in a palette or a CSS colour, and none that is off",
    about: "prop color",
    fixture: toolbar({ color: olive }, [toggle({ active: true, ...still }), toggle(still)]),
    assert: ({ all, update }) => {
      const [on, off] = all(toggles);
      const plain = computed(off, "background-color");
      expect(computed(on, "background-color"), "a CSS colour").toBe(olive);
      update({ color: "red" });
      expect(computed(on, "background-color"), "a palette").not.toBe(olive);
      expect(computed(off, "background-color"), "off").toBe(plain);
    },
    status: "holds",
  },
  {
    id: "Toolbar.auto-contrast.default",
    says: "autoContrast is on unless false is given: the text of an active yellow toggle is the one it picks",
    about: "prop autoContrast",
    fixture: toolbar({ color: "yellow" }, [toggle({ active: true, ...still })]),
    assert: ({ at, update }) => {
      const unset = computed(at(toggles), "color");
      update({ autoContrast: false });
      expect(computed(at(toggles), "color"), "without it").not.toBe(unset);
      update({ autoContrast: true });
      expect(computed(at(toggles), "color"), "with it").toBe(unset);
    },
    status: "holds",
  },
  ...colourVariables.map(([name, property]): ToolbarEntry => ({
    id: `Toolbar.color.variable-${name}`,
    says: `--toolbar-toggle-active-${name} holds the ${property} of an active toggle, and styles sets another`,
    about: `variable --toolbar-toggle-active-${name}`,
    fixture: toolbar({ color: "red" }, [toggle({ active: true, ...still })]),
    assert: ({ root, at, update }) => {
      const variable = `--toolbar-toggle-active-${name}`;
      expect(computedAs(property, computed(root, variable)), "its value").toBe(
        computed(at(toggles), property),
      );
      update({ styles: { root: { [variable]: salmon } } });
      expect(computed(at(toggles), property), "styles").toBe(salmon);
    },
    status: "holds",
  })),
  {
    id: "Toolbar.color.variable-hover",
    says: "--toolbar-toggle-active-hover holds a colour of its own for a hovered active toggle",
    about: "variable --toolbar-toggle-active-hover",
    fixture: toolbar({ color: "red" }, [toggle()]),
    assert: ({ root }) => {
      const held = (name: string) =>
        computedAs("background-color", computed(root, `--toolbar-toggle-active-${name}`));
      expect(held("hover"), "beside the background").not.toBe(held("bg"));
    },
    status: "holds",
  },
];

const toggleEntries: ToolbarEntry[] = [
  {
    id: "Toolbar.toggle.active",
    says: "active writes aria-pressed and data-active, false writes aria-pressed alone, and without it there is no aria-pressed",
    about: "prop active",
    fixture: toolbar({}, [toggle()]),
    assert: ({ at, update }) => {
      const written = () => attributesOf(at(toggles), "aria-pressed", "data-active");
      expect(written(), "unset").toEqual([null, null]);
      update({ active: true }, 1);
      expect(written(), "active").toEqual(["true", ""]);
      update({ active: false }, 1);
      expect(written(), "active={false}").toEqual(["false", null]);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) =>
      toolbar({}, [toggle({ active: false, onClick: record("click") })]),
    );
    return {
      id: "Toolbar.toggle.press",
      says: "a click on a Toolbar.Toggle calls onClick and changes nothing until active does",
      about: "export ToolbarToggle",
      fixture,
      assert: async ({ at }) => {
        taken();
        await clicked(at(toggles));
        expect(taken(), "calls").toEqual(["click"]);
        expect(isPressed([at(toggles)]), "pressed").toEqual(["false"]);
      },
      status: "holds",
    } satisfies ToolbarEntry;
  })(),
  {
    id: "Toolbar.toggle.type",
    says: 'a Toolbar.Toggle and a Toolbar.ToggleItem are buttons of type="button", and only the first takes another type',
    about: "export ToolbarToggle",
    fixture: toolbar({}, [
      toggle(),
      unbuilt("ToolbarToggleGroup", { type: "single" }, [
        unbuilt("ToolbarToggleItem", { value: "a", type: "submit" }, "A"),
      ]),
    ]),
    assert: ({ at, update }) => {
      expect(attributesOf(at(toggles), "type"), "Toolbar.Toggle").toEqual(["button"]);
      expect(attributesOf(at(items), "type"), "Toolbar.ToggleItem").toEqual(["button"]);
      update({ type: "submit" }, 1);
      expect(attributesOf(at(toggles), "type"), "a given type").toEqual(["submit"]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.toggle.component",
    says: "as a link a Toolbar.Toggle keeps its href, has no type or role of its own, and shares the tab stop",
    about: "prop component",
    fixture: toolbar({}, [toggle({ component: "a", href: "#toolbar" }), toggle()]),
    assert: ({ all }) => {
      const [link, button] = all(toggles);
      expect(link.localName, "the root").toBe("a");
      expect(attributesOf(link, "href", "type", "role"), "attributes").toEqual([
        "#toolbar",
        null,
        null,
      ]);
      expect(allOf([link, button], "tabindex"), "tab stops").toEqual(["0", "-1"]);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) =>
      toolbar({}, [
        toggle({ disabled: true, onClick: record("button") }),
        toggle({ component: "a", href: "#toolbar", disabled: true, onClick: record("link") }),
        toggle(),
      ]),
    );
    return {
      id: "Toolbar.toggle.disabled",
      says: "a disabled toggle has aria-disabled, data-disabled and tabindex -1, disabled on a button only, and a click calls nothing and follows no link",
      about: "prop disabled",
      fixture,
      assert: async ({ all }) => {
        const [button, link, last] = all(toggles);
        const written = (each: HTMLElement) =>
          attributesOf(each, "disabled", "aria-disabled", "data-disabled", "tabindex");
        expect(written(button), "a button").toEqual(["", "true", "", "-1"]);
        expect(written(link), "a link").toEqual([null, "true", "", "-1"]);
        expect(written(last), "the first that takes a press").toEqual([null, null, null, "0"]);
        taken();
        button.click();
        const event = await clicked(link);
        expect(event.defaultPrevented, "the link is not followed").toBe(true);
        expect(taken(), "calls").toEqual([]);
      },
      status: "holds",
    } satisfies ToolbarEntry;
  })(),
  {
    id: "Toolbar.toggle.own",
    says: "a given aria-pressed, data-active, data-disabled or tabindex does not replace the toggle's own",
    about: "prop active",
    fixture: toolbar({}, [
      toggle({
        "aria-pressed": "true",
        "data-active": true,
        "data-disabled": true,
        tabindex: 3,
        attributes: { root: { "aria-pressed": "true", tabindex: 3 } },
      }),
    ]),
    assert: ({ at }) => {
      expect(
        attributesOf(at(toggles), "aria-pressed", "data-active", "data-disabled", "tabindex"),
        "written",
      ).toEqual([null, null, null, "0"]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.toggle.auto-width",
    says: "autoWidth writes data-auto-width and makes a toggle as wide as its content, as high as before",
    about: "prop autoWidth",
    fixture: toolbar({}, [toggle({}, "Bold and italic")]),
    assert: ({ at, update }) => {
      const [width, height] = sides(at(toggles));
      expect(width, "square").toBe(height);
      update({ autoWidth: true }, 1);
      expect(at(toggles).hasAttribute("data-auto-width"), "data-auto-width").toBe(true);
      expect(Number.parseFloat(computed(at(toggles), "width")), "wider").toBeGreaterThan(
        2 * Number.parseFloat(height),
      );
      expect(computed(at(toggles), "height"), "height").toBe(height);
    },
    status: "holds",
  },
  {
    id: "Toolbar.toggle.function",
    says: "component given a function gets the attributes, the class and the tab stop of the toggle, and no type",
    about: "prop component",
    fixture: toolbar({}, [toggle({ component: elementRoot("article"), active: true })]),
    assert: ({ at }) => {
      expect(at(toggles).localName, "the root").toBe("article");
      expect(attributesOf(at(toggles), "aria-pressed", "tabindex", "type"), "written").toEqual([
        "true",
        "0",
        null,
      ]);
    },
    status: "holds",
  },
];

const groupEntries: ToolbarEntry[] = [
  {
    id: "Toolbar.group.joined",
    says: 'a Toolbar.Group is a role="group" with the data-orientation of its toolbar, and only its outer corners are round',
    about: "export ToolbarGroup",
    fixture: toolbar({ radius: 12 }, [
      unbuilt("ToolbarGroup", { "aria-label": "Style" }, [toggle(), toggle(), toggle()]),
    ]),
    assert: ({ at, all, update }) => {
      const corners = () =>
        all(toggles).map((each) =>
          ["start-start", "start-end", "end-start", "end-end"].filter(
            (corner) => computed(each, `border-${corner}-radius`) !== "0px",
          ),
        );
      const written = () => attributesOf(at(group), "role", "data-orientation");
      expect(written(), "attributes").toEqual(["group", "horizontal"]);
      expect(corners(), "in a row").toEqual([
        ["start-start", "end-start"],
        [],
        ["start-end", "end-end"],
      ]);
      update({ orientation: "vertical" });
      expect(written(), "vertical").toEqual(["group", "vertical"]);
      expect(corners(), "in a column").toEqual([
        ["start-start", "start-end"],
        [],
        ["end-start", "end-end"],
      ]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.divider.orientation",
    says: 'a Toolbar.Divider is a role="separator" crosswise to its toolbar, whose own orientation is in data-orientation, and a given aria-orientation wins',
    about: "export ToolbarDivider",
    fixture: toolbar({}, [toggle(), unbuilt("ToolbarDivider", {}), toggle()]),
    assert: ({ at, update }) => {
      const written = () =>
        attributesOf(at(divider), "role", "aria-orientation", "data-orientation");
      expect(written(), "horizontal").toEqual(["separator", "vertical", "horizontal"]);
      expect(computed(at(divider), "border-inline-start-width"), "its line").toBe("1px");
      update({ orientation: "vertical" });
      expect(written(), "vertical").toEqual(["separator", "horizontal", "vertical"]);
      expect(computed(at(divider), "border-top-width"), "its line").toBe("1px");
      update({ "aria-orientation": "vertical" }, 2);
      expect(written(), "given").toEqual(["separator", "vertical", "vertical"]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.toggle-group.role",
    says: 'a Toolbar.ToggleGroup is a role="group" with the data-orientation of its toolbar',
    about: "export ToolbarToggleGroup",
    fixture: choice({ type: "single" }),
    assert: ({ at }) => {
      expect(attributesOf(at(toggleGroup), "role", "data-orientation"), "attributes").toEqual([
        "group",
        "horizontal",
      ]);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) =>
      choice({ type: "single", onChange: record("change") }),
    );
    return {
      id: "Toolbar.toggle-group.single",
      says: 'type="single" turns on the item pressed and off the one before, a second press gives null, and onChange is told each value',
      about: "prop type",
      fixture,
      assert: async ({ all }) => {
        const [a, b] = all(items);
        taken();
        expect(isPressed(all(items)), "at first").toEqual(["false", "false", "false"]);
        await clicked(a);
        await clicked(b);
        expect(isPressed(all(items)), "after a and b").toEqual(["false", "true", "false"]);
        await clicked(b);
        expect(isPressed(all(items)), "after b again").toEqual(["false", "false", "false"]);
        expect(taken(), "calls").toEqual([
          ["change", "a"],
          ["change", "b"],
          ["change", null],
        ]);
      },
      status: "holds",
    } satisfies ToolbarEntry;
  })(),
  (() => {
    const { fixture, taken } = recorded((record) =>
      choice({ type: "multiple", defaultValue: ["b"], onChange: record("change") }),
    );
    return {
      id: "Toolbar.toggle-group.multiple",
      says: 'type="multiple" adds the item pressed at the end and takes it out at a second press, and onChange is told each list',
      about: "prop onChange",
      fixture,
      assert: async ({ all }) => {
        const [a, b] = all(items);
        taken();
        await clicked(a);
        expect(isPressed(all(items)), "after a").toEqual(["true", "true", "false"]);
        await clicked(b);
        expect(isPressed(all(items)), "after b").toEqual(["true", "false", "false"]);
        expect(taken(), "calls").toEqual([
          ["change", ["b", "a"]],
          ["change", ["a"]],
        ]);
      },
      status: "holds",
    } satisfies ToolbarEntry;
  })(),
  (() => {
    const { fixture, taken } = recorded((record) =>
      choice({ type: "single", value: "a", onChange: record("change") }),
    );
    return {
      id: "Toolbar.toggle-group.controlled",
      says: "with value a press asks through onChange and changes nothing until value does, and null turns every item off",
      about: "prop value",
      fixture,
      assert: async ({ all, update }) => {
        taken();
        await clicked(all(items)[1]);
        expect(taken(), "asked").toEqual([["change", "b"]]);
        expect(isPressed(all(items)), "before value").toEqual(["true", "false", "false"]);
        update({ value: "b" }, 1);
        expect(isPressed(all(items)), "after value").toEqual(["false", "true", "false"]);
        update({ value: null }, 1);
        expect(isPressed(all(items)), "null").toEqual(["false", "false", "false"]);
      },
      status: "holds",
    } satisfies ToolbarEntry;
  })(),
  {
    id: "Toolbar.toggle-group.default",
    says: "defaultValue is on at first, and a later one changes nothing",
    about: "prop defaultValue",
    fixture: choice({ type: "single", defaultValue: "c" }),
    assert: ({ all, update }) => {
      expect(isPressed(all(items)), "at first").toEqual(["false", "false", "true"]);
      update({ defaultValue: "a" }, 1);
      expect(isPressed(all(items)), "later").toEqual(["false", "false", "true"]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.toggle-group.shape",
    says: "a list given to a single group turns on its first value, and one value given to a multiple group turns on that one",
    about: "prop value",
    fixture: choice({ type: "single", value: ["b", "c"] }),
    assert: ({ all, update }) => {
      expect(isPressed(all(items)), "a list").toEqual(["false", "true", "false"]);
      update({ type: "multiple", value: "c" }, 1);
      expect(isPressed(all(items)), "one value").toEqual(["false", "false", "true"]);
    },
    status: "holds",
  },
  {
    id: "Toolbar.toggle-group.disabled",
    says: "disabled on the group disables every item, and on an item that one, and a press of it changes nothing",
    about: "prop disabled",
    fixture: choice({ type: "single" }, "b"),
    assert: async ({ all, update }) => {
      const disabled = () => all(items).map((each) => each.hasAttribute("data-disabled"));
      expect(disabled(), "one item").toEqual([false, true, false]);
      expect(allOf(all(items), "disabled"), "the attribute").toEqual([null, "", null]);
      all(items)[1].click();
      update({ disabled: true }, 1);
      expect(disabled(), "the group").toEqual([true, true, true]);
      all(items)[0].click();
      await atRest();
      expect(isPressed(all(items)), "pressed").toEqual(["false", "false", "false"]);
      update({ disabled: false }, 1);
      expect(disabled(), "disabled={false}").toEqual([false, true, false]);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) =>
      toolbar({}, [
        unbuilt("ToolbarToggleGroup", { type: "single", onChange: record("change") }, [
          unbuilt("ToolbarToggleItem", { value: "a", onClick: record("click") }, "A"),
        ]),
      ]),
    );
    return {
      id: "Toolbar.toggle-item.order",
      says: "a click on an item calls onChange of its group first, then its own onClick",
      about: "export ToolbarToggleItem",
      fixture,
      assert: async ({ at }) => {
        taken();
        await clicked(at(items));
        expect(taken(), "calls").toEqual([["change", "a"], "click"]);
      },
      status: "holds",
    } satisfies ToolbarEntry;
  })(),
  {
    id: "Toolbar.accessibility.axe",
    says: "a toolbar of a toggle, a link, a divider and a group of items has no accessibility violation",
    about: "every part",
    fixture: toolbar({}, [
      toggle({ active: true }),
      toggle({ component: "a", href: "#toolbar" }, "Help"),
      unbuilt("ToolbarDivider", {}),
      unbuilt("ToolbarToggleGroup", { type: "single", "aria-label": "Align", defaultValue: "a" }, [
        unbuilt("ToolbarToggleItem", { value: "a" }, "A"),
        unbuilt("ToolbarToggleItem", { value: "b" }, "B"),
      ]),
    ]),
    assert: async ({ axe, update }) => {
      expect(await axe(), "horizontal").toEqual([]);
      update({ orientation: "vertical" });
      expect(await axe(), "vertical").toEqual([]);
    },
    status: "holds",
  },
];

const { vars, "static varsResolver": varsResolver, ...withoutVariables } = layoutStatuses;

const suiteStatuses = {
  ...withoutVariables,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const whole = memberSuite({
  component: "Toolbar",
  id: (of) => `Toolbar.${of}` as ContractId,
  reference,
  fixture: (props) =>
    toolbar(props, [
      toggle(),
      unbuilt("ToolbarDivider", {}),
      unbuilt("ToolbarGroup", {}, [toggle()]),
    ]),
  statuses: {
    ...suiteStatuses,
    vars,
    "static varsResolver": varsResolver,
    variant: "Button 3",
  },
});

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberProps = {
  ToolbarDivider: {},
  ToolbarGroup: { children: "Content" },
  ToolbarToggle: { children: "Bold" },
  ToolbarToggleGroup: { type: "single", children: "Content" },
  ToolbarToggleItem: { value: "a", children: "A" },
} as const satisfies Record<(typeof reference.exports)[number], Props>;

type Member = keyof typeof memberProps;

const memberNames = Object.keys(memberProps) as Member[];

const around = (name: Member, given: Props): Fixture => {
  const member = unbuilt(name, { ...memberProps[name], ...given });
  return toolbar(
    {},
    name === "ToolbarToggleItem"
      ? [unbuilt("ToolbarToggleGroup", { type: "single" }, [member])]
      : [member],
  );
};

const memberSuites = memberNames.flatMap((name): MemberEntry[] => {
  const member = name.slice("Toolbar".length);
  const area = member.replaceAll(/(?<=[a-z])[A-Z]/g, (letter) => `-${letter}`).toLowerCase();
  const written = name === "ToolbarToggleItem" ? (["ToolbarToggleGroup", name] as const) : [name];
  return [
    ...memberSuite({
      component: name,
      id: (of) => `Toolbar.${area}-${of}` as ContractId,
      reference: memberReference,
      fixture: (props) => around(name, props),
      statuses: suiteStatuses,
    }).map((entry) => onMember(name, written, entry)),
    outsideItsRoot(
      name,
      `Toolbar.${member}`,
      name === "ToolbarToggleItem" ? "Toolbar.ToggleGroup" : "Toolbar",
      `Toolbar.${area}-context.outside` as ContractId,
    ),
  ];
});

export const toolbarSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...rootEntries,
    ...colourEntries,
    ...toggleEntries,
    ...groupEntries,
    ...whole,
    ...memberSuites,
  ],
};
