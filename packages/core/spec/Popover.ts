import { expect } from "vite-plus/test";
import {
  computed,
  fixture,
  givesBackItsEntry,
  staticOf,
  testColours,
  systemColor,
  soon,
} from "#/spec/fixtures.ts";
import type { Fixture, FunctionSpec, Props, Rendered } from "#/spec/format.ts";
import { popoverBehaviour } from "#/spec/popover-behaviour.ts";
import { popoverMembers } from "#/spec/popover-members.ts";
import { popoverPlacement } from "#/spec/popover-placement.ts";
import {
  arrowOf,
  boxOf,
  dropdownOf,
  isShown,
  near,
  opened,
  popover,
  type PopoverEntry,
  popoverReference as reference,
  shows,
} from "#/spec/popover-reference.ts";
import { popoverScrollArea } from "#/spec/popover-scroll-area.ts";

function hasLayerTwentyAndItsOwnRadius(rendered: Rendered) {
  expect(computed(dropdownOf(rendered), "z-index")).toBe("20");
  expect(computed(dropdownOf(rendered), "border-top-left-radius")).toBe("3px");
}

const { salmon, olive } = testColours;

const { parts } = reference;

const whole = (props: Props = {}): Fixture =>
  opened({ withArrow: true, withOverlay: true, ...props });

const eachPart = (value: (part: string) => unknown) =>
  Object.fromEntries(parts.map((part) => [part, value(part)]));

const themed = (entry: Props, shown: Fixture): Fixture => ({
  ...shown,
  provider: { unbuilt: { theme: { components: { Popover: entry } } } },
});

const holds = (entry: Omit<PopoverEntry, "status">): PopoverEntry => ({
  ...entry,
  status: "holds",
});

const lookClasses = (element: HTMLElement) =>
  [...element.classList].filter((name) => !/^(osechi|sx)-/.test(name));

const overlayOf = ({ at }: Rendered) => at({ part: "overlay" });

const overlays: readonly PopoverEntry[] = [
  holds({
    id: "Popover.overlay.toggle",
    says: "withOverlay draws an overlay over the page and under the open dropdown, and there is none without it",
    about: "prop withOverlay",
    fixture: opened(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(rendered.all({ part: "overlay" }), "overlays").toHaveLength(0);
      rendered.update({ withOverlay: true });
      await soon(() => expect(rendered.all({ part: "overlay" })).toHaveLength(1));
      const overlay = boxOf(overlayOf(rendered));
      expect({ width: overlay.width, height: overlay.height }).toEqual({
        width: near(document.documentElement.clientWidth),
        height: near(window.innerHeight),
      });
      const { left, top, width, height } = boxOf(dropdownOf(rendered));
      const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
      expect(dropdownOf(rendered).contains(onTop), "the dropdown is over it").toBe(true);
    },
  }),
  holds({
    id: "Popover.overlay.props",
    says: "the overlay takes the look, the class and the attribute of overlayProps",
    about: "prop overlayProps",
    fixture: whole({
      overlayProps: { blur: 3, class: "given", "data-given": "yes" },
    }),
    assert: (rendered) => {
      const overlay = overlayOf(rendered);
      expect(computed(overlay, "backdrop-filter")).toBe("blur(3px)");
      expect(overlay.classList).toContain("given");
      expect(overlay.dataset.given).toBe("yes");
    },
  }),
  holds({
    id: "Popover.overlay.transition",
    says: "the overlay fades in the duration of transitionProps, 150ms with transitionProps unset and 250ms when it names none, and with 0 it leaves at once",
    about: "prop transitionProps",
    fixture: whole({ transitionProps: undefined }),
    assert: async (rendered) => {
      const lasts = (seconds: string) =>
        soon(() => expect(computed(overlayOf(rendered), "transition-duration")).toBe(seconds));
      await lasts("0.15s");
      rendered.update({ transitionProps: { transition: "pop" } });
      await lasts("0.25s");
      rendered.update({ transitionProps: { duration: 90 } });
      await lasts("0.09s");
      rendered.update({ transitionProps: { duration: 0 } });
      rendered.update({ opened: false });
      expect(rendered.all({ part: "overlay" }), "overlays").toHaveLength(0);
    },
  }),
];

