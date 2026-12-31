import { expect } from "vite-plus/test";
import { comboboxKeys } from "#/spec/combobox-keys.ts";
import { comboboxMembers, everyPart } from "#/spec/combobox-members.ts";
import { comboboxParts } from "#/spec/combobox-parts.ts";
import {
  pickButton,
  combobox,
  type ComboboxEntry,
  comboboxReference as reference,
  dropdownOf,
  field,
  heldOpen,
  holds,
  isShown,
  key,
  listOf,
  marked,
  once,
  optionAt,
  optionsOf,
  page,
  shows,
  soon,
  targetOf,
  withStore,
} from "#/spec/combobox-reference.ts";
import { comboboxStore, comboboxVirtualStore } from "#/spec/combobox-store.ts";
import { comboboxTargets } from "#/spec/combobox-targets.ts";
import {
  computed,
  fixture,
  givesBackItsEntry,
  staticOf,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Rendered } from "#/spec/format.ts";

const { salmon, olive } = testColours;

const { parts } = reference;

const heard: string[] = [];

const says = (what: string) => () => void heard.push(what);

const eachPart = (value: (part: string) => unknown) =>
  Object.fromEntries(parts.map((part) => [part, value(part)]));

const whole = (props: Props = {}): Fixture => everyPart({}, props);

const opened = (props: Props = {}): Fixture => combobox({ store: heldOpen, ...props });

const boxOf = (element: Element) => element.getBoundingClientRect();

const themed = (entry: Props, shown: Fixture): Fixture => ({
  ...shown,
  provider: { unbuilt: { theme: { components: { Combobox: entry } } } },
});

const lookClasses = (element: HTMLElement) =>
  [...element.classList].filter((name) => !/^(osechi|sx)-/.test(name));

const optionSteps = {
  xs: ["12px", "4px 8px"],
  sm: ["14px", "6px 10px"],
  md: ["16px", "8px 12px"],
  lg: ["18px", "10px 16px"],
  xl: ["20px", "14px 20px"],
  "9px": ["9px", "9px"],
} as const;

const members = [
  "Target",
  "EventsTarget",
  "DropdownTarget",
  "Dropdown",
  "Options",
  "Option",
  "Group",
  "Search",
  "Empty",
  "Header",
  "Footer",
  "Chevron",
  "ClearButton",
  "HiddenInput",
] as const;

function nearTheBottom(above: number) {
  return field({
    style: {
      position: "fixed",
      left: "150px",
      top: `calc(100vh - ${above}px)`,
      width: "200px",
      height: "40px",
    },
  });
}

const roomBelow = (rendered: Rendered) => window.innerHeight - boxOf(dropdownOf(rendered)).top;

const highest = (rendered: Rendered) =>
  Number.parseFloat(dropdownOf(rendered).style.getPropertyValue("--combobox-floating-max-height"));

