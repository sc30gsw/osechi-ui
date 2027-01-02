import { expect } from "vite-plus/test";
import { framesDrawn, computed, unbuilt } from "#/spec/fixtures.ts";
import type {
  Children,
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const sections = ["Header", "Navbar", "Main", "Aside", "Footer", "Section"] as const;

const reference = {
  props: [
    "aside",
    "disabled",
    "footer",
    "grow",
    "header",
    "layout",
    "mode",
    "navbar",
    "padding",
    "resize",
    "transitionDuration",
    "transitionTimingFunction",
    "withBorder",
    "zIndex",
  ],
  parts: ["root", "navbar", "header", "main", "aside", "footer", "section", "resizeHandle"],
  variables: [
    "--app-shell-aside-offset",
    "--app-shell-aside-width",
    "--app-shell-aside-z-index",
    "--app-shell-footer-height",
    "--app-shell-footer-offset",
    "--app-shell-footer-z-index",
    "--app-shell-header-height",
    "--app-shell-header-offset",
    "--app-shell-header-z-index",
    "--app-shell-navbar-offset",
    "--app-shell-navbar-width",
    "--app-shell-navbar-z-index",
    "--app-shell-padding",
    "--app-shell-resize-handle-size",
    "--app-shell-transition-duration",
    "--app-shell-transition-timing-function",
  ],
  exports: [
    "AppShellHeader",
    "AppShellNavbar",
    "AppShellMain",
    "AppShellAside",
    "AppShellFooter",
    "AppShellSection",
    "AppShell.Header",
    "AppShell.Navbar",
    "AppShell.Main",
    "AppShell.Aside",
    "AppShell.Footer",
    "AppShell.Section",
  ],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;
type AppShellProps = PropsOf<"AppShell">;

const holds = { status: "holds" } as const;

const placed = {
  header: { height: 60 },
  navbar: { width: 200, breakpoint: 100 },
  aside: { width: 150, breakpoint: 100 },
  footer: { height: 40 },
} as const satisfies Partial<AppShellProps>;

const part = (name: (typeof sections)[number], props: Props = {}, text: string = name) =>
  unbuilt(`AppShell${name}`, props, text);

const everySection = () => [
  part("Header"),
  part("Navbar"),
  part("Main"),
  part("Aside"),
  part("Footer"),
];

const shell = (props: Props = {}, children: Children = everySection()): Fixture =>
  unbuilt("AppShell", { ...placed, transitionDuration: 0, ...props }, children);

const inAPage = (props: Props = {}): Fixture =>
  unbuilt("Box", { h: 400 }, [shell({ mode: "static", ...props })]);

const of = {
  header: { of: "AppShellHeader", part: "root" },
  navbar: { of: "AppShellNavbar", part: "root" },
  main: { of: "AppShellMain", part: "root" },
  aside: { of: "AppShellAside", part: "root" },
  footer: { of: "AppShellFooter", part: "root" },
} as const;

type Seen = Pick<Rendered, "at">;
type SectionName = keyof typeof of;

const boxOf = ({ at }: Seen, name: SectionName) => {
  const { x, y, width, height } = at(of[name]).getBoundingClientRect();
  return { x, y, width, height };
};
const roomOf = ({ at }: Seen) => {
  const style = getComputedStyle(at(of.main));
  return [style.paddingTop, style.paddingRight, style.paddingBottom, style.paddingLeft].join(" ");
};
const isShown = ({ at }: Seen, name: SectionName) => computed(at(of[name]), "visibility");

const sideEntries = (["navbar", "aside"] as const).flatMap((name): Entry[] => {
  const [breakpoint, start] = name === "navbar" ? (["sm", 768] as const) : (["md", 992] as const);
  const { width } = placed[name];
  const roomBeside = (rendered: Seen) =>
    computed(rendered.at(of.main), name === "navbar" ? "padding-left" : "padding-right");
  return [
    {
      ...holds,
      id: `AppShell.${name}.breakpoint` as ContractId,
      says: `the ${name} is beside the content from its breakpoint up, and covers the whole width below it`,
      about: `prop ${name}`,
      fixture: shell({ [name]: { width, breakpoint } }),
      assert: async (rendered) => {
        await rendered.atWidth(start, () => {
          expect(boxOf(rendered, name).width, "at the breakpoint").toBe(width);
          expect(roomBeside(rendered), "its room").toBe(`${width}px`);
        });
        await rendered.atWidth(start - 1, () => {
          expect(boxOf(rendered, name).width, "a pixel below it").toBe(start - 1);
          expect(roomBeside(rendered), "no room").toBe("0px");
        });
      },
    },
    {
      ...holds,
      id: `AppShell.${name}.responsive-width` as ContractId,
      says: `width of the ${name} takes one value for each breakpoint, and those below its breakpoint do nothing`,
      about: `prop ${name}`,
      fixture: shell({ [name]: { width: { base: 111, md: 222, lg: 333 }, breakpoint: "sm" } }),
      assert: async (rendered) => {
        const at = async (viewport: number, expected: number) =>
          rendered.atWidth(viewport, () =>
            expect(boxOf(rendered, name).width, `at ${viewport}`).toBe(expected),
          );
        await at(700, 700);
        await at(800, 111);
        await at(1000, 222);
        await at(1200, 333);
      },
    },
    {
      ...holds,
      id: `AppShell.${name}.collapsed` as ContractId,
      says: `collapsed takes the ${name} off the page and out of reach, apart for desktop and mobile`,
      about: `prop ${name}`,
      fixture: shell({ [name]: { width, breakpoint, collapsed: { desktop: true } } }),
      assert: async (rendered) => {
        await rendered.atWidth(1200, () => {
          const { x } = boxOf(rendered, name);
          expect(x, "past the edge").toBe(name === "navbar" ? -width : 1200);
          expect(isShown(rendered, name), "out of reach").toBe("hidden");
          expect(roomBeside(rendered), "its room").toBe("0px");
        });
        await rendered.atWidth(500, () => expect(isShown(rendered, name)).toBe("visible"));
        rendered.update({ [name]: { width, breakpoint, collapsed: { mobile: true } } });
        await rendered.atWidth(1200, () => {
          expect(isShown(rendered, name), "mobile only, wide").toBe("visible");
        });
        await rendered.atWidth(500, () => {
          expect(isShown(rendered, name), "mobile only, narrow").toBe("hidden");
        });
      },
    },
    {
      ...holds,
      id: `AppShell.variable.app-shell-${name}-width` as ContractId,
      says: `--app-shell-${name}-width is the width of the ${name}`,
      about: `variable --app-shell-${name}-width`,
      fixture: shell({ style: { [`--app-shell-${name}-width`]: "123px" } }),
      assert: (rendered) => expect(boxOf(rendered, name).width).toBe(123),
    },
  ];
});

const barEntries = (["header", "footer"] as const).flatMap((name): Entry[] => {
  const { height } = placed[name];
  const roomBeside = (rendered: Seen) =>
    computed(rendered.at(of.main), name === "header" ? "padding-top" : "padding-bottom");
  return [
    {
      ...holds,
      id: `AppShell.${name}.height` as ContractId,
      says: `the ${name} is as high as its height, one for each breakpoint, and the content keeps clear of it`,
      about: `prop ${name}`,
      fixture: shell({ [name]: { height: { base: 48, md: 70 } } }),
      assert: async (rendered) => {
        await rendered.atWidth(1200, () => {
          expect(boxOf(rendered, name).height, "wide").toBe(70);
          expect(roomBeside(rendered), "its room").toBe("70px");
        });
        await rendered.atWidth(500, () => {
          expect(boxOf(rendered, name).height, "narrow").toBe(48);
          expect(roomBeside(rendered), "its room").toBe("48px");
        });
      },
    },
    {
      ...holds,
      id: `AppShell.${name}.collapsed` as ContractId,
      says: `collapsed takes the ${name} off the page and out of reach, and gives its room to the content`,
      about: `prop ${name}`,
      fixture: shell({ [name]: { height, collapsed: true } }),
      assert: (rendered) => {
        const { y } = boxOf(rendered, name);
        expect(y, "past the edge").toBe(name === "header" ? -height : window.innerHeight);
        expect(isShown(rendered, name), "out of reach").toBe("hidden");
        expect(roomBeside(rendered), "its room").toBe("0px");
      },
    },
    {
      ...holds,
      id: `AppShell.${name}.offset` as ContractId,
      says: `offset false of the ${name} lets the content and the navbar go under it`,
      about: `prop ${name}`,
      fixture: shell({ [name]: { height, offset: false } }),
      assert: (rendered) => {
        expect(roomBeside(rendered), "no room").toBe("0px");
        expect(boxOf(rendered, name).height, "still there").toBe(height);
        const other = name === "header" ? placed.footer.height : placed.header.height;
        expect(boxOf(rendered, "navbar").height).toBe(window.innerHeight - other);
      },
    },
    {
      ...holds,
      id: `AppShell.variable.app-shell-${name}-height` as ContractId,
      says: `--app-shell-${name}-height is the height of the ${name}`,
      about: `variable --app-shell-${name}-height`,
      fixture: shell({ style: { [`--app-shell-${name}-height`]: "77px" } }),
      assert: (rendered) => expect(boxOf(rendered, name).height).toBe(77),
    },
  ];
});

const roomVariables = {
  "--app-shell-header-offset": "padding-top",
  "--app-shell-aside-offset": "padding-right",
  "--app-shell-footer-offset": "padding-bottom",
  "--app-shell-navbar-offset": "padding-left",
} as const;

const zIndexVariables = {
  "--app-shell-aside-z-index": "aside",
  "--app-shell-footer-z-index": "footer",
  "--app-shell-header-z-index": "header",
  "--app-shell-navbar-z-index": "navbar",
} as const;

type VariableName = (typeof reference)["variables"][number];

const variableEntry = (
  name: VariableName,
  says: string,
  value: string,
  assert: Entry["assert"],
  props: Props = {},
): Entry => ({
  ...holds,
  id: `AppShell.variable.${name.slice(2)}` as ContractId,
  says: `${name} ${says}`,
  about: `variable ${name}`,
  fixture: shell({ ...props, style: { [name]: value } }),
  assert,
});

const withHandle = (rendered: Rendered) => {
  const { createAppShellResize } = rendered.exports as unknown as {
    createAppShellResize: (options: object) => AppShellProps["resize"];
  };
  rendered.update({ resize: rendered.inside(() => createAppShellResize({ navbar: {} })) });
  const handle = rendered.root.querySelector<HTMLElement>("[role=separator]");
  if (handle === null) throw new Error("the navbar has no handle");
  return handle;
};

const entries: readonly Entry[] = [
  {
    ...holds,
    id: "AppShell.resize.handles",
    says: "resize gives a handle to each section that createAppShellResize was told of, over the inner side of its border",
    about: "prop resize",
    fixture: shell(),
    assert: (rendered) => {
      const edge = withHandle(rendered).getBoundingClientRect();
      const navbar = rendered.at(of.navbar);
      const inside = navbar.getBoundingClientRect().left + navbar.clientLeft + navbar.clientWidth;
      expect((edge.left + edge.right) / 2, "its middle").toBeCloseTo(inside, 0);
    },
  },
  variableEntry(
    "--app-shell-resize-handle-size",
    "is the width of the area that takes the pointer",
    "20px",
    (rendered) => expect(computed(withHandle(rendered), "width")).toBe("20px"),
  ),
  {
    ...holds,
    id: "AppShell.semantics.landmarks",
    says: "the sections are the landmarks of a page: header, nav, main, aside and footer",
    about: "every part",
    fixture: shell({}, [
      part("Header"),
      part("Navbar", { "aria-label": "Pages" }),
      part("Main"),
      part("Aside", { "aria-label": "Outline" }),
      part("Footer"),
    ]),
    assert: async (rendered) => {
      const tags = Object.values(of).map((address) => rendered.at(address).localName);
      expect(tags).toEqual(["header", "nav", "main", "aside", "footer"]);
      expect(await rendered.axe(), "axe").toEqual([]);
    },
  },
  {
    ...holds,
    id: "AppShell.layout.default",
    says: "the header and the footer take the whole width, and the navbar and the aside stand between them",
    about: "prop layout",
    fixture: shell(),
    assert: async (rendered) => {
      await rendered.atWidth(1200, () => {
        const height = window.innerHeight;
        const between = { y: 60, height: height - 100 };
        expect(boxOf(rendered, "header")).toEqual({ x: 0, y: 0, width: 1200, height: 60 });
        expect(boxOf(rendered, "navbar")).toEqual({ x: 0, width: 200, ...between });
        expect(boxOf(rendered, "aside")).toEqual({ x: 1050, width: 150, ...between });
        expect(boxOf(rendered, "footer")).toEqual({
          x: 0,
          y: height - 40,
          width: 1200,
          height: 40,
        });
        expect(roomOf(rendered), "the room of the content").toBe("60px 150px 40px 200px");
      });
    },
  },
  {
    ...holds,
    id: "AppShell.layout.alt",
    says: "layout alt gives the navbar and the aside the whole height, with the header and the footer between them",
    about: "prop layout",
    fixture: shell({ layout: "alt" }),
    assert: async (rendered) => {
      await rendered.atWidth(1200, () => {
        const height = window.innerHeight;
        expect(boxOf(rendered, "navbar")).toEqual({ x: 0, y: 0, width: 200, height });
        expect(boxOf(rendered, "aside")).toEqual({ x: 1050, y: 0, width: 150, height });
        expect(boxOf(rendered, "header")).toEqual({ x: 200, y: 0, width: 850, height: 60 });
        expect(boxOf(rendered, "footer")).toEqual({
          x: 200,
          y: height - 40,
          width: 850,
          height: 40,
        });
      });
    },
  },
  {
    ...holds,
    id: "AppShell.layout.right-to-left",
    says: "in a page that runs right to left the navbar is on the right, and it leaves over the right edge",
    about: "prop navbar",
    fixture: { ...shell({ navbar: { ...placed.navbar, collapsed: {} } }), pageDir: "rtl" },
    assert: async (rendered) => {
      await rendered.atWidth(1200, () => expect(boxOf(rendered, "navbar").x).toBe(1000));
      rendered.update({ navbar: { ...placed.navbar, collapsed: { desktop: true } } });
      await rendered.atWidth(1200, () => expect(boxOf(rendered, "navbar").x).toBe(1200));
    },
  },
  {
    ...holds,
    id: "AppShell.mode.static",
    says: "mode static lays the sections out in the element around it, which scrolls the shell inside itself",
    about: "prop mode",
    fixture: inAPage(),
    assert: async (rendered) => {
      await rendered.atWidth(1200, () => {
        const top = boxOf(rendered, "header").y;
        const boxes = (["navbar", "main", "aside"] as const).map((name) => {
          const { x, y, width, height } = boxOf(rendered, name);
          return { x: Math.round(x), y: y - top, width, height };
        });
        expect(boxes).toEqual([
          { x: 0, y: 60, width: 200, height: 300 },
          { x: 200, y: 60, width: 850, height: 300 },
          { x: 1050, y: 60, width: 150, height: 300 },
        ]);
        expect(computed(rendered.at(of.header), "position"), "the header").toBe("sticky");
        expect(roomOf(rendered), "no room to keep").toBe("0px 0px 0px 0px");
      });
    },
  },
  {
    ...holds,
    id: "AppShell.mode.static-alt",
    says: "mode static takes layout alt too, and a collapsed navbar gives its column to the content",
    about: "prop mode",
    fixture: inAPage({ layout: "alt", navbar: { ...placed.navbar, collapsed: { desktop: true } } }),
    assert: async (rendered) => {
      await rendered.atWidth(1200, () => {
        expect(boxOf(rendered, "navbar").width, "the navbar").toBe(0);
        expect(boxOf(rendered, "main").width, "the content").toBe(1050);
        expect(boxOf(rendered, "header").width, "the header").toBe(1050);
        expect(boxOf(rendered, "aside").height, "the aside").toBe(400);
      });
    },
  },
  {
    ...holds,
    id: "AppShell.mode.static-offset",
    says: "in the static mode a bar has its room, also with offset false",
    about: "prop mode",
    fixture: inAPage({ header: { height: 60, offset: false } }),
    assert: (rendered) => {
      const { y, height } = boxOf(rendered, "header");
      expect(boxOf(rendered, "main").y).toBe(y + height);
    },
  },
  {
    ...holds,
    id: "AppShell.padding.main",
    says: "padding is the space around the content, on top of the room of the sections, and takes one value for each breakpoint",
    about: "prop padding",
    fixture: shell({ padding: { base: 10, md: "xl" } }),
    assert: async (rendered) => {
      await rendered.atWidth(1200, () => expect(roomOf(rendered)).toBe("92px 182px 72px 232px"));
      await rendered.atWidth(500, () => expect(roomOf(rendered)).toBe("70px 160px 50px 210px"));
    },
  },
  {
    ...holds,
    id: "AppShell.border.each",
    says: "every section draws a line on the edge that faces the content unless withBorder is false, and one section decides for itself",
    about: "prop withBorder",
    fixture: shell({}, [part("Header", { withBorder: true }), ...everySection().slice(1)]),
    assert: (rendered) => {
      const edges = {
        header: "border-bottom-width",
        navbar: "border-right-width",
        aside: "border-left-width",
        footer: "border-top-width",
      } as const;
      const lines = () =>
        (["header", "navbar", "aside", "footer"] as const).map((name) =>
          computed(rendered.at(of[name]), edges[name]),
        );
      expect(lines(), "unless given").toEqual(["1px", "1px", "1px", "1px"]);
      rendered.update({ withBorder: false });
      expect(lines(), "off for the shell").toEqual(["1px", "0px", "0px", "0px"]);
    },
  },
  {
    ...holds,
    id: "AppShell.z-index.sections",
    says: "in the fixed mode, zIndex is the z-index of the header and the footer, and the navbar and the aside are one above it unless they have their own",
    about: "prop zIndex",
    fixture: shell({}, [
      ...everySection().slice(0, 3),
      part("Aside", { zIndex: 7 }),
      part("Footer"),
    ]),
    assert: (rendered) => {
      const order = () =>
        (["header", "footer", "navbar", "aside"] as const).map((name) =>
          computed(rendered.at(of[name]), "z-index"),
        );
      expect(order(), "unless given").toEqual(["100", "100", "101", "7"]);
      rendered.update({ zIndex: 300 });
      expect(order(), "300").toEqual(["300", "300", "301", "7"]);
    },
  },
  {
    ...holds,
    id: "AppShell.z-index.static",
    says: "in the static mode the navbar and the aside are one below the header and the footer, and one above them where they cover the content",
    about: "prop zIndex",
    fixture: inAPage(),
    assert: async (rendered) => {
      const order = () =>
        (["header", "footer", "navbar", "aside"] as const).map((name) =>
          computed(rendered.at(of[name]), "z-index"),
        );
      await rendered.atWidth(1200, () => {
        expect(order(), "beside the content").toEqual(["100", "100", "99", "99"]);
      });
      await rendered.atWidth(90, () => {
        expect(order(), "over the content").toEqual(["100", "100", "101", "101"]);
      });
    },
  },
  {
    ...holds,
    id: "AppShell.z-index.static-alt",
    says: "in the static mode with layout alt the navbar and the aside are one above the header and the footer",
    about: "prop zIndex",
    fixture: inAPage({ layout: "alt" }),
    assert: (rendered) => {
      expect(
        (["header", "navbar", "aside"] as const).map((name) =>
          computed(rendered.at(of[name]), "z-index"),
        ),
      ).toEqual(["100", "101", "101"]);
    },
  },
  {
    ...holds,
    id: "AppShell.transition.duration",
    says: "transitionDuration is how long a section takes to come and go, 200 milliseconds unless given",
    about: "prop transitionDuration",
    fixture: shell({ transitionDuration: undefined }),
    assert: async (rendered) => {
      const time = () => computed(rendered.at(of.navbar), "transition-duration");
      expect(time(), "unless given").toBe("0.2s");
      rendered.update({ transitionDuration: 500 });
      expect(time(), "500").toBe("0.5s");
      await framesDrawn(4);
    },
  },
  {
    ...holds,
    id: "AppShell.transition.reduced-motion",
    says: "a section comes and goes at once for a user who wants less motion",
    about: "prop transitionDuration",
    fixture: shell({ transitionDuration: 500 }),
    media: { reducedMotion: true },
    assert: (rendered) => {
      expect(computed(rendered.at(of.navbar), "transition-property")).toBe("none");
      expect(computed(rendered.at(of.main), "transition-property")).toBe("none");
    },
  },
  {
    ...holds,
    id: "AppShell.transition.timing",
    says: "transitionTimingFunction is the easing of the sections, ease unless given",
    about: "prop transitionTimingFunction",
    fixture: shell(),
    assert: (rendered) => {
      const easing = () => computed(rendered.at(of.navbar), "transition-timing-function");
      expect(easing(), "unless given").toBe("ease");
      rendered.update({ transitionTimingFunction: "linear" });
      expect(easing(), "linear").toBe("linear");
    },
  },
  {
    ...holds,
    id: "AppShell.disabled.sections",
    says: "disabled leaves only the content, over the whole page",
    about: "prop disabled",
    fixture: shell({ disabled: true, padding: 8 }),
    assert: async (rendered) => {
      const { all, update } = rendered;
      const others = () =>
        [of.header, of.navbar, of.aside, of.footer].map((address) => all(address).length);
      expect(others(), "disabled").toEqual([0, 0, 0, 0]);
      expect(roomOf(rendered), "the room").toBe("8px 8px 8px 8px");
      update({ disabled: false });
      await framesDrawn(4);
      expect(others(), "enabled").toEqual([1, 1, 1, 1]);
    },
  },
  {
    ...holds,
    id: "AppShell.section.grow",
    says: "a section with grow takes the height that the others leave",
    about: "prop grow",
    fixture: shell({}, [
      unbuilt("AppShellNavbar", {}, [
        part("Section", { h: 50 }),
        part("Section", { grow: true }),
        part("Section", { h: 30 }),
      ]),
    ]),
    assert: ({ all }) => {
      const heights = all({ of: "AppShellSection", part: "root" }).map(
        (element) => element.getBoundingClientRect().height,
      );
      expect(heights).toEqual([50, window.innerHeight - 180, 30]);
    },
  },
  ...sideEntries,
  ...barEntries,
  ...Object.entries(roomVariables).map(([name, property]) =>
    variableEntry(
      name as keyof typeof roomVariables,
      "is the room that the content keeps clear",
      "33px",
      (rendered) => expect(computed(rendered.at(of.main), property)).toBe("33px"),
    ),
  ),
  ...Object.entries(zIndexVariables).map(([name, section]) =>
    variableEntry(
      name as keyof typeof zIndexVariables,
      `is the z-index that the zIndex of the ${section} sets`,
      "1",
      (rendered) => {
        rendered.at(of[section]).style.setProperty(name, "42");
        expect(computed(rendered.at(of[section]), "z-index")).toBe("42");
      },
    ),
  ),
  variableEntry("--app-shell-padding", "is the space around the content", "5px", (rendered) =>
    expect(roomOf(rendered)).toMatch(/^65px .* 45px /),
  ),
  variableEntry(
    "--app-shell-transition-duration",
    "is how long a section takes to come and go",
    "3s",
    (rendered) => expect(computed(rendered.at(of.navbar), "transition-duration")).toBe("3s"),
  ),
  variableEntry(
    "--app-shell-transition-timing-function",
    "is the easing of the sections",
    "linear",
    (rendered) =>
      expect(computed(rendered.at(of.navbar), "transition-timing-function")).toBe("linear"),
  ),
  ...sections.flatMap((name) =>
    ([`AppShell${name}`, `AppShell.${name}`] as const).map((path): Entry => ({
      ...holds,
      id: `AppShell.export.${path.replace(".", "-")}` as ContractId,
      says: `${path} is a <${name === "Navbar" ? "nav" : name === "Section" ? "div" : name.toLowerCase()}>`,
      about: `export ${path}`,
      fixture: shell({}, [unbuilt(path, {}, name)]),
      assert: ({ at }) => {
        const tag = at({ of: `AppShell${name}`, part: "root" }).localName;
        expect(tag).toBe(
          name === "Navbar" ? "nav" : name === "Section" ? "div" : name.toLowerCase(),
        );
      },
    })),
  ),
];

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const memberReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberEntries = sections.flatMap((name) => {
  const component: ComponentName = `AppShell${name}`;
  const areas = name.toLowerCase();
  return [
    ...memberSuite({
      component,
      id: (area) => `AppShell.${areas}-${area}` as ContractId,
      reference: memberReference,
      fixture: (props) =>
        unbuilt("AppShell", name === "Main" ? { mode: "static" } : {}, [part(name, props)]),
      statuses: {
        ...statuses,
        ...(name === "Main" || name === "Section"
          ? { vars: undefined, "static varsResolver": undefined }
          : {}),
        ...(name === "Section" ? { renderRoot: "holds" } : {}),
      } as const,
    }).map((entry) => onMember(component, [component], entry)),
    outsideItsRoot(
      component,
      `AppShell.${name}`,
      "AppShell",
      `AppShell.${areas}-context.outside` as ContractId,
    ),
  ];
});

const carries: MemberEntry = {
  id: "AppShell.members.styles-api",
  says: "AppShell: classes and styles reach its sections by name, and unstyled takes the look off all of them",
  about: "every part",
  fixture: shell({
    classes: { navbar: "a-navbar" },
    styles: { navbar: { opacity: "0.3" }, main: { opacity: "0.4" } },
  }),
  assert: ({ at, update }) => {
    expect(at(of.navbar).classList.contains("a-navbar"), "classes.navbar").toBe(true);
    expect(computed(at(of.navbar), "opacity"), "styles.navbar").toBe("0.3");
    expect(computed(at(of.main), "opacity"), "styles.main").toBe("0.4");
    update({ unstyled: true });
    expect(computed(at(of.navbar), "position"), "unstyled").toBe("static");
  },
  status: "holds",
};

export const appShellSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...memberSuite({
      component: "AppShell",
      id: (area) => `AppShell.${area}` as ContractId,
      reference,
      fixture: (props) =>
        shell(props, [
          part("Header"),
          unbuilt("AppShellNavbar", {}, [part("Section")]),
          part("Main"),
          part("Aside"),
          part("Footer"),
        ]),
      statuses,
      partsElsewhere: ["resizeHandle"],
    }),
    ...memberEntries,
    carries,
  ],
};