const looked: readonly PopoverEntry[] = [
  holds({
    id: "Popover.look.z-index",
    says: "zIndex is the dropdown's z-index, 300 unless given",
    about: "prop zIndex",
    fixture: opened(),
    assert: (rendered) => {
      expect(computed(dropdownOf(rendered), "z-index")).toBe("300");
      rendered.update({ zIndex: 20 });
      expect(computed(dropdownOf(rendered), "z-index")).toBe("20");
    },
  }),
  holds({
    id: "Popover.look.radius",
    says: "radius given a key, a number or a length rounds the dropdown through --popover-radius, which is not set without it",
    about: "prop radius",
    fixture: opened(),
    assert: (rendered) => {
      const dropdown = dropdownOf(rendered);
      const read = () => computed(dropdown, "border-top-left-radius");
      expect(computed(dropdown, "--popover-radius"), "with no radius").toBe("");
      for (const [radius, wanted] of [
        ["sm", "4px"],
        [10, "10px"],
        ["1px", "1px"],
      ]) {
        rendered.update({ radius });
        expect(read(), `radius ${String(radius)}`).toBe(wanted);
        expect(computed(dropdown, "--popover-radius"), "its variable").not.toBe("");
      }
    },
  }),
  holds({
    id: "Popover.look.forced-colors",
    says: "with forced colours, which drop the shadow and give the page's own background, a line of the system's text colour goes round the dropdown, and its arrow takes that colour",
    about: "part dropdown",
    fixture: opened({ withArrow: true }),
    media: { forcedColors: true },
    assert: (rendered) => {
      const text = systemColor("CanvasText");
      const edge = dropdownOf(rendered);
      expect([computed(edge, "outline-style"), computed(edge, "outline-width")]).toEqual([
        "solid",
        "1px",
      ]);
      expect(computed(edge, "outline-color")).toBe(text);
      expect(computed(arrowOf(rendered), "background-color"), "the arrow").toBe(text);
      edge.focus();
      expect(computed(edge, "outline-style"), "with the focus").toBe("solid");
    },
  }),
  holds({
    id: "Popover.look.shadow",
    says: "shadow given a key or a value is the dropdown's shadow through --popover-shadow, which is not set without it",
    about: "prop shadow",
    fixture: opened(),
    assert: (rendered) => {
      const dropdown = dropdownOf(rendered);
      const read = () => computed(dropdown, "box-shadow");
      const byDefault = read();
      expect(computed(dropdown, "--popover-shadow"), "with no shadow").toBe("");
      rendered.update({ shadow: "xl" });
      expect(read(), "a key").not.toBe(byDefault);
      rendered.update({ shadow: "rgb(1, 2, 3) 1px 2px 3px 0px" });
      expect(read(), "a value").toBe("rgb(1, 2, 3) 1px 2px 3px 0px");
    },
  }),
  holds({
    id: "Popover.look.width",
    says: "width given a number or a length is the dropdown's width, which is its content's without it",
    about: "prop width",
    fixture: opened(),
    assert: async (rendered) => {
      const dropdown = dropdownOf(rendered);
      await shows(rendered);
      expect(dropdown.style.width).toBe("max-content");
      rendered.update({ width: 210 });
      expect(boxOf(dropdown).width, "a number").toEqual(near(210));
      rendered.update({ width: "10rem" });
      expect(boxOf(dropdown).width, "a length").toEqual(near(160));
    },
  }),
  holds({
    id: "Popover.look.width-target",
    says: 'width="target" makes the dropdown as wide as the target',
    about: "prop width",
    fixture: opened({ width: "target" }, { content: "Content" }),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() =>
        expect(boxOf(dropdownOf(rendered)).width).toEqual(near(boxOf(rendered.root).width)),
      );
    },
  }),
];

const accessible: readonly PopoverEntry[] = [
  holds({
    id: "Popover.aria.target",
    says: "the target has aria-haspopup, aria-expanded and an id, and aria-controls naming the dropdown only while it is open",
    about: "prop withRoles",
    fixture: popover({ opened: false }),
    assert: (rendered) => {
      const { root } = rendered;
      expect(root.getAttribute("aria-haspopup")).toBe("dialog");
      expect(root.getAttribute("aria-expanded")).toBe("false");
      expect(root.id).not.toBe("");
      expect(root.hasAttribute("aria-controls"), "aria-controls while closed").toBe(false);
      rendered.update({ opened: true });
      expect(root.getAttribute("aria-expanded")).toBe("true");
      expect(root.getAttribute("aria-controls")).toBe(dropdownOf(rendered).id);
    },
  }),
  holds({
    id: "Popover.aria.dropdown",
    says: "the dropdown is a dialog with tabindex -1 that its target names",
    about: "part dropdown",
    fixture: opened(),
    assert: (rendered) => {
      const dropdown = dropdownOf(rendered);
      expect(dropdown.getAttribute("role")).toBe("dialog");
      expect(dropdown.getAttribute("tabindex")).toBe("-1");
      expect(dropdown.getAttribute("aria-labelledby")).toBe(rendered.root.id);
    },
  }),
  holds({
    id: "Popover.aria.given",
    says: "a role and a tabindex given to the dropdown take the place of its own",
    about: "part dropdown",
    fixture: opened({}, { ofDropdown: { role: "menu", tabindex: 0 } }),
    assert: (rendered) => {
      const dropdown = dropdownOf(rendered);
      expect(dropdown.getAttribute("role")).toBe("menu");
      expect(dropdown.getAttribute("tabindex")).toBe("0");
    },
  }),
  holds({
    id: "Popover.aria.without-roles",
    says: "withRoles={false} leaves no id and no ARIA attribute on the target, and no role, id, name or tabindex on the dropdown",
    about: "prop withRoles",
    fixture: opened({ withRoles: false }),
    assert: async (rendered) => {
      const said = (element: HTMLElement) =>
        element.getAttributeNames().filter((name) => /^(id|role|tabindex|aria-.*)$/.test(name));
      await soon(() => expect(said(rendered.root), "the target").toEqual([]));
      expect(said(dropdownOf(rendered)), "the dropdown").toEqual([]);
    },
  }),
  holds({
    id: "Popover.aria.id",
    says: "id is the target's id, and the dropdown's is the same with -dropdown",
    about: "prop id",
    fixture: opened({ id: "menu" }),
    assert: (rendered) => {
      expect(rendered.root.id).toBe("menu");
      expect(dropdownOf(rendered).id).toBe("menu-dropdown");
    },
  }),
  holds({
    id: "Popover.aria.axe",
    says: "axe finds nothing on an open Popover, nor on a closed one",
    about: "part dropdown",
    fixture: whole(),
    assert: async (rendered) => {
      await shows(rendered);
      expect(await rendered.axe(), "open").toEqual([]);
      rendered.update({ opened: false });
      await shows(rendered, false);
      expect(await rendered.axe(), "closed").toEqual([]);
    },
  }),
];