const itself: readonly ComboboxEntry[] = [
  holds({
    id: "Combobox.aria.axe",
    says: "axe finds nothing on an open Combobox with a labelled field",
    about: "part dropdown",
    fixture: page,
    assert: async (rendered) => {
      const shown = withStore(rendered, {}, (store) => combobox({ store }));
      key(targetOf(shown), "ArrowDown");
      await shows(shown);
      expect(await shown.axe()).toEqual([]);
    },
  }),
  holds({
    id: "Combobox.store.given",
    says: "store opens and closes the dropdown",
    about: "prop store",
    fixture: page,
    assert: async (rendered) => {
      const shown = withStore(rendered);
      shown.store.openDropdown();
      await shows(shown);
      shown.store.closeDropdown();
      await shows(shown, false);
    },
  }),
  holds({
    id: "Combobox.store.own",
    says: "a Combobox given no store keeps one of its own, which ArrowDown opens",
    about: "prop store",
    fixture: combobox(),
    assert: async (rendered) => {
      expect(isShown(rendered)).toBe(false);
      key(targetOf(rendered), "ArrowDown");
      await shows(rendered);
      expect(marked(rendered)).toEqual([0]);
    },
  }),
  holds({
    id: "Combobox.submit.click",
    says: "a press on an option calls onOptionSubmit and leaves the dropdown open",
    about: "prop onOptionSubmit",
    fixture: page,
    assert: async (rendered) => {
      heard.length = 0;
      const shown = withStore(rendered, { defaultOpened: true }, (store) =>
        combobox({ store, onOptionSubmit: (value: unknown) => void heard.push(String(value)) }),
      );
      await shows(shown);
      optionAt(shown, 1).click();
      await once();
      expect(heard).toEqual(["Banana"]);
      expect(isShown(shown)).toBe(true);
    },
  }),
  holds({
    id: "Combobox.dismiss.outside",
    says: "a press outside calls onClose, closes the store with unknown and calls onDismiss",
    about: "prop onClose",
    fixture: page,
    assert: async (rendered) => {
      heard.length = 0;
      const shown = withStore(
        rendered,
        {
          defaultOpened: true,
          onDropdownClose: (source: string) => void heard.push(`store ${source}`),
        },
        (store) => combobox({ store, onClose: says("close"), onDismiss: says("dismiss") }),
      );
      await shows(shown);
      document.documentElement.dispatchEvent(
        new Event("mousedown", { bubbles: true, cancelable: true }),
      );
      await shows(shown, false);
      expect(heard.toSorted()).toEqual(["close", "dismiss", "store unknown"]);
    },
  }),
  holds({
    id: "Combobox.dismiss.escape-in-dropdown",
    says: "Escape in Combobox.Search calls onClose, the store's onDropdownClose with keyboard and onDismiss once each, and gives the focus back",
    about: "prop onDismiss",
    fixture: page,
    assert: async (rendered) => {
      heard.length = 0;
      const shown = withStore(
        rendered,
        { onDropdownClose: (source: string) => void heard.push(`store ${source}`) },
        (store) =>
          combobox(
            { store, onClose: says("close"), onDismiss: says("dismiss"), returnFocus: true },
            {
              target: pickButton(),
              before: [unbuilt("ComboboxSearch", { "aria-label": "Search" })],
            },
          ),
      );
      targetOf(shown).focus();
      shown.store.openDropdown();
      await shows(shown);
      const search = shown.at({ of: "ComboboxSearch", part: "input" });
      shown.store.focusSearchInput();
      await soon(() => expect(document.activeElement).toBe(search));
      key(search, "Escape");
      await shows(shown, false);
      expect(heard.toSorted()).toEqual(["close", "dismiss", "store keyboard"]);
      await soon(() => expect(document.activeElement).toBe(targetOf(shown)));
    },
  }),
  holds({
    id: "Combobox.dismiss.escape-in-modal",
    says: "Escape on the target of a Combobox open in a Modal closes the Combobox alone, and the next one the Modal",
    about: "prop children",
    fixture: page,
    assert: async (rendered) => {
      heard.length = 0;
      const shown = withStore(rendered, {}, (store) =>
        unbuilt(
          "Modal",
          { label: "Dialog", opened: true, withinPortal: false, onClose: says("modal") },
          [combobox({ store }, { target: field({ style: {} }) })],
        ),
      );
      const target = shown.container.querySelector("input");
      if (target === null) throw new Error("The Modal holds no field.");
      target.focus();
      key(target, "ArrowDown");
      await shows(shown);
      key(target, "Escape");
      await shows(shown, false);
      expect(heard, "the first").toEqual([]);
      key(target, "Escape");
      await soon(() => expect(heard, "the second").toEqual(["modal"]));
    },
  }),
  holds({
    id: "Combobox.popover.props",
    says: "position, offset, radius, withArrow and zIndex reach the dropdown as those of a Popover, whose arrow adds half its size to the offset",
    about: "prop position",
    fixture: opened({
      position: "bottom-start",
      offset: 21,
      radius: 3,
      withArrow: true,
      zIndex: 20,
    }),
    assert: async (rendered) => {
      await shows(rendered);
      const dropdown = dropdownOf(rendered);
      expect(dropdown.dataset.position).toBe("bottom-start");
      await soon(() =>
        expect(boxOf(dropdown).top - boxOf(targetOf(rendered)).bottom).toBeCloseTo(24.5, 0),
      );
      expect(computed(dropdown, "border-top-left-radius")).toBe("3px");
      expect(computed(dropdown, "z-index")).toBe("20");
      expect(rendered.all({ of: "ComboboxDropdown", part: "arrow" })).toHaveLength(1);
    },
  }),
  holds({
    id: "Combobox.popover.middlewares",
    says: "middlewares that turn flip off keep the dropdown on its side with no room there",
    about: "prop middlewares",
    fixture: combobox({ store: heldOpen }, { target: nearTheBottom(50) }),
    assert: async (rendered) => {
      await soon(() => expect(dropdownOf(rendered).dataset.position, "flipped").toBe("top"));
      rendered.beside(
        combobox(
          { store: heldOpen, middlewares: { flip: false } },
          { target: nearTheBottom(50), ofDropdown: { "data-kept": "" } },
        ),
      );
      const kept = rendered.container.querySelector<HTMLElement>("[data-kept]");
      await once();
      expect(kept?.dataset.position, "with flip off").toBe("bottom");
    },
  }),
  holds({
    id: "Combobox.popover.kept",
    says: "a closed Combobox keeps its options on the page, hidden by display none, and none with keepMounted={false}",
    about: "prop keepMounted",
    fixture: combobox(),
    assert: (rendered) => {
      expect(optionsOf(rendered)).toHaveLength(3);
      expect(computed(dropdownOf(rendered), "display")).toBe("none");
      rendered.update({ keepMounted: false });
      expect(optionsOf(rendered)).toHaveLength(0);
    },
  }),
  holds({
    id: "Combobox.popover.portal",
    says: "the dropdown is in the shared portal node, and with withinPortal={false} where it is written",
    about: "prop withinPortal",
    fixture: opened({ withinPortal: undefined }),
    assert: (rendered) => {
      const portal = "[data-osechi-shared-portal-node]";
      expect(dropdownOf(rendered).closest(portal), "in the portal").not.toBeNull();
      rendered.beside(combobox({ store: heldOpen }, { ofDropdown: { "data-written": "" } }));
      const written = rendered.container.querySelector("[data-written]");
      expect(written?.closest(portal), "where it is written").toBeNull();
    },
  }),
  holds({
    id: "Combobox.popover.width",
    says: "the dropdown is as wide as its target, or as width says",
    about: "prop width",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() =>
        expect(boxOf(dropdownOf(rendered)).width).toBeCloseTo(boxOf(targetOf(rendered)).width, 0),
      );
      rendered.update({ width: 260 });
      await soon(() => expect(boxOf(dropdownOf(rendered)).width, "width").toBeCloseTo(260, 0));
    },
  }),
  holds({
    id: "Combobox.popover.at-once",
    says: "the dropdown opens and closes at once, or over the duration of transitionProps",
    about: "prop transitionProps",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      const lasts = () => computed(dropdownOf(rendered), "transition-duration");
      expect(lasts()).toBe("0s");
      rendered.update({ transitionProps: { duration: 90, transition: "fade" } });
      expect(lasts(), "given").toBe("0.09s");
    },
  }),
  holds({
    id: "Combobox.popover.no-roles",
    says: "the dropdown is no dialog and has no name, and the target has the role combobox and no id of a Popover",
    about: "part dropdown",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(dropdownOf(rendered).getAttribute("role")).not.toBe("dialog");
      expect(dropdownOf(rendered).hasAttribute("aria-labelledby")).toBe(false);
      const target = targetOf(rendered);
      expect(target.getAttribute("aria-haspopup")).toBe("listbox");
      expect(target.getAttribute("role")).toBe("combobox");
      expect(target.id).toBe("");
    },
  }),
  holds({
    id: "Combobox.size.steps",
    says: "size, xs to xl or a length, is --combobox-option-fz and --combobox-option-padding on the options and the dropdown",
    about: "prop size",
    fixture: opened(),
    assert: (rendered) => {
      const read = (holder: HTMLElement) => {
        const probe = document.createElement("i");
        probe.style.cssText =
          "font-size: var(--combobox-option-fz); padding: var(--combobox-option-padding)";
        holder.append(probe);
        const seen = [computed(probe, "font-size"), computed(probe, "padding")];
        probe.remove();
        return seen;
      };
      for (const [size, wanted] of Object.entries(optionSteps)) {
        rendered.update({ size });
        expect(read(listOf(rendered)), `options at ${size}`).toEqual(wanted);
        expect(read(dropdownOf(rendered)), `dropdown at ${size}`).toEqual(wanted);
        expect(computed(optionAt(rendered, 0), "font-size"), `an option at ${size}`).toBe(
          wanted[0],
        );
      }
    },
  }),
  holds({
    id: "Combobox.size.font-variable",
    says: "the text of an option has the size --combobox-option-fz",
    about: "variable --combobox-option-fz",
    fixture: opened({ vars: () => ({ options: { "--combobox-option-fz": "21px" } }) }),
    assert: (rendered) => expect(computed(optionAt(rendered, 0), "font-size")).toBe("21px"),
  }),
  holds({
    id: "Combobox.size.variables",
    says: "an option is padded by --combobox-option-padding",
    about: "variable --combobox-option-padding",
    fixture: opened({ vars: () => ({ options: { "--combobox-option-padding": "3px" } }) }),
    assert: (rendered) => expect(computed(optionAt(rendered, 0), "padding")).toBe("3px"),
  }),
  holds({
    id: "Combobox.padding.given",
    says: "dropdownPadding, a number or a length, pads the dropdown through --combobox-padding, 6px unless given",
    about: "prop dropdownPadding",
    fixture: opened(),
    assert: (rendered) => {
      const read = () => computed(dropdownOf(rendered), "padding");
      expect(read(), "unset").toBe("6px");
      rendered.update({ dropdownPadding: 13 });
      expect(read(), "a number").toBe("13px");
      rendered.update({ dropdownPadding: "1rem" });
      expect(read(), "a length").toBe("16px");
    },
  }),
  holds({
    id: "Combobox.height.viewport",
    says: "floatingHeight viewport keeps the dropdown on its side and no higher than the room there less 10px, and is its data-floating-height",
    about: "prop floatingHeight",
    fixture: combobox(
      { store: heldOpen, floatingHeight: "viewport" },
      { target: nearTheBottom(120) },
    ),
    assert: async (rendered) => {
      await shows(rendered);
      const dropdown = dropdownOf(rendered);
      expect(dropdown.dataset.floatingHeight).toBe("viewport");
      await soon(() => expect(highest(rendered)).toBeCloseTo(roomBelow(rendered) - 10, 0));
      expect(dropdown.dataset.position).toBe("bottom");
      expect(boxOf(dropdown).height).toBeLessThanOrEqual(highest(rendered) + 1);
    },
  }),
  holds({
    id: "Combobox.height.viewport-size",
    says: "with floatingHeight viewport a padding in middlewares.size takes the place of the 10px, and its apply is called with the room",
    about: "prop floatingHeight",
    fixture: combobox(
      {
        store: heldOpen,
        floatingHeight: "viewport",
        middlewares: {
          size: {
            padding: 30,
            apply: ({ availableHeight }: { readonly availableHeight: number }) =>
              void heard.push(availableHeight.toFixed(0)),
          },
        },
      },
      { target: nearTheBottom(120) },
    ),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => expect(highest(rendered)).toBeCloseTo(roomBelow(rendered) - 30, 0));
      expect(heard).toContain(highest(rendered).toFixed(0));
    },
  }),
  holds({
    id: "Combobox.read-only.keys",
    says: "with readOnly no key on the target opens the dropdown or selects",
    about: "prop readOnly",
    fixture: combobox({ readOnly: true }),
    assert: async (rendered) => {
      for (const name of ["ArrowDown", "ArrowUp", "Enter", " "]) {
        expect(key(targetOf(rendered), name).defaultPrevented, name).toBe(false);
      }
      await once();
      expect(isShown(rendered)).toBe(false);
      expect(marked(rendered)).toEqual([]);
    },
  }),
  holds({
    id: "Combobox.children.rendered",
    says: "its children are where it is written, with no element of its own around them",
    about: "prop children",
    fixture: fixture("Box", {}, [
      unbuilt("Combobox", {}, [unbuilt("ComboboxTarget", {}, [pickButton()])]),
    ]),
    assert: ({ root }) => {
      expect([...root.children].map(({ localName }) => localName)).toEqual(["button"]);
    },
  }),
  holds({
    id: "Combobox.variant.data",
    says: "variant is the dropdown's data-variant",
    about: "shared variant",
    fixture: opened({ variant: "given" }),
    assert: (rendered) => expect(dropdownOf(rendered).dataset.variant).toBe("given"),
  }),
  holds({
    id: "Combobox.parts.stable-class",
    says: "with every part it renders exactly the reference's parts, each with the stable class of the Combobox and its own",
    about: "shared parts",
    fixture: whole(),
    assert: (rendered) => {
      expect(rendered.parts("Combobox")).toEqual([...parts].sort());
      expect(rendered.at({ part: "option" })).toBe(optionAt(rendered, 0));
      expect(rendered.at({ part: "options" })).toBe(listOf(rendered));
      expect(rendered.at({ part: "dropdown" })).toBe(dropdownOf(rendered));
      expect(rendered.at({ part: "groupLabel" })).toBe(
        rendered.at({ of: "ComboboxGroup", part: "label" }),
      );
    },
  }),
  holds({
    id: "Combobox.classes.object",
    says: "classes given an object puts its class on each part",
    about: "every part",
    decision: "Q432",
    fixture: whole({ classes: eachPart((part) => `given-${part}`) }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).classList).toContain(`given-${part}`);
    },
  }),
  holds({
    id: "Combobox.classes.function",
    says: "classes given a function of the theme and the props puts its classes on each part",
    about: "shared classes as a function",
    decision: "Q432",
    fixture: whole({
      classes: (_theme: unknown, props: Record<string, unknown>) =>
        eachPart((part) => `${part}-${String(props["size"])}`),
    }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).classList).toContain(`${part}-xl`);
    },
  }),
  holds({
    id: "Combobox.styles.object",
    says: "styles given an object puts its declarations on each part",
    about: "every part",
    fixture: whole({ styles: eachPart(() => ({ "outline-color": salmon })) }),
    assert: ({ at }) => {
      for (const part of parts) expect(computed(at({ part }), "outline-color")).toBe(salmon);
    },
  }),
  holds({
    id: "Combobox.styles.function",
    says: "styles given a function of the theme and the props puts its declarations on each part",
    about: "shared styles as a function",
    fixture: whole({
      dropdownPadding: 3,
      styles: (_theme: unknown, props: Record<string, unknown>) =>
        eachPart(() => ({ "outline-width": `${String(props["dropdownPadding"])}px` })),
    }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).style.outlineWidth).toBe("3px");
    },
  }),
  holds({
    id: "Combobox.vars.function",
    says: "vars given a function puts its variables on the options and the dropdown over the ones of size and dropdownPadding",
    about: "variable --combobox-padding",
    fixture: opened({
      size: "xl",
      dropdownPadding: 3,
      vars: () => ({
        options: { "--combobox-option-fz": "9px" },
        dropdown: { "--combobox-padding": "17px" },
      }),
    }),
    assert: (rendered) => {
      expect(computed(optionAt(rendered, 0), "font-size")).toBe("9px");
      expect(computed(dropdownOf(rendered), "padding")).toBe("17px");
    },
  }),
  holds({
    id: "Combobox.attributes.per-part",
    says: "attributes puts its attributes on each part",
    about: "shared attributes",
    fixture: whole({ attributes: eachPart((part) => ({ "data-given": part, title: part })) }),
    assert: ({ at }) => {
      for (const part of parts) {
        expect(at({ part }).dataset.given).toBe(part);
        expect(at({ part }).title).toBe(part);
      }
    },
  }),
  holds({
    id: "Combobox.unstyled.look",
    says: "unstyled takes the library's look off each part, and unstyled={false} brings it back",
    about: "every part",
    fixture: whole({ unstyled: true }),
    assert: ({ at, update }) => {
      for (const part of parts) expect(lookClasses(at({ part })), part).toEqual([]);
      update({ unstyled: false });
      for (const part of parts) expect(lookClasses(at({ part })), part).not.toEqual([]);
    },
  }),
  holds({
    id: "Combobox.theme.parts",
    says: "a theme's defaults, classes, styles and vars for Combobox reach the parts under the caller's",
    about: "shared theme styles",
    fixture: themed(
      {
        defaultProps: { size: "xl", dropdownPadding: 9 },
        classes: eachPart((part) => `theme-${part}`),
        styles: () => ({ option: { "outline-color": olive, "text-align": "end" } }),
        vars: () => ({ options: { "--combobox-option-padding": "3px" } }),
      },
      everyPart(
        {},
        {
          size: undefined,
          dropdownPadding: 4,
          classes: eachPart((part) => `own-${part}`),
          styles: { option: { "outline-color": salmon } },
        },
      ),
    ),
    assert: (rendered) => {
      const option = optionAt(rendered, 0);
      expect(computed(option, "font-size"), "the theme's size").toBe("20px");
      expect(computed(dropdownOf(rendered), "padding"), "its own padding").toBe("4px");
      expect(computed(option, "outline-color"), "its own style").toBe(salmon);
      expect(computed(option, "text-align"), "the theme's style").toBe("end");
      expect(computed(option, "padding"), "the theme's variable").toBe("3px");
      for (const part of parts) {
        expect([...rendered.at({ part }).classList]).toEqual(
          expect.arrayContaining([`theme-${part}`, `own-${part}`]),
        );
      }
    },
  }),
  holds({
    id: "Combobox.statics.members",
    says: "each member of Combobox is the exported part",
    about: "shared static classes",
    fixture: combobox(),
    assert: ({ exports }) => {
      for (const name of members) {
        expect(staticOf(exports, "Combobox", name), name).toBe(exports[`Combobox${name}`]);
      }
    },
  }),
  holds({
    id: "Combobox.statics.classes",
    says: "Combobox.classes maps each part to its stable class",
    about: "shared static classes",
    fixture: combobox(),
    assert: ({ exports, classOf }) => {
      expect(staticOf(exports, "Combobox", "classes")).toEqual(
        eachPart((part) => classOf({ part })),
      );
    },
  }),
  holds({
    id: "Combobox.statics.extend-with-props",
    says: "Combobox.extend gives back the entry it is given, and Combobox.withProps gives a component whose unset props are the ones it fixes",
    about: "shared extend and withProps",
    fixture: { ...opened({ dropdownPadding: 3 }), withProps: { dropdownPadding: 7, zIndex: 20 } },
    assert: (rendered) => {
      givesBackItsEntry(rendered.exports, "Combobox");
      expect(computed(dropdownOf(rendered), "padding"), "its own").toBe("3px");
      expect(computed(dropdownOf(rendered), "z-index"), "a fixed one").toBe("20");
    },
  }),
  {
    id: "Combobox.statics.vars-resolver",
    says: "Combobox.varsResolver is a function",
    about: "shared static varsResolver",
    fixture: combobox(),
    assert: ({ exports }) => {
      expect(typeof staticOf(exports, "Combobox", "varsResolver"), "static varsResolver").toBe(
        "function",
      );
    },
    status: {
      until: "foundations 20",
      fails: "static varsResolver: expected 'undefined' to be 'function' // Object.is equality",
    },
  },
];

export const comboboxSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...itself,
    ...comboboxStore,
    ...comboboxVirtualStore,
    ...comboboxKeys,
    ...comboboxTargets,
    ...comboboxParts,
    ...comboboxMembers,
  ],
};
