import { expect } from "vite-plus/test";
import {
  computed,
  computedAs,
  elementRoot,
  paletteNames,
  radiusLengths,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type Props,
  type Reference,
} from "#/spec/format.ts";
import { sharedSuite, still } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "active",
    "defaultActive",
    "onActiveChange",
    "disabled",
    "size",
    "radius",
    "autoWidth",
    "color",
    "variant",
    "autoContrast",
    "component",
    "renderRoot",
    "children",
  ],
  parts: ["root"],
  variables: [
    "--toggle-size",
    "--toggle-radius",
    "--toggle-active-bg",
    "--toggle-active-hover",
    "--toggle-active-color",
  ],
  exports: [],
} as const satisfies Reference;

type ToggleEntry = FunctionEntry<typeof reference>;

const label = "Bold";
const toggle = (props: Props = {}) => unbuilt("Toggle", props, label);
const { olive, salmon } = testColours;

const stateOf = (root: HTMLElement) => ({
  pressed: root.getAttribute("aria-pressed"),
  data: root.hasAttribute("data-active"),
});
const on = { pressed: "true", data: true } as const;
const off = { pressed: "false", data: false } as const;

const settled = () => new Promise<void>((done) => setTimeout(done));

async function clicked(root: HTMLElement): Promise<MouseEvent> {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  root.dispatchEvent(event);
  await settled();
  return event;
}

function recorded(props: (record: (call: unknown) => void) => Props) {
  const calls: unknown[] = [];
  return {
    fixture: toggle(props((call) => calls.push(call))),
    taken: () => calls.splice(0),
  };
}

const paint = (root: HTMLElement) =>
  ["background-color", "color"].map((property) => computed(root, property));

const sides = (root: HTMLElement) => [computed(root, "width"), computed(root, "height")];

