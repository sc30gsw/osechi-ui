import { expect } from "vite-plus/test";
import {
  breakpointPixels,
  computed,
  fixture as fixtureOf,
  hidden,
  testColours,
} from "#/spec/fixtures.ts";
import type {
  Address,
  Children,
  ComponentName,
  ComponentPath,
  ContractId,
  Fixture,
  FunctionEntry,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import {
  type Area,
  rootEntries,
  sharedSuite,
  type SharedSuite,
  stylePropSystemEntries,
  type SystemEntry,
  themeKeyOf,
} from "#/spec/shared.ts";
import type { MovingPanel } from "#/src/panel-motion.ts";

const { salmon, olive } = testColours;

export function seenFrom(of: ComponentName, fixtureIndex: number, rendered: Rendered): Rendered {
  const here = (address: Address): Address => ({ ...address, of: address.of ?? of });
  return {
    ...rendered,
    root: rendered.at({ of, part: "root" }),
    update: (props) => rendered.update(props, fixtureIndex),
    at: (address) => rendered.at(here(address)),
    all: (address) => rendered.all(here(address)),
    classOf: (address) => rendered.classOf(here(address)),
    parts: (owner = of) => rendered.parts(owner),
  };
}

export type IdOf = (area: Area) => ContractId;

type MemberSuite<R extends Reference> = SharedSuite<R> & {
  readonly component: ComponentName;
  readonly id: IdOf;
  readonly control?: string;
};

function breakpointEntry(plain: Fixture, prop: "hiddenFrom" | "visibleFrom"): SystemEntry {
  const hidesAbove = prop === "hiddenFrom";
  return {
    says: `${prop} ${hidesAbove ? "hides the root at and above its breakpoint and shows it" : "shows the root at and above its breakpoint and hides it"} below, for each of xs to xl`,
    fixture: plain,
    assert: async ({ root, update, atWidth }) => {
      for (const [name, width] of Object.entries(breakpointPixels)) {
        update({ [prop]: name });
        await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(hidesAbove));
        await atWidth(width - 1, () =>
          expect(hidden(root), `${name} below ${width}px`).toBe(!hidesAbove),
        );
      }
    },
  };
}

function schemeEntry(plain: Fixture, scheme: "light" | "dark"): SystemEntry {
  const [own, other] =
    scheme === "light" ? ["lightHidden", "darkHidden"] : ["darkHidden", "lightHidden"];
  return {
    says: `in the ${scheme} scheme ${own} hides the root, and ${own}={false} and ${other} show it`,
    fixture: { ...plain, provider: { props: { defaultColorScheme: scheme } } },
    assert: ({ root, update }) => {
      update({ [own]: true });
      expect(hidden(root), own).toBe(true);
      update({ [own]: false });
      expect(hidden(root), `${own}={false}`).toBe(false);
      update({ [own]: undefined, [other]: true });
      expect(hidden(root), other).toBe(false);
    },
  };
}

export function unstyledLook(unstyled: Fixture, panel?: MovingPanel): SystemEntry {
  const kept = panel === undefined ? "" : ", the classes of its panel's motion";
  return {
    says: `unstyled takes every class of the library's look off every part, leaving their stable classes${kept} and the classes that set a variable, and unstyled={false} brings the look back`,
    fixture: unstyled,
    assert: ({ parts, all, motionClasses, update }) => {
      const motion = panel === undefined ? [] : motionClasses(panel);
      const classes = () =>
        parts(panel)
          .flatMap((part) => all({ of: panel, part }))
          .flatMap((element) => [...element.classList]);
      const looked = () =>
        classes().filter(
          (name) => !name.startsWith("osechi") && !name.startsWith("sx-") && !motion.includes(name),
        );
      expect(parts(panel), "the parts").toContain("root");
      expect(looked(), "classes of the look").toEqual([]);
      expect(classes(), "classes of the motion").toEqual(expect.arrayContaining([...motion]));
      update({ unstyled: false });
      expect(looked(), "classes of the look").not.toEqual([]);
    },
  };
}

