import { expect } from "vite-plus/test";
import {
  pickButton,
  type ComboboxEntry,
  dropdownOf,
  field,
  holds,
  key,
  marked,
  option,
  page,
  shows,
  targetOf,
  withStore,
} from "#/spec/combobox-reference.ts";
import {
  expectRefusedOutside,
  fixture,
  givesBackItsEntry,
  unbuilt,
  soon,
} from "#/spec/fixtures.ts";
import type { ContractId, Fixture, Node, Props, Rendered } from "#/spec/format.ts";
import { refusedChildren } from "#/spec/refused-children.ts";

const targets = {
  ComboboxTarget: "target",
  ComboboxEventsTarget: "events-target",
  ComboboxDropdownTarget: "dropdown-target",
} as const;

type Target = keyof typeof targets;

const memberOf = (name: Target) => `Combobox.${name.slice("Combobox".length)}`;

const idOf = (name: Target, what: string) => `Combobox.${targets[name]}.${what}` as ContractId;

const elsewhere = {
  position: "fixed",
  left: "20px",
  top: "20px",
  width: "160px",
  height: "30px",
} as const;

const options = [option("Apple"), option("Banana")];

const list = unbuilt("ComboboxDropdown", {}, [
  unbuilt("ComboboxOptions", { "aria-label": "Fruit" }, options),
]);

function around(
  name: Target,
  given: Props,
  child: Node<"Box"> | Node<"InputBase"> | undefined,
  { fixed, ...props }: Props & { readonly fixed?: Props } = {},
): Fixture {
  const own = {
    ...unbuilt(name, given, child === undefined ? undefined : [child]),
    ...(fixed === undefined ? {} : { withProps: fixed }),
  };
  const others: Readonly<Record<Target, readonly Fixture[]>> = {
    ComboboxTarget: [own],
    ComboboxEventsTarget: [
      unbuilt("ComboboxDropdownTarget", {}, [unbuilt("Box", { style: elsewhere }, "Place")]),
      own,
    ],
    ComboboxDropdownTarget: [own, unbuilt("ComboboxEventsTarget", {}, [field()])],
  };
  return unbuilt("Combobox", { withinPortal: false, ...props }, [...others[name], list]);
}

function isPlacedBy(rendered: Pick<Rendered, "at">, target: Element): void {
  const [placed, by] = [dropdownOf(rendered), target].map((each) => each.getBoundingClientRect());
  expect([placed?.left, placed?.top]).toEqual([
    expect.closeTo(by?.left ?? 0, 0),
    expect.closeTo((by?.bottom ?? 0) + 8, 0),
  ]);
}

const placeOf = ({ container }: Pick<Rendered, "container">) => {
  const found = [...container.querySelectorAll("div")].find(
    ({ textContent }) => textContent === "Place",
  );
  if (found === undefined) throw new Error("The fixture holds no other target.");
  return found;
};

type ChildProps = Readonly<Record<string, unknown>> & { readonly ref: readonly unknown[] };

function ownElement(given: ChildProps): HTMLElement {
  const made = document.createElement("input");
  made.ariaLabel = "Own";
  Object.assign(made.style, elsewhere);
  const { onKeyDown } = given;
  for (const [name, value] of Object.entries(given)) {
    if (typeof value === "string") made.setAttribute(name, value);
  }
  made.addEventListener("keydown", (event) => {
    if (typeof onKeyDown === "function") Reflect.apply(onKeyDown, made, [event]);
  });
  for (const ref of given.ref) Reflect.apply(Object(ref), undefined, [made]);
  return made;
}

const ofItself = (name: Target): readonly ComboboxEntry[] => [
  holds({
    id: idOf(name, "many"),
    says: `${memberOf(name)} refuses text, a number, two elements and nothing, and names itself and what it takes`,
    about: `export ${name}`,
    fixture: fixture("Box", {}, [fixture("Box", {}, "Inside")]),
    assert: (rendered) => {
      for (const message of refusedChildren(rendered, "Combobox", name)) {
        expect(message).toContain(`${memberOf(name)} takes one element`);
      }
    },
  }),
  holds({
    id: idOf(name, "context"),
    says: `${memberOf(name)} outside a Combobox throws an error that names both`,
    about: `export ${name}`,
    fixture: fixture("Box", {}),
    assert: (rendered) =>
      expectRefusedOutside(rendered, name, { member: memberOf(name), root: "Combobox" }),
  }),
  holds({
    id: idOf(name, "statics"),
    says: `${memberOf(name)}.extend gives back the entry it is given, and ${memberOf(name)}.withProps gives a component whose unset props are the ones it fixes`,
    about: `export ${name}`,
    fixture: around(name, {}, pickButton(), { fixed: { "data-fixed": "yes" } }),
    assert: ({ container, exports }) => {
      givesBackItsEntry(exports, name);
      expect(container.querySelector("button")?.dataset.fixed).toBe("yes");
    },
  }),
];