const stateEntries: ToggleEntry[] = [
  {
    id: "Toggle.active.unset",
    says: 'with neither active nor defaultActive it is off: aria-pressed="false" and no data-active',
    about: "prop active",
    fixture: toggle(),
    assert: ({ root }) => {
      expect(stateOf(root), "at first").toEqual(off);
    },
    status: "holds",
  },
  {
    id: "Toggle.active.data",
    says: 'active writes aria-pressed="true" and data-active, and false writes aria-pressed="false" and no data-active',
    about: "prop active",
    fixture: toggle({ active: true }),
    assert: ({ root, update }) => {
      expect(stateOf(root), "active").toEqual(on);
      update({ active: false });
      expect(stateOf(root), "active={false}").toEqual(off);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) => ({ onActiveChange: record }));
    return {
      id: "Toggle.active.uncontrolled",
      says: "with no active each click turns it over and calls onActiveChange once with the new state",
      about: "prop onActiveChange",
      fixture,
      assert: async ({ root }) => {
        taken();
        await clicked(root);
        expect(stateOf(root), "after one click").toEqual(on);
        expect(taken(), "calls of the first click").toEqual([true]);
        await clicked(root);
        expect(stateOf(root), "after two clicks").toEqual(off);
        expect(taken(), "calls of the second click").toEqual([false]);
      },
      status: "holds",
    } satisfies ToggleEntry;
  })(),
  (() => {
    const { fixture, taken } = recorded((record) => ({ active: false, onActiveChange: record }));
    return {
      id: "Toggle.active.controlled",
      says: "with active a click calls onActiveChange with the opposite and changes nothing until active does",
      about: "prop active",
      fixture,
      assert: async ({ root, update }) => {
        taken();
        await clicked(root);
        await clicked(root);
        expect(taken(), "each click asks").toEqual([true, true]);
        expect(stateOf(root), "after two clicks").toEqual(off);
        update({ active: true });
        expect(stateOf(root), "after active").toEqual(on);
        expect(taken(), "calls of a changed prop").toEqual([]);
      },
      status: "holds",
    } satisfies ToggleEntry;
  })(),
  {
    id: "Toggle.active.to-uncontrolled",
    says: "active going to undefined gives the state back to the Toggle, at its defaultActive, and a click then turns it over",
    about: "prop active",
    fixture: toggle({ defaultActive: true, active: false }),
    assert: async ({ root, update }) => {
      expect(stateOf(root), "controlled").toEqual(off);
      update({ active: undefined });
      expect(stateOf(root), "active={undefined}").toEqual(on);
      await clicked(root);
      expect(stateOf(root), "after a click").toEqual(off);
    },
    status: "holds",
    decision: "Q445",
  },
  {
    id: "Toggle.active.to-controlled",
    says: "active given to a Toggle that was turned on wins over that state, which comes back with undefined",
    about: "prop active",
    fixture: toggle(),
    assert: async ({ root, update }) => {
      await clicked(root);
      expect(stateOf(root), "after a click").toEqual(on);
      update({ active: false });
      expect(stateOf(root), "active={false}").toEqual(off);
      update({ active: undefined });
      expect(stateOf(root), "active={undefined}").toEqual(on);
    },
    status: "holds",
    decision: "Q445",
  },
  {
    id: "Toggle.default-active.first",
    says: "defaultActive is the state at first, and a later change of it changes nothing",
    about: "prop defaultActive",
    fixture: toggle({ defaultActive: true }),
    assert: ({ root, update }) => {
      expect(stateOf(root), "defaultActive").toEqual(on);
      update({ defaultActive: false });
      expect(stateOf(root), "a later defaultActive").toEqual(on);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) => ({
      onActiveChange: (active: boolean) => record(["onActiveChange", active]),
      onClick: (event: Event) => record(["onClick", event.type]),
    }));
    return {
      id: "Toggle.click.order",
      says: "a click calls onActiveChange first, then onClick with the event",
      about: "prop onActiveChange",
      fixture,
      assert: async ({ root }) => {
        taken();
        await clicked(root);
        expect(taken(), "calls").toEqual([
          ["onActiveChange", true],
          ["onClick", "click"],
        ]);
      },
      status: "holds",
    } satisfies ToggleEntry;
  })(),
  {
    id: "Toggle.click.prevented",
    says: "an onClick that prevents the event's default does not stop the change",
    about: "prop onActiveChange",
    fixture: toggle({ onClick: (event: Event) => event.preventDefault() }),
    assert: async ({ root }) => {
      const event = await clicked(root);
      expect(event.defaultPrevented, "prevented").toBe(true);
      expect(stateOf(root), "after the click").toEqual(on);
    },
    status: "holds",
  },
  {
    id: "Toggle.click.native-keys",
    says: "a native button leaves Enter and Space to the browser, whose click is the one change they make",
    about: "prop component",
    fixture: toggle(),
    assert: async ({ root }) => {
      for (const key of ["Enter", " "]) {
        for (const type of ["keydown", "keyup"]) {
          const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true });
          root.dispatchEvent(event);
          expect(event.defaultPrevented, `${type} of ${JSON.stringify(key)}`).toBe(false);
        }
      }
      await settled();
      expect(stateOf(root), "without the browser's click").toEqual(off);
    },
    status: "holds",
  },
  {
    id: "Toggle.click.form",
    says: "a click on a Toggle in a form does not submit it",
    about: "prop component",
    fixture: unbuilt("Box", { component: "form" }, [toggle()]),
    assert: async ({ root, at }) => {
      let submitted = 0;
      root.addEventListener("submit", (event) => {
        event.preventDefault();
        submitted += 1;
      });
      const button = at({ of: "Toggle", part: "root" });
      await clicked(button);
      expect(stateOf(button), "after the click").toEqual(on);
      expect(submitted, "submits").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Toggle.aria-pressed.given",
    says: "a given aria-pressed, data-active or data-auto-width, as a prop or through attributes, does not replace the Toggle's own",
    about: "prop active",
    fixture: toggle({
      "aria-pressed": "true",
      "data-active": true,
      attributes: { root: { "aria-pressed": "true", "data-active": "", "data-auto-width": "" } },
    }),
    assert: ({ root }) => {
      expect(stateOf(root), "off").toEqual(off);
      expect(root.hasAttribute("data-auto-width"), "data-auto-width").toBe(false);
    },
    status: "holds",
  },
];