function systemEntries(
  component: ComponentPath,
  fixture: (props: Props) => Fixture,
  control?: string,
): Readonly<Record<Area, SystemEntry>> {
  const plain = fixture({});
  const takes = control === undefined ? "the root" : `the ${control} inside the root`;
  const controlOf = (root: HTMLElement) =>
    control === undefined ? root : root.querySelector(control);
  let referred: unknown;
  return {
    ...stylePropSystemEntries(plain),
    "visibility.hidden-from": breakpointEntry(plain, "hiddenFrom"),
    "visibility.visible-from": breakpointEntry(plain, "visibleFrom"),
    "visibility.light-hidden": schemeEntry(plain, "light"),
    "visibility.dark-hidden": schemeEntry(plain, "dark"),
    "root.class": {
      says: "class lands on the root beside the class of its part",
      fixture: fixture({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
    },
    "root.others": {
      says: `an attribute the component does not read, such as data-given or title, and id land on ${takes}`,
      fixture: fixture({ "data-given": "given", title: "Hint", id: "spec-id" }),
      assert: ({ root }) => {
        const taking = controlOf(root);
        expect(taking?.getAttribute("data-given"), "data-given").toBe("given");
        expect(taking?.getAttribute("title"), "title").toBe("Hint");
        expect(taking?.id, "id").toBe("spec-id");
      },
    },
    "root.ref": {
      says: `ref receives ${takes}`,
      fixture: fixture({ ref: (element: unknown) => (referred = element) }),
      assert: ({ root }) => {
        expect(referred, "the element ref receives").toBe(controlOf(root));
      },
    },
    "style.object": {
      says: "style given an object puts its declarations on the root",
      fixture: fixture({ style: { color: salmon } }),
      assert: ({ root }) => {
        expect(computed(root, "color"), "style").toBe(salmon);
      },
    },
    "style.list-of-functions": {
      says: "style given a list of functions calls each with the theme, a later result winning",
      fixture: fixture({
        style: [
          (theme: unknown) => ({
            color: olive,
            "outline-color": theme === undefined ? "" : olive,
          }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "the first, given the theme").toBe(olive);
        expect(computed(root, "color"), "the later function").toBe(salmon);
      },
    },
    "mod.string": {
      says: 'mod="test" writes data-test on the root',
      fixture: fixture({ mod: "test" }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
    },
    "mod.record": {
      says: "mod given { test: true, test2: false } writes data-test and no data-test2",
      fixture: fixture({ mod: { test: true, test2: false } }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
        expect(root.hasAttribute("data-test2"), "data-test2").toBe(false);
      },
    },
    "classes.object": {
      says: "classes given { root } puts that class on the root",
      fixture: fixture({ classes: { root: "test-root" } }),
      assert: ({ root }) => {
        expect(root.classList.contains("test-root"), "classes.root").toBe(true);
      },
    },
    "styles.object": {
      says: "styles given { root } puts its declarations on the root, over the component's look",
      fixture: fixture({ styles: { root: { display: "grid", "text-align": "end" } } }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "styles.root over the look").toBe("grid");
        expect(computed(root, "text-align"), "styles.root").toBe("end");
      },
    },
    "vars.given": {
      says: "vars given a function puts the custom properties it returns for the root on the root",
      fixture: fixture({ vars: () => ({ root: { "--spec-given": "3px" } }) }),
      assert: ({ root }) => {
        expect(computed(root, "--spec-given"), "vars").toBe("3px");
      },
    },
    "theme.styles-function": {
      says: "a theme's components styles given a function of the theme and the props puts its declarations on the root",
      fixture: {
        ...fixture({ "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                [themeKeyOf(component)]: {
                  styles: (_theme: unknown, props: Record<string, unknown>) => ({
                    root: { "outline-color": String(props["data-test"]) },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(computed(root, "outline-color"), "theme styles").toBe(salmon);
      },
    },
    "unstyled.look": unstyledLook(fixture({ unstyled: true })),
  };
}

export function rootPromises<R extends Reference>(
  component: ComponentPath,
  fixture: (props: Props) => Fixture,
): FunctionEntry<R>[] {
  return rootEntries<R>(component, systemEntries(component, fixture));
}

const givesAnAttribute: ReadonlySet<string> = new Set([
  "shared extend and withProps",
  "shared theme defaults",
]);

function onTheControl(
  assert: FunctionEntry["assert"],
  control: string | undefined,
): FunctionEntry["assert"] {
  if (control === undefined) return assert;
  return (rendered) => {
    const root = rendered.root.querySelector<HTMLElement>(control);
    if (root === null) throw new Error(`The root holds no ${control}.`);
    return assert({ ...rendered, root });
  };
}

function areaOf(text: string): Area {
  const [area, ...name] = text.split(".");
  return `${area}.${name.join(".")}`;
}

export type MemberEntry<About extends FunctionEntry["about"] = "every part"> = Omit<
  FunctionEntry,
  "about" | "id"
> & {
  readonly about: About;
  readonly id: ContractId;
};

export function named<About extends FunctionEntry["about"]>(
  component: ComponentName,
  entry: MemberEntry<About>,
): MemberEntry<About> {
  return { ...entry, says: `${component}: ${entry.says}` };
}

export function memberSuite<const R extends Reference>({
  id,
  control,
  ...suite
}: MemberSuite<R>): MemberEntry[] {
  const { component, fixture } = suite;
  const shared = sharedSuite(suite).map(({ id: sharedId, about, ...entry }) => ({
    ...entry,
    ...(givesAnAttribute.has(about) ? { assert: onTheControl(entry.assert, control) } : {}),
    about: "every part" as const,
    id: id(areaOf(String(sharedId).slice(component.length + 1))),
  }));
  const system = Object.entries(systemEntries(component, fixture, control)).map(
    ([area, entry]) => ({
      ...entry,
      about: "every part" as const,
      id: id(areaOf(area)),
      status: "holds" as const,
    }),
  );
  return [...shared, ...system].map((entry) => named(component, entry));
}

function fixedOn(name: ComponentName, children: Children, withProps: Props): Children {
  if (typeof children !== "object") return children;
  return children.map((child) => ({
    ...child,
    ...(child.component === name ? { withProps } : {}),
    ...(child.children === undefined ? {} : { children: fixedOn(name, child.children, withProps) }),
  }));
}

function onTheMember(name: ComponentName, { withProps, ...shown }: Fixture): Fixture {
  if (withProps === undefined || shown.children === undefined) return shown;
  return { ...shown, children: fixedOn(name, shown.children, withProps) };
}

export function onMember(
  name: ComponentName,
  membersAsWritten: readonly ComponentName[],
  entry: MemberEntry,
): MemberEntry {
  const placeAfterTheRoot = 1 + membersAsWritten.indexOf(name);
  return {
    ...entry,
    fixture: onTheMember(name, entry.fixture),
    assert: (rendered) => entry.assert(seenFrom(name, placeAfterTheRoot, rendered)),
  };
}

export function outsideItsRoot(
  name: ComponentName,
  member: string,
  root: string,
  id: ContractId,
): MemberEntry {
  return {
    id,
    says: `${name}: outside a ${root} it throws an error that names both`,
    about: "every part",
    fixture: fixtureOf("Box", {}),
    assert: ({ exports, update }) => {
      let message = "nothing thrown";
      update({
        children: () => {
          try {
            return Reflect.apply(Object(exports[name]), undefined, [{}]);
          } catch (error) {
            message = String(error);
            return null;
          }
        },
      });
      expect(message, `outside a ${root}`).toBe(
        `Error: ${member} must be rendered inside ${root}.`,
      );
    },
    status: "holds",
  };
}