const withKeys = (name: "ComboboxTarget" | "ComboboxEventsTarget"): readonly ComboboxEntry[] => [
  holds({
    id: idOf(name, "element"),
    says:
      name === "ComboboxTarget"
        ? "Combobox.Target adds the ARIA attributes and the keys to the element written in it, which places the dropdown"
        : "Combobox.EventsTarget adds the ARIA attributes and the keys to the element written in it, and Combobox.DropdownTarget's element places the dropdown",
    about: `export ${name}`,
    fixture: around(name, {}, field()),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      expect(target.classList).toContain(rendered.classOf({ of: "Box", part: "root" }));
      expect(target.getAttribute("aria-haspopup")).toBe("listbox");
      key(target, "ArrowDown");
      await shows(rendered);
      expect(marked(rendered)).toEqual([0]);
      await soon(() =>
        isPlacedBy(rendered, name === "ComboboxTarget" ? target : placeOf(rendered)),
      );
    },
  }),
  holds({
    id: idOf(name, "field"),
    says: `${memberOf(name)} puts them on the field of the input component written in it, which keeps its own handlers and takes the focus from focusTarget, and its class on the component's root`,
    about: `export ${name}`,
    fixture: page,
    assert: async (rendered) => {
      const seen: string[] = [];
      const { store } = withStore(rendered, {}, (given) =>
        around(
          name,
          { class: "given" },
          unbuilt("InputBase", {
            label: "Fruit",
            rightSection: "Right",
            onKeyDown: ({ key: pressed }: KeyboardEvent) => void seen.push(pressed),
          }),
          { store: given },
        ),
      );
      const target = targetOf(rendered);
      expect(target.tagName).toBe("INPUT");
      expect(rendered.container.querySelectorAll('[aria-haspopup="listbox"]')).toHaveLength(1);
      expect(target.classList).not.toContain("given");
      expect(rendered.container.querySelector(".given")?.classList).toContain(
        rendered.classOf({ of: "InputBase", part: "root" }),
      );
      store.focusTarget();
      await soon(() => expect(document.activeElement).toBe(target));
      key(target, "ArrowDown");
      expect(seen).toEqual(["ArrowDown"]);
      await soon(() => expect(target.getAttribute("aria-activedescendant")).not.toBeNull());
      if (name === "ComboboxTarget") await soon(() => isPlacedBy(rendered, target));
    },
  }),
  holds({
    id: idOf(name, "function"),
    says: `${memberOf(name)} given a function gives it the props to spread on the component it returns`,
    about: `export ${name}`,
    decision: "Q531",
    fixture: around(name, { children: ownElement }, undefined),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      expect(target.ariaLabel).toBe("Own");
      expect(target.getAttribute("aria-haspopup")).toBe("listbox");
      expect(target.getAttribute("autocomplete")).toBe("off");
      key(target, "ArrowDown");
      await shows(rendered);
    },
  }),
  holds({
    id: idOf(name, "defaults"),
    says: `${memberOf(name)} with its child alone answers the keys of a field, is a combobox with aria-haspopup, aria-expanded and aria-autocomplete, and turns the browser's completion off`,
    about: `export ${name}`,
    fixture: around(name, {}, field()),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      expect(
        ["aria-haspopup", "aria-expanded", "aria-autocomplete", "role", "autocomplete"].map(
          (each) => target.getAttribute(each),
        ),
      ).toEqual(["listbox", "false", "list", "combobox", "off"]);
      expect(key(target, " ").defaultPrevented, "Space is the field's").toBe(false);
      expect(key(target, "ArrowDown").defaultPrevented).toBe(true);
      await shows(rendered);
    },
  }),
  holds({
    id: idOf(name, "others"),
    says: `a class, an attribute and an onKeyDown given to ${memberOf(name)} are on the element beside its own, and the handler runs before the keys select`,
    about: `export ${name}`,
    fixture: page,
    assert: (rendered) => {
      const seen: unknown[] = [];
      const { store } = withStore(rendered, { defaultOpened: true }, (given) =>
        around(
          name,
          {
            class: "given",
            "data-given": "yes",
            onKeyDown: () => void seen.push(given.getSelectedOptionIndex()),
          },
          field({ class: "own" }),
          { store: given },
        ),
      );
      const target = targetOf(rendered);
      expect([...target.classList]).toEqual(expect.arrayContaining(["given", "own"]));
      expect(target.dataset.given).toBe("yes");
      key(target, "ArrowDown");
      expect([...seen, store.getSelectedOptionIndex()]).toEqual([-1, 0]);
    },
  }),
];

export const comboboxTargets: readonly ComboboxEntry[] = [
  ...withKeys("ComboboxTarget"),
  ...ofItself("ComboboxTarget"),
  ...withKeys("ComboboxEventsTarget"),
  ...ofItself("ComboboxEventsTarget"),
  holds({
    id: "Combobox.dropdown-target.element",
    says: "Combobox.DropdownTarget's element, or that of a function, places the dropdown, has no ARIA attribute and answers no key",
    about: "export ComboboxDropdownTarget",
    fixture: page,
    assert: async (rendered) => {
      for (const given of [
        [{}, unbuilt("Box", { component: "input", "aria-label": "Own", style: elsewhere })],
        [{ children: ownElement }, undefined],
      ] as const) {
        const shown = withStore(rendered, {}, (store) =>
          around("ComboboxDropdownTarget", given[0], given[1], { store }),
        );
        const target = targetOf(rendered);
        expect(
          target.getAttributeNames().filter((name) => /^(role|aria-(?!label$).*)$/.test(name)),
        ).toEqual([]);
        expect(key(target, "ArrowDown").defaultPrevented).toBe(false);
        shown.store.openDropdown();
        await shows(shown);
        await soon(() => isPlacedBy(shown, target));
        shown.shown.unmount();
      }
    },
  }),
  ...ofItself("ComboboxDropdownTarget"),
];