const disabledEntry = (root: "link" | "renderRoot"): ToggleEntry => {
  const calls: string[] = [];
  const given = root === "link" ? { component: "a", href: "#toggle" } : { renderRoot: linkRoot };
  return {
    id: root === "link" ? "Toggle.disabled.link" : "Toggle.disabled.render-root",
    says: `disabled on ${root === "link" ? "a link" : "a link renderRoot returns"} writes aria-disabled, data-disabled and tabindex="-1" and no disabled, and a click calls nothing and does not follow it`,
    about: root === "link" ? "prop disabled" : "prop renderRoot",
    fixture: toggle({
      ...given,
      disabled: true,
      onClick: () => calls.push("onClick"),
      onActiveChange: () => calls.push("onActiveChange"),
    }),
    assert: async ({ root: element }) => {
      calls.length = 0;
      expect(element.localName, "the root").toBe("a");
      expect(element.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      expect(element.hasAttribute("data-disabled"), "data-disabled").toBe(true);
      expect(element.getAttribute("tabindex"), "tabindex").toBe("-1");
      expect(element.hasAttribute("disabled"), "disabled").toBe(false);
      const event = await clicked(element);
      expect(event.defaultPrevented, "the link is not followed").toBe(true);
      expect(calls, "calls").toEqual([]);
      expect(stateOf(element), "after the click").toEqual(off);
    },
    status: "holds",
  };
};

const disabledEntries: ToggleEntry[] = [
  {
    id: "Toggle.disabled.attribute",
    says: 'disabled writes disabled, aria-disabled="true", data-disabled and tabindex="-1" on a native button, and false takes all four away',
    about: "prop disabled",
    fixture: toggle({ disabled: true }),
    assert: ({ root, update }) => {
      const written = () =>
        ["disabled", "aria-disabled", "data-disabled", "tabindex"].map((name) =>
          root.getAttribute(name),
        );
      expect(written(), "disabled").toEqual(["", "true", "", "-1"]);
      update({ disabled: false });
      expect(written(), "disabled={false}").toEqual([null, null, null, null]);
    },
    status: "holds",
  },
  (() => {
    const { fixture, taken } = recorded((record) => ({
      disabled: true,
      onClick: () => record("onClick"),
      onActiveChange: () => record("onActiveChange"),
    }));
    return {
      id: "Toggle.disabled.click",
      says: "a click on a disabled Toggle calls neither onActiveChange nor onClick and changes nothing, and one after disabled={false} does both",
      about: "prop disabled",
      fixture,
      assert: async ({ root, update }) => {
        taken();
        root.click();
        await clicked(root);
        expect(taken(), "calls while disabled").toEqual([]);
        expect(stateOf(root), "while disabled").toEqual(off);
        update({ disabled: false });
        await clicked(root);
        expect(taken(), "calls after").toEqual(["onActiveChange", "onClick"]);
        expect(stateOf(root), "after").toEqual(on);
      },
      status: "holds",
    } satisfies ToggleEntry;
  })(),
  disabledEntry("link"),
  disabledEntry("renderRoot"),
  {
    id: "Toggle.disabled.data-disabled",
    says: "a given data-disabled or aria-disabled is dropped: only disabled makes a Toggle look or act disabled",
    about: "prop disabled",
    fixture: toggle({ "data-disabled": true, "aria-disabled": "true" }),
    assert: async ({ root }) => {
      expect(root.hasAttribute("data-disabled"), "data-disabled").toBe(false);
      expect(root.hasAttribute("aria-disabled"), "aria-disabled").toBe(false);
      await clicked(root);
      expect(stateOf(root), "after a click").toEqual(on);
    },
    status: "holds",
  },
  {
    id: "Toggle.disabled.keeps-state",
    says: "a Toggle that is on stays on while it is disabled",
    about: "prop disabled",
    fixture: toggle({ defaultActive: true }),
    assert: ({ root, update }) => {
      update({ disabled: true });
      expect(stateOf(root), "disabled").toEqual(on);
    },
    status: "holds",
  },
  {
    id: "Toggle.tab-index.given",
    says: "a given tabindex is on the root, and disabled puts -1 in its place",
    about: "prop disabled",
    fixture: toggle({ tabindex: 0 }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("tabindex"), "tabindex").toBe("0");
      update({ disabled: true });
      expect(root.getAttribute("tabindex"), "disabled").toBe("-1");
      update({ disabled: false });
      expect(root.getAttribute("tabindex"), "disabled={false}").toBe("0");
      update({ tabindex: undefined, attributes: { root: { tabindex: 3 } } });
      expect(root.getAttribute("tabindex"), "through attributes").toBe("3");
      update({ attributes: undefined });
      expect(root.hasAttribute("tabindex"), "none").toBe(false);
    },
    status: "holds",
  },
];