const styled: readonly PopoverEntry[] = [
  holds({
    id: "Popover.classes.object",
    says: "classes given an object puts its class on each part",
    about: "part arrow",
    fixture: whole({ classes: eachPart((part) => `given-${part}`) }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).classList).toContain(`given-${part}`);
    },
  }),
  holds({
    id: "Popover.classes.function",
    says: "classes given a function of the theme and the props puts its classes on each part",
    about: "shared classes as a function",
    fixture: whole({
      classes: (_theme: unknown, props: Record<string, unknown>) =>
        eachPart((part) => `${part}-${String(props["position"])}`),
    }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).classList).toContain(`${part}-bottom`);
    },
  }),
  holds({
    id: "Popover.styles.object",
    says: "styles given an object puts its declarations on each part",
    about: "part overlay",
    fixture: whole({ styles: eachPart(() => ({ "outline-color": salmon })) }),
    assert: ({ at }) => {
      for (const part of parts) expect(computed(at({ part }), "outline-color")).toBe(salmon);
    },
  }),
  holds({
    id: "Popover.styles.function",
    says: "styles given a function of the theme and the props puts its declarations on each part",
    about: "shared styles as a function",
    fixture: whole({
      width: 200,
      styles: (_theme: unknown, props: Record<string, unknown>) =>
        eachPart(() => ({ "outline-width": `${Number(props["width"]) / 100}px` })),
    }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).style.outlineWidth).toBe("2px");
    },
  }),
  holds({
    id: "Popover.attributes.per-part",
    says: "attributes puts its attributes on each part",
    about: "shared attributes",
    fixture: whole({ attributes: eachPart((part) => ({ "data-given": part })) }),
    assert: ({ at }) => {
      for (const part of parts) expect(at({ part }).dataset.given).toBe(part);
    },
  }),
  holds({
    id: "Popover.parts.stable-class",
    says: "with an arrow and an overlay it renders exactly the reference's parts, each with its stable class",
    about: "shared parts",
    fixture: whole(),
    assert: (rendered) => {
      expect(rendered.parts("Popover")).toEqual([...parts].sort());
      expect(rendered.at({ part: "dropdown" })).toBe(dropdownOf(rendered));
      expect(rendered.at({ part: "arrow" })).toBe(arrowOf(rendered));
    },
  }),
  holds({
    id: "Popover.vars.function",
    says: "vars given a function puts its value of --popover-radius on the dropdown over the one of radius",
    about: "variable --popover-radius",
    fixture: opened({ radius: 3, vars: () => ({ dropdown: { "--popover-radius": "9px" } }) }),
    assert: (rendered) => {
      expect(computed(dropdownOf(rendered), "border-top-left-radius")).toBe("9px");
    },
  }),
  holds({
    id: "Popover.variant.data",
    says: "variant is the dropdown's data-variant",
    about: "shared variant",
    fixture: opened({ variant: "given" }),
    assert: (rendered) => expect(dropdownOf(rendered).dataset.variant).toBe("given"),
  }),
  holds({
    id: "Popover.unstyled.look",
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
    id: "Popover.theme.defaults",
    says: "a theme's defaults for Popover fill a prop left unset, and the Popover's own wins",
    about: "shared theme defaults",
    fixture: themed({ defaultProps: { zIndex: 20, radius: 7 } }, opened({ radius: 3 })),
    assert: hasLayerTwentyAndItsOwnRadius,
  }),
  holds({
    id: "Popover.theme.classes",
    says: "a theme's classes for Popover, an object or a function, are on each part beside its own",
    about: "shared theme classes",
    fixture: themed(
      { classes: () => eachPart((part) => `theme-${part}`) },
      whole({ classes: eachPart((part) => `own-${part}`) }),
    ),
    assert: ({ at }) => {
      for (const part of parts) {
        expect([...at({ part }).classList]).toEqual(
          expect.arrayContaining([`theme-${part}`, `own-${part}`]),
        );
      }
    },
  }),
  holds({
    id: "Popover.theme.styles",
    says: "a theme's styles and vars for Popover are on the dropdown under its own",
    about: "variable --popover-shadow",
    fixture: themed(
      {
        styles: () => ({ dropdown: { "outline-color": olive, "text-align": "end" } }),
        vars: () => ({ dropdown: { "--popover-shadow": "rgb(1, 2, 3) 1px 2px 3px 0px" } }),
      },
      opened({ styles: { dropdown: { "outline-color": salmon } } }),
    ),
    assert: (rendered) => {
      const dropdown = dropdownOf(rendered);
      expect(computed(dropdown, "outline-color"), "its own").toBe(salmon);
      expect(computed(dropdown, "text-align"), "the theme's").toBe("end");
      expect(computed(dropdown, "box-shadow"), "the theme's variable").toBe(
        "rgb(1, 2, 3) 1px 2px 3px 0px",
      );
    },
  }),
];