const rootOwnEntries: ToggleEntry[] = [
  {
    id: "Toggle.root.children",
    says: "children render inside the root",
    about: "prop children",
    fixture: toggle(),
    assert: ({ root }) => {
      expect(root.textContent, "children").toBe(label);
    },
    status: "holds",
  },
  {
    id: "Toggle.component.default",
    says: "with no component the root is a native button",
    about: "prop component",
    fixture: toggle(),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("button");
      expect(root.hasAttribute("role"), "role").toBe(false);
      expect(root.hasAttribute("tabindex"), "tabindex").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Toggle.type.default",
    says: 'a native button has type="button"',
    about: "prop component",
    fixture: toggle(),
    assert: ({ root }) => {
      expect(root.getAttribute("type"), "type").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Toggle.type.given",
    says: 'a given type is on the root, and undefined leaves type="button"',
    about: "prop component",
    fixture: toggle({ type: "submit" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("type"), "a given type").toBe("submit");
      update({ type: undefined });
      expect(root.getAttribute("type"), "a type of undefined").toBe("button");
    },
    status: "holds",
  },
  {
    id: "Toggle.component.element",
    says: 'as component="a" the root is a link that keeps its href, has no type and no underline',
    about: "prop component",
    fixture: toggle({ component: "a", href: "#toggle" }),
    assert: ({ root }) => {
      expect(root.localName, "the root").toBe("a");
      expect(root.getAttribute("href"), "href").toBe("#toggle");
      expect(root.hasAttribute("type"), "type").toBe(false);
      expect(computed(root, "text-decoration-line"), "underline").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Toggle.component.link",
    says: "a link turns over on each click, with aria-pressed and no role or tabindex of its own",
    about: "prop component",
    fixture: toggle({ component: "a", href: "#toggle" }),
    assert: async ({ root }) => {
      root.addEventListener("click", (event) => event.preventDefault());
      expect(root.hasAttribute("role"), "role").toBe(false);
      expect(root.hasAttribute("tabindex"), "tabindex").toBe(false);
      await clicked(root);
      expect(stateOf(root), "after one click").toEqual(on);
      await clicked(root);
      expect(stateOf(root), "after two clicks").toEqual(off);
    },
    status: "holds",
  },
  {
    id: "Toggle.component.function",
    says: "component given a function renders what it returns, given the attributes and the class of the root, and no type",
    about: "prop component",
    fixture: toggle({ component: elementRoot("article"), "data-given": "given" }),
    assert: ({ root, classOf }) => {
      expect(root.localName, "the root").toBe("article");
      expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
      expect(root.getAttribute("aria-pressed"), "aria-pressed").toBe("false");
      expect(root.hasAttribute("type"), "type").toBe(false);
      expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
    },
    status: "holds",
  },
  {
    id: "Toggle.render-root.type",
    says: 'a button that renderRoot returns with the props it is given has type="button"',
    about: "prop renderRoot",
    fixture: toggle({ renderRoot: elementRoot("button") }),
    assert: ({ root }) => {
      expect(root.getAttribute("type"), "type").toBe("button");
    },
    status: "holds",
    decision: "Q452",
  },
  (() => {
    const { fixture, taken } = recorded((record) => ({
      onFocus: () => record("focus"),
      onClick: () => record("click"),
      onBlur: () => record("blur"),
    }));
    return {
      id: "Toggle.events.handlers",
      says: "onFocus, onClick and onBlur are each called once as the root takes focus, is clicked and loses focus",
      about: "every part",
      fixture,
      assert: ({ root }) => {
        taken();
        root.focus();
        root.click();
        root.blur();
        expect(taken(), "calls").toEqual(["focus", "click", "blur"]);
      },
      status: "holds",
    } satisfies ToggleEntry;
  })(),
  {
    id: "Toggle.accessibility.axe",
    says: "a Toggle named by its children, on or off, and one named by aria-label have no accessibility violation",
    about: "every part",
    fixture: toggle(),
    assert: async ({ update, axe }) => {
      expect(await axe(), "off").toEqual([]);
      update({ active: true });
      expect(await axe(), "on").toEqual([]);
      update({ children: undefined, "aria-label": label });
      expect(await axe(), "named by aria-label").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Toggle.unstyled.keeps",
    says: "unstyled drops the look and keeps the stable class, the type, the state and the data attributes",
    about: "every part",
    fixture: toggle({ unstyled: true, active: true, ...still }),
    assert: ({ root, container, classOf }) => {
      const native = document.createElement("button");
      container.append(native);
      const browserLook = computed(native, "background-color");
      native.remove();
      expect(computed(root, "background-color"), "the look").toBe(browserLook);
      expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      expect(root.getAttribute("type"), "type").toBe("button");
      expect(stateOf(root), "the state").toEqual(on);
      expect(root.getAttribute("data-variant"), "data-variant").toBe("light");
    },
    status: "holds",
  },
];

const colourVariables = [
  ["bg", "background-color"],
  ["color", "color"],
] as const;

const colourEntries: ToggleEntry[] = [
  {
    id: "Toggle.variant.unset",
    says: 'with no variant the root has data-variant="light"',
    about: "prop variant",
    fixture: toggle(),
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe("light");
    },
    status: "holds",
  },
  ...(["light", "filled"] as const).map((variant): ToggleEntry => ({
    id: `Toggle.variant.${variant}`,
    says: `variant="${variant}" writes data-variant="${variant}" on the root`,
    about: "prop variant",
    fixture: toggle({ variant }),
    assert: ({ root }) => {
      expect(root.getAttribute("data-variant"), "data-variant").toBe(variant);
    },
    status: "holds",
  })),
  ...colourVariables.map(([name, property]): ToggleEntry => ({
    id: `Toggle.color.variable-${name}`,
    says: `--toggle-active-${name} holds the ${property} of an active Toggle, and vars gives another`,
    about: `variable --toggle-active-${name}`,
    fixture: toggle({ variant: "filled", color: "red", active: true, ...still }),
    assert: ({ root, update }) => {
      const own = computed(root, property);
      expect(computedAs(property, computed(root, `--toggle-active-${name}`)), "its value").toBe(
        own,
      );
      update({ vars: () => ({ root: { [`--toggle-active-${name}`]: salmon } }) });
      expect(computed(root, property), "vars").toBe(salmon);
    },
    status: "holds",
  })),
  {
    id: "Toggle.color.variable-hover",
    says: "--toggle-active-hover holds a colour of its own for the background of a hovered active Toggle",
    about: "variable --toggle-active-hover",
    fixture: toggle({ variant: "filled", color: "red" }),
    assert: ({ root, update }) => {
      const hover = () => computedAs("background-color", computed(root, "--toggle-active-hover"));
      const red = hover();
      expect(red, "beside the background").not.toBe(
        computedAs("background-color", computed(root, "--toggle-active-bg")),
      );
      update({ color: "green" });
      expect(hover(), "of another color").not.toBe(red);
    },
    status: "holds",
  },
  {
    id: "Toggle.color.off",
    says: "color and variant do not paint a Toggle that is off",
    about: "prop color",
    fixture: toggle({ ...still }),
    assert: ({ root, update }) => {
      const plain = paint(root);
      update({ color: "red", variant: "filled" });
      expect(paint(root), "off").toEqual(plain);
      update({ active: true });
      expect(paint(root), "on").not.toEqual(plain);
    },
    status: "holds",
  },
  {
    id: "Toggle.color.unset",
    says: "an active Toggle with no color is painted in the primary colour, blue",
    about: "prop color",
    fixture: toggle({ active: true, ...still }),
    assert: ({ root, update }) => {
      const unset = paint(root);
      update({ color: "blue" });
      expect(paint(root), "blue").toEqual(unset);
      update({ color: "red" });
      expect(paint(root), "red").not.toEqual(unset);
    },
    status: "holds",
  },
  {
    id: "Toggle.color.palettes",
    says: "every palette name paints an active Toggle in a colour of its own, in each variant",
    about: "prop color",
    fixture: toggle({ active: true, ...still }),
    assert: ({ root, update }) => {
      for (const variant of ["light", "filled"]) {
        const painted = paletteNames.map((color) => {
          update({ variant, color });
          return computed(root, "background-color");
        });
        expect(new Set(painted).size, variant).toBe(paletteNames.length);
      }
    },
    status: "holds",
  },
  {
    id: "Toggle.color.value",
    says: "color paints an active filled Toggle in a CSS colour or a palette's shade",
    about: "prop color",
    fixture: toggle({ active: true, variant: "filled", color: olive, ...still }),
    assert: ({ root, update }) => {
      expect(computed(root, "background-color"), "a CSS colour").toBe(olive);
      update({ color: "red.8" });
      const shade = computed(root, "background-color");
      expect(shade, "a shade").not.toBe(olive);
      update({ color: "red" });
      expect(computed(root, "background-color"), "the palette's own").not.toBe(shade);
    },
    status: "holds",
  },
  {
    id: "Toggle.auto-contrast.default",
    says: "autoContrast is on unless false is given: the text of an active filled yellow Toggle is the one it picks",
    about: "prop autoContrast",
    fixture: toggle({ active: true, variant: "filled", color: "yellow" }),
    assert: ({ root, update }) => {
      const unset = computed(root, "color");
      update({ autoContrast: false });
      expect(computed(root, "color"), "without it").not.toBe(unset);
      update({ autoContrast: true });
      expect(computed(root, "color"), "with it").toBe(unset);
    },
    status: "holds",
  },
];

const sizeEntries: ToggleEntry[] = [
  {
    id: "Toggle.size.scale",
    says: "each size from xs to xl makes the root a square of its own, as high as a Button of that size, and no size one of sm",
    about: "prop size",
    fixture: unbuilt("Box", {}, [toggle(), unbuilt("Button", {}, label)]),
    assert: ({ at, update }) => {
      const root = at({ of: "Toggle", part: "root" });
      const button = at({ of: "Button", part: "root" });
      update({ size: "sm" }, 2);
      const seen = [undefined, "xs", "sm", "md", "lg", "xl"].map((size) => {
        update({ size }, 1);
        update({ size: size ?? "sm" }, 2);
        const height = computed(button, "height");
        expect(sides(root), String(size)).toEqual([height, height]);
        return height;
      });
      expect(new Set(seen).size, "heights").toBe(5);
    },
    status: "holds",
  },
  {
    id: "Toggle.size.named",
    says: 'size="lg" writes data-size="lg" on the root, and no size writes none',
    about: "prop size",
    fixture: toggle({ size: "lg" }),
    assert: ({ root, update }) => {
      expect(root.getAttribute("data-size"), "data-size").toBe("lg");
      update({ size: undefined });
      expect(root.hasAttribute("data-size"), "data-size with no size").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Toggle.size.length",
    says: "a size of 40 or 2.5rem gives the root that width and height",
    about: "prop size",
    fixture: toggle({ size: 40 }),
    assert: ({ root, update }) => {
      expect(sides(root), "a number of pixels").toEqual(["40px", "40px"]);
      update({ size: "2.5rem" });
      expect(sides(root), "a CSS length").toEqual(["40px", "40px"]);
    },
    status: "holds",
  },
  {
    id: "Toggle.size.smallest",
    says: "a size below 24 pixels gives a square of 24, the smallest target",
    about: "prop size",
    fixture: toggle({ size: 12 }),
    assert: ({ root }) => {
      expect(sides(root), "size={12}").toEqual(["24px", "24px"]);
    },
    status: "holds",
  },
  {
    id: "Toggle.size.variable",
    says: 'size="lg" sets the width and the height through --toggle-size, and vars sets another',
    about: "variable --toggle-size",
    fixture: toggle({ size: "lg" }),
    assert: ({ root, update }) => {
      const length = computedAs("width", computed(root, "--toggle-size"));
      expect(sides(root), "the variable").toEqual([length, length]);
      update({ vars: () => ({ root: { "--toggle-size": "61px" } }) });
      expect(sides(root), "from vars").toEqual(["61px", "61px"]);
    },
    status: "holds",
  },
  {
    id: "Toggle.size.unstyled",
    says: "unstyled drops the look and keeps the variable that size sets",
    about: "prop size",
    fixture: toggle({ unstyled: true, size: 61 }),
    assert: ({ root }) => {
      expect(computedAs("width", computed(root, "--toggle-size")), "--toggle-size").toBe("61px");
      expect(computed(root, "height"), "the look").not.toBe("61px");
    },
    status: "holds",
    decision: "Q439",
  },
  {
    id: "Toggle.auto-width.data",
    says: "autoWidth writes data-auto-width, and false takes it away",
    about: "prop autoWidth",
    fixture: toggle({ autoWidth: true }),
    assert: ({ root, update }) => {
      expect(root.hasAttribute("data-auto-width"), "autoWidth").toBe(true);
      update({ autoWidth: false });
      expect(root.hasAttribute("data-auto-width"), "autoWidth={false}").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Toggle.auto-width.width",
    says: "autoWidth makes the root as wide as its content and its padding, and without it the root stays a square",
    about: "prop autoWidth",
    fixture: unbuilt("Toggle", { autoWidth: true }, "A long label"),
    assert: ({ root, update }) => {
      const wide = root.offsetWidth;
      const text = document.createRange();
      text.selectNodeContents(root);
      const padding = 2 * Number.parseFloat(computed(root, "padding-left"));
      expect(padding, "padding").toBeGreaterThan(0);
      expect(
        Math.abs(wide - text.getBoundingClientRect().width - padding),
        "its content and its padding",
      ).toBeLessThan(1);
      update({ autoWidth: false });
      expect(root.offsetWidth, "a square").toBe(root.offsetHeight);
    },
    status: "holds",
  },
  {
    id: "Toggle.radius.scale",
    says: "each radius from xs to xl gives the root that step of the radius scale, and 10 gives it 10 pixels",
    about: "prop radius",
    fixture: toggle(),
    assert: ({ root, update }) => {
      for (const [radius, length] of [...Object.entries(radiusLengths), [10, "10px"] as const]) {
        update({ radius });
        expect(computed(root, "border-top-left-radius"), String(radius)).toBe(length);
      }
    },
    status: "holds",
  },
  {
    id: "Toggle.radius.variable",
    says: 'radius="lg" sets the root\'s radius through --toggle-radius, and vars sets another',
    about: "variable --toggle-radius",
    fixture: toggle({ radius: "lg" }),
    assert: ({ root, update }) => {
      expect(computedAs("width", computed(root, "--toggle-radius")), "the variable").toBe(
        radiusLengths.lg,
      );
      update({ vars: () => ({ root: { "--toggle-radius": "27px" } }) });
      expect(computed(root, "border-top-left-radius"), "from vars").toBe("27px");
    },
    status: "holds",
  },
  {
    id: "Toggle.radius.unset",
    says: "with no radius --toggle-radius is unset and the root takes the theme's default radius",
    about: "prop radius",
    fixture: { ...toggle(), provider: { unbuilt: { theme: { defaultRadius: "xs" } } } },
    assert: ({ root }) => {
      expect(computed(root, "--toggle-radius"), "--toggle-radius").toBe("");
      expect(computed(root, "border-top-left-radius"), "the radius").toBe(radiusLengths.xs);
    },
    status: "holds",
  },
];

export const toggleSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Toggle",
      reference,
      fixture: toggle,
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "Button 3",
        size: "holds",
        vars: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        renderRoot: "holds",
        "static classes": "holds",
        "static varsResolver": "foundations 20",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("Toggle", toggle),
    ...stateEntries,
    ...disabledEntries,
    ...rootOwnEntries,
    ...colourEntries,
    ...sizeEntries,
  ],
};