const statics: readonly PopoverEntry[] = [
  holds({
    id: "Popover.statics.extend-with-props",
    says: "Popover.extend gives back the entry it is given, and Popover.withProps gives a component whose unset props are the ones it fixes",
    about: "shared extend and withProps",
    fixture: { ...opened({ radius: 3 }), withProps: { zIndex: 20, radius: 7 } },
    assert: (rendered) => {
      givesBackItsEntry(rendered.exports, "Popover");
      hasLayerTwentyAndItsOwnRadius(rendered);
    },
  }),
  holds({
    id: "Popover.statics.members",
    says: "Popover.Target, Popover.Dropdown and Popover.Group are the exported PopoverTarget, PopoverDropdown and PopoverGroup",
    about: "export PopoverDropdown",
    fixture: popover(),
    assert: ({ exports }) => {
      expect(staticOf(exports, "Popover", "Target")).toBe(exports["PopoverTarget"]);
      expect(staticOf(exports, "Popover", "Dropdown")).toBe(exports["PopoverDropdown"]);
      expect(staticOf(exports, "Popover", "Group")).toBe(exports["PopoverGroup"]);
    },
  }),
  holds({
    id: "Popover.group.statics",
    says: "PopoverGroup.extend gives back the entry it is given, and PopoverGroup.withProps is a function",
    about: "export PopoverGroup",
    fixture: popover(),
    assert: ({ exports }) => {
      const { extend, withProps } = Object(exports["PopoverGroup"]);
      const entry = { defaultProps: {} };
      expect(Reflect.apply(extend, undefined, [entry])).toBe(entry);
      expect(typeof withProps).toBe("function");
    },
  }),
  holds({
    id: "Popover.statics.classes",
    says: "Popover.classes maps each part to its stable class",
    about: "shared static classes",
    fixture: popover(),
    assert: ({ exports, classOf }) => {
      expect(staticOf(exports, "Popover", "classes")).toEqual(
        eachPart((part) => classOf({ part })),
      );
    },
  }),
  {
    id: "Popover.statics.vars-resolver",
    says: "Popover.varsResolver is a function",
    about: "shared static varsResolver",
    fixture: popover(),
    assert: ({ exports }) => {
      expect(typeof staticOf(exports, "Popover", "varsResolver"), "static varsResolver").toBe(
        "function",
      );
    },
    status: {
      until: "foundations 20",
      fails: "static varsResolver: expected 'undefined' to be 'function' // Object.is equality",
    },
  },
  holds({
    id: "Popover.children.rendered",
    says: "its children are where it is written, with no element of its own around them",
    about: "prop children",
    fixture: fixture("Box", {}, [popover()]),
    assert: (rendered) => {
      expect([...rendered.root.children].map(({ textContent }) => textContent)).toEqual(["Open"]);
      expect(isShown(rendered)).toBe(false);
    },
  }),
];

export const popoverSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...popoverBehaviour,
    ...popoverPlacement,
    ...overlays,
    ...looked,
    ...accessible,
    ...styled,
    ...statics,
    ...popoverMembers,
    ...popoverScrollArea,
  ],
};
