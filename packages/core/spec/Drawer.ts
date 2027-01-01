import { expect, vi } from "vite-plus/test";
import { drawerBehaviour } from "#/spec/drawer-behaviour.ts";
import { drawer, drawerOfParts } from "#/spec/drawer-actions.ts";
import { drawerMembers } from "#/spec/drawer-members.ts";
import {
  type DrawerEntry,
  drawerMember as member,
  drawerReference as reference,
} from "#/spec/drawer-reference.ts";
import { computed, drawnUntil, fixture, pixelsInRem, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props } from "#/spec/format.ts";
import { isOpen } from "#/spec/modal-actions.ts";

const box = (element: Element) => element.getBoundingClientRect();

const longText = Array.from({ length: 400 }, (_, index) => `Line ${index}`).join(" words ");

const corners = (element: Element) =>
  ["top-left", "top-right", "bottom-right", "bottom-left"].map((corner) =>
    computed(element, `border-${corner}-radius`),
  );

function expectAt(content: HTMLElement, side: "left" | "right" | "top" | "bottom"): void {
  const { left, top, right, bottom, width, height } = box(content);
  const page = { width: window.innerWidth, height: window.innerHeight };
  const found = {
    left: { rests: left, reach: width, along: height, page: page.height },
    right: { rests: page.width - right, reach: width, along: height, page: page.height },
    top: { rests: top, reach: height, along: width, page: page.width },
    bottom: { rests: page.height - bottom, reach: height, along: width, page: page.width },
  }[side];
  expect(content.dataset.position, "data-position").toBe(side);
  expect(found.rests, `the gap at the ${side}`).toBeCloseTo(0, 0);
  expect(found.reach, "how far it reaches").toBeCloseTo(200, 0);
  expect(found.along, "along that side").toBeCloseTo(found.page, 0);
}

const layout: readonly DrawerEntry[] = [
  ...(["left", "right", "top", "bottom"] as const).map((position): DrawerEntry => ({
    id: `Drawer.position.${position}`,
    says: `position="${position}" puts the content against the ${position} of the page and along the whole of it, and size is how far it reaches in`,
    about: "prop position",
    fixture: drawer({ position, size: 200 }),
    assert: ({ at }) => expectAt(at({ part: "content" }), position),
    status: "holds",
  })),
  {
    id: "Drawer.position.default",
    says: "a Drawer given no position is at the left",
    about: "prop position",
    fixture: drawer({ size: 200 }),
    assert: ({ at }) => expectAt(at({ part: "content" }), "left"),
    status: "holds",
  },
  {
    id: "Drawer.position.right-to-left",
    says: "in a right-to-left page left is the right side of the page and right the left one, and data-position names the side it is at",
    about: "prop position",
    fixture: unbuilt("DirectionProvider", { initialDirection: "rtl", detectDirection: false }, [
      drawer({ position: "left", size: 200 }),
    ]),
    assert: ({ at, update }) => {
      const content = at({ of: "Drawer", part: "content" });
      expectAt(content, "right");
      update({ position: "right" }, 1);
      expectAt(content, "left");
    },
    status: "holds",
  },
  {
    id: "Drawer.size.value",
    says: "size sets --drawer-size on the root, a number of pixels in rem or a CSS length as given",
    about: "prop size",
    fixture: drawer({ size: 300 }),
    assert: ({ root, at, update }) => {
      expect(computed(root, "--drawer-size"), "--drawer-size of 300").toBe(pixelsInRem(300));
      expect(box(at({ part: "content" })).width, "the width of 300").toBe(300);
      update({ size: "15rem" });
      expect(box(at({ part: "content" })).width, "the width of 15rem").toBe(240);
    },
    status: "holds",
  },
  {
    id: "Drawer.size.scale",
    says: "each key of the drawer-size scale names data-size on the root and reaches further than the one before",
    about: "prop size",
    fixture: drawer(),
    assert: ({ root, update }) => {
      const reaches = ["xs", "sm", "md", "lg", "xl"].map((size) => {
        update({ size });
        expect(root.dataset.size, "data-size").toBe(size);
        return Number.parseFloat(computed(root, "--drawer-size").replace("calc(", ""));
      });
      expect(reaches, "in order").toEqual(reaches.toSorted((one, other) => one - other));
      expect(new Set(reaches).size, "steps").toBe(5);
    },
    status: "holds",
  },
  {
    id: "Drawer.size.auto",
    says: 'size="auto" makes the content as large as what it holds',
    about: "prop size",
    fixture: drawer({ size: "auto", position: "bottom" }),
    assert: ({ at }) => {
      const { height } = box(at({ part: "content" }));
      expect(height, "it holds its header").toBeGreaterThan(box(at({ part: "header" })).height);
      expect(height, "and little more").toBeLessThan(window.innerHeight / 2);
    },
    status: "holds",
  },
  {
    id: "Drawer.size.auto-long",
    says: 'a Drawer with size="auto" that holds more than the page has room for stays smaller than the page and scrolls',
    about: "prop size",
    fixture: drawer({ size: "auto", position: "bottom" }, longText.repeat(8)),
    assert: ({ at }) => {
      const viewport = at({ part: "viewport" });
      expect(box(at({ part: "content" })).height, "its height").toBeLessThan(window.innerHeight);
      expect(viewport.scrollHeight, "it scrolls").toBeGreaterThan(viewport.clientHeight);
    },
    status: "holds",
  },
  {
    id: "Drawer.variables.drawer-size",
    says: "--drawer-size given in the root's style sizes the content",
    about: "variable --drawer-size",
    fixture: drawer({ style: { "--drawer-size": "250px" } }),
    assert: ({ at }) => expect(box(at({ part: "content" })).width, "the width").toBe(250),
    status: "holds",
  },
  {
    id: "Drawer.offset.value",
    says: "offset sets --drawer-offset on the root, the space between the content and the sides of the page",
    about: "prop offset",
    fixture: drawer({ offset: 16, size: 200 }),
    assert: ({ root, at }) => {
      expect(computed(root, "--drawer-offset"), "--drawer-offset of 16").toBe(pixelsInRem(16));
      const { left, top, bottom, width } = box(at({ part: "content" }));
      expect([left, top, window.innerHeight - bottom, width], "left, top, below, width").toEqual([
        16, 16, 16, 200,
      ]);
    },
    status: "holds",
  },
  {
    id: "Drawer.variables.drawer-offset",
    says: "--drawer-offset given in the root's style is the space beside the content",
    about: "variable --drawer-offset",
    fixture: drawer({ style: { "--drawer-offset": "24px" } }),
    assert: ({ at }) => expect(box(at({ part: "content" })).left, "the left").toBe(24),
    status: "holds",
  },
  {
    id: "Drawer.radius.default",
    says: "with no radius a Drawer at the bottom or the top rounds the two corners that point into the page, and one at a side rounds none",
    about: "prop radius",
    fixture: drawer({ position: "bottom" }),
    assert: ({ at, update }) => {
      const read = () => corners(at({ part: "content" })).map((corner) => corner !== "0px");
      expect(read(), "at the bottom").toEqual([true, true, false, false]);
      update({ position: "top" });
      expect(read(), "at the top").toEqual([false, false, true, true]);
      update({ position: "left" });
      expect(read(), "at the left").toEqual([false, false, false, false]);
    },
    status: "holds",
  },
  {
    id: "Drawer.radius.value",
    says: "radius sets --drawer-radius on the root, which rounds all four corners",
    about: "prop radius",
    fixture: drawer({ radius: 12 }),
    assert: ({ root, at }) => {
      expect(computed(root, "--drawer-radius"), "--drawer-radius of 12").toBe(pixelsInRem(12));
      expect(corners(at({ part: "content" })), "the corners").toEqual(
        Array.from({ length: 4 }, () => "12px"),
      );
    },
    status: "holds",
  },
  {
    id: "Drawer.variables.drawer-radius",
    says: "--drawer-radius given in the root's style rounds the content",
    about: "variable --drawer-radius",
    fixture: drawer({ style: { "--drawer-radius": "3px" } }),
    assert: ({ at }) => expect(corners(at({ part: "content" }))[0], "a corner").toBe("3px"),
    status: "holds",
  },
  {
    id: "Drawer.padding.value",
    says: "padding sets --mb-padding on the root, which pads the header, the body and the footer",
    about: "prop padding",
    fixture: drawerOfParts({ root: { padding: 10 } }),
    assert: ({ root, at }) => {
      expect(computed(root, "--mb-padding"), "--mb-padding of 10").toBe(pixelsInRem(10));
      for (const part of [member.header, member.body, member.footer]) {
        expect(computed(at(part), "padding-left"), part.of).toBe("10px");
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.variables.mb-padding",
    says: "--mb-padding given in the root's style pads the body",
    about: "variable --mb-padding",
    fixture: drawer({ style: { "--mb-padding": "7px" } }),
    assert: ({ at }) => expect(computed(at({ part: "body" }), "padding-left")).toBe("7px"),
    status: "holds",
  },
  {
    id: "Drawer.shadow.value",
    says: "shadow is the content's shadow",
    about: "prop shadow",
    fixture: drawer({ shadow: "0 0 0 3px rgb(250, 128, 114)" }),
    assert: ({ at }) =>
      expect(computed(at({ part: "content" }), "box-shadow")).toBe(
        "rgb(250, 128, 114) 0px 0px 0px 3px",
      ),
    status: "holds",
  },
  {
    id: "Drawer.variables.mb-shadow",
    says: "--mb-shadow given in the root's style is the content's shadow",
    about: "variable --mb-shadow",
    fixture: drawer({ style: { "--mb-shadow": "none" } }),
    assert: ({ at }) => expect(computed(at({ part: "content" }), "box-shadow")).toBe("none"),
    status: "holds",
  },
  {
    id: "Drawer.z-index.value",
    says: "zIndex sets --mb-z-index on the root and --overlay-z-index on the overlay",
    about: "prop zIndex",
    fixture: drawer({ zIndex: 0 }),
    assert: ({ root, at }) => {
      expect(computed(root, "--mb-z-index"), "--mb-z-index").toBe("0");
      expect(computed(at({ part: "overlay" }), "--overlay-z-index"), "the overlay's").toBe("0");
    },
    status: "holds",
  },
  {
    id: "Drawer.z-index.default",
    says: "with no zIndex, --mb-z-index is 200",
    about: "variable --mb-z-index",
    fixture: drawer(),
    assert: ({ root }) => expect(computed(root, "--mb-z-index")).toBe("200"),
    status: "holds",
  },
  {
    id: "Drawer.full-screen.fills",
    says: "fullScreen sets data-full-screen on the root and the content, which fills the page with square corners whatever size, offset and radius are",
    about: "prop fullScreen",
    fixture: drawer({ fullScreen: true, size: 200, offset: 16, radius: 12, position: "bottom" }),
    assert: ({ root, at }) => {
      const content = at({ part: "content" });
      expect(root.hasAttribute("data-full-screen"), "on the root").toBe(true);
      expect(content.hasAttribute("data-full-screen"), "on the content").toBe(true);
      expect(box(content).toJSON(), "the content's box").toMatchObject({
        top: 0,
        left: 0,
        width: window.innerWidth,
        height: window.innerHeight,
      });
      expect(new Set(corners(content)), "the corners").toEqual(new Set(["0px"]));
    },
    status: "holds",
  },
  {
    id: "Drawer.full-screen.below",
    says: "fullScreenBelow fills the page only while the page is narrower than it",
    about: "prop fullScreenBelow",
    fixture: drawer({ fullScreenBelow: 1, size: 100 }),
    assert: async ({ at, update }) => {
      const content = at({ part: "content" });
      expect(content.hasAttribute("data-full-screen"), "on a wider page").toBe(false);
      update({ fullScreenBelow: window.innerWidth + 1 });
      await vi.waitFor(() =>
        expect(content.hasAttribute("data-full-screen"), "on a narrower one").toBe(true),
      );
      expect(box(content).width, "the width").toBe(window.innerWidth);
    },
    status: "holds",
  },
  ...(["header", "footer"] as const).map((part): DrawerEntry => {
    const prop = part === "header" ? "stickyHeader" : "stickyFooter";
    return {
      id: `Drawer.sticky.${part}`,
      says: `the ${part} stays in view while the body scrolls, and with ${prop}={false} it scrolls with it`,
      about: `prop ${prop}`,
      fixture: unbuilt("Drawer.Root", { opened: true, size: 200 }, [
        fixture("Drawer.Content", {}, [
          fixture("Drawer.Header", {}, "Header"),
          fixture("Drawer.Body", {}, longText),
          fixture("Drawer.Footer", {}, "Footer"),
        ]),
      ]),
      assert: ({ at, update }) => {
        const viewport = at({ of: "Drawer.Content", part: "viewport" });
        const inView = () => {
          const { top, bottom } = box(at(member[part]));
          const page = box(viewport);
          return top >= page.top - 1 && bottom <= page.bottom + 1;
        };
        viewport.scrollTop = 200;
        expect(viewport.scrollTop, "scrolled").toBe(200);
        expect(inView(), "in view").toBe(true);
        update({ [prop]: false });
        expect(inView(), `with ${prop} false`).toBe(false);
      },
      status: "holds",
    };
  }),
];

const pieces: readonly DrawerEntry[] = [
  {
    id: "Drawer.parts.compound",
    says: "Drawer.Root with its members renders an open modal dialog that its title names, with the Close button in its header",
    about: "export DrawerRoot",
    fixture: drawerOfParts(),
    assert: ({ all, at }) => {
      const content = at(member.content);
      expect(content.getAttribute("role"), "the content's role").toBe("dialog");
      expect(content.getAttribute("aria-modal"), "aria-modal").toBe("true");
      expect(content.getAttribute("aria-labelledby"), "its name").toBe(at(member.title).id);
      expect(at(member.title).localName, "the title's element").toBe("h2");
      expect(at(member.close).closest("header"), "the header").toBe(at(member.header));
      expect(all(member.overlay), "overlays").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Drawer.statics.members",
    says: "Drawer.Root, Overlay, Content, Header, Title, CloseButton, Body and Footer are the exports of those names",
    about: "export DrawerRoot",
    fixture: drawer(),
    assert: ({ exports }) => {
      for (const name of reference.exports.filter((each) => each !== "createDrawerCloseGuard")) {
        const found = Reflect.get(Object(exports["Drawer"]), name.slice("Drawer".length));
        expect(found, name).toBeTypeOf("function");
        expect(found, name).toBe(exports[name]);
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.overlay.backdrop",
    says: "Drawer.Overlay is the open Drawer's backdrop, an Overlay that covers the page and holds its children",
    about: "export DrawerOverlay",
    fixture: unbuilt("Drawer.Root", { opened: true }, [
      unbuilt("Drawer.Overlay", {}, "Loading"),
      fixture("Drawer.Content", {}, "Body"),
    ]),
    assert: ({ at }) => {
      const overlay = at(member.overlay);
      expect(overlay.getAttribute("role"), "its role").toBe("presentation");
      expect(isOpen(overlay), "shown").toBe(true);
      expect(overlay.classList, "an Overlay").toContain("osechi-Overlay-root");
      expect(overlay.textContent, "its children").toBe("Loading");
      expect([box(overlay).width, box(overlay).height], "it covers the page").toEqual([
        window.innerWidth,
        window.innerHeight,
      ]);
    },
    status: "holds",
  },
  {
    id: "Drawer.content.own-look",
    says: "radius and shadow given to Drawer.Content win over those of Drawer.Root, which show again without them",
    about: "export DrawerContent",
    fixture: drawerOfParts({
      root: { radius: 4, shadow: "0 0 0 1px red" },
      content: { radius: 12, shadow: "0 0 0 3px red" },
    }),
    assert: ({ at, update }) => {
      const read = () => [
        corners(at(member.content))[0],
        computed(at(member.content), "box-shadow").match(/\dpx$/)?.[0],
      ];
      expect(read(), "the content's own").toEqual(["12px", "3px"]);
      update({ radius: undefined, shadow: undefined }, 2);
      expect(read(), "the root's").toEqual(["4px", "1px"]);
    },
    status: "holds",
  },
  {
    id: "Drawer.header.element",
    says: "Drawer.Header is a header element and Drawer.Footer a footer element",
    about: "export DrawerHeader",
    fixture: drawerOfParts(),
    assert: ({ at }) => {
      expect(at(member.header).localName, "the header").toBe("header");
      expect(at(member.footer).localName, "the footer").toBe("footer");
    },
    status: "holds",
  },
  {
    id: "Drawer.footer.at-the-end",
    says: "Drawer.Footer is at the end of the content however little the body holds",
    about: "export DrawerFooter",
    fixture: drawerOfParts(),
    assert: ({ at }) =>
      expect(box(at(member.footer)).bottom, "its bottom").toBeCloseTo(
        box(at(member.content)).bottom,
        0,
      ),
    status: "holds",
  },
  {
    id: "Drawer.title.attributes-id",
    says: "attributes cannot move Drawer.Title's id, which the dialog's aria-labelledby names",
    about: "export DrawerTitle",
    fixture: drawerOfParts({ root: { attributes: { title: { id: "elsewhere" } } } }),
    assert: ({ at }) => {
      expect(at(member.title).id, "the title's id").not.toBe("elsewhere");
      expect(at(member.content).getAttribute("aria-labelledby"), "the dialog's name").toBe(
        at(member.title).id,
      );
    },
    status: "holds",
  },
  {
    id: "Drawer.close.close-button",
    says: "Drawer.CloseButton is a CloseButton named Close, which takes CloseButton's size and variant",
    about: "export DrawerCloseButton",
    fixture: drawerOfParts({ close: { size: "lg", variant: "subtle" } }),
    assert: ({ at }) => {
      const close = at(member.close);
      expect(close.classList, "its classes").toContain("osechi-CloseButton-root");
      expect(close.getAttribute("aria-label"), "its name").toBe("Close");
      expect(close.dataset.size, "its size").toBe("lg");
      expect(close.dataset.variant, "its variant").toBe("subtle");
    },
    status: "holds",
  },
  {
    id: "Drawer.close.variant-default",
    says: "the variant of Drawer.CloseButton is transparent by default",
    about: "export DrawerCloseButton",
    fixture: drawerOfParts({}),
    assert: ({ at }) => {
      expect(at(member.close).dataset.variant, "its variant").toBe("transparent");
    },
    status: "holds",
  },
  {
    id: "Drawer.body.content",
    says: "Drawer.Body holds the content and describes the dialog",
    about: "export DrawerBody",
    fixture: drawerOfParts(),
    assert: ({ at }) => {
      expect(at(member.body).textContent, "its content").toBe("Body");
      expect(at(member.content).getAttribute("aria-describedby"), "described by").toBe(
        at(member.body).id,
      );
    },
    status: "holds",
  },
  {
    id: "Drawer.label.optional",
    says: "label is the heading that names the dialog, and a Drawer with no label and withCloseButton={false} has no header",
    about: "prop label",
    fixture: drawer(),
    assert: ({ all, at, update }) => {
      expect(at({ part: "title" }).textContent, "the heading").toBe("Places");
      expect(at({ part: "content" }).getAttribute("aria-labelledby"), "the dialog's name").toBe(
        at({ part: "title" }).id,
      );
      update({ label: undefined });
      expect(all({ part: "title" }), "titles with no label").toHaveLength(0);
      expect(all({ part: "close" }), "close buttons with no label").toHaveLength(1);
      update({ withCloseButton: false });
      expect(all({ part: "header" }), "headers with neither").toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Drawer.close-button.toggle",
    says: "an open Drawer has a Close button in its header, and withCloseButton={false} has none",
    about: "prop withCloseButton",
    fixture: drawer(),
    assert: ({ all, update }) => {
      expect(all({ part: "close" }), "by default").toHaveLength(1);
      update({ withCloseButton: false });
      expect(all({ part: "close" }), "with false").toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Drawer.close-button.props",
    says: "closeButtonProps reach the Close button",
    about: "prop closeButtonProps",
    fixture: drawer({ closeButtonProps: { "aria-label": "Dismiss", size: "lg" } }),
    assert: ({ at }) => {
      expect(at({ part: "close" }).getAttribute("aria-label"), "its name").toBe("Dismiss");
      expect(at({ part: "close" }).dataset.size, "its size").toBe("lg");
    },
    status: "holds",
  },
  {
    id: "Drawer.overlay.toggle",
    says: "an open Drawer draws its overlay, and withOverlay={false} draws none",
    about: "prop withOverlay",
    fixture: drawer(),
    assert: ({ all, update }) => {
      expect(all({ part: "overlay" }), "by default").toHaveLength(1);
      update({ withOverlay: false });
      expect(all({ part: "overlay" }), "with false").toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Drawer.overlay.look",
    says: "overlayProps takes the look of an Overlay",
    about: "prop overlayProps",
    fixture: drawer({
      overlayProps: { color: "#ff0000", backgroundOpacity: 0.25, blur: 4, "data-given": "overlay" },
    }),
    assert: ({ at }) => {
      const overlay = at({ part: "overlay" });
      expect(overlay.dataset.given, "an attribute").toBe("overlay");
      expect(computed(overlay, "background-color"), "colour").toMatch(
        /^(?:rgba\(255, 0, 0, 0\.25\)|color\(srgb 1 0 0 \/ 0\.25\))$/,
      );
      expect(computed(overlay, "backdrop-filter"), "blur").toBe("blur(4px)");
    },
    status: "holds",
  },
  {
    id: "Drawer.handle.toggle",
    says: "withHandle draws a bar at the edge that points into the page, hidden from assistive technology, and none by default",
    about: "prop withHandle",
    fixture: drawer({ size: 200 }),
    assert: ({ all, at, update }) => {
      expect(all({ part: "handle" }), "by default").toHaveLength(0);
      update({ withHandle: true });
      const handle = at({ part: "handle" });
      expect(handle.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
      expect(box(handle).left, "at the inner edge").toBeGreaterThan(195);
      expect(box(handle).top + box(handle).height / 2, "halfway along it").toBeCloseTo(
        window.innerHeight / 2,
        0,
      );
    },
    status: "holds",
  },
  {
    id: "Drawer.handle.position",
    says: 'the bar is outside the content, and inside it with dragHandlePosition="inside", at each side of the page',
    about: "prop dragHandlePosition",
    fixture: drawer({ size: 200, withHandle: true }),
    assert: ({ at, update }) => {
      const middleIsWithin = () => {
        const [bar, content] = [box(at({ part: "handle" })), box(at({ part: "content" }))];
        const x = bar.left + bar.width / 2;
        const y = bar.top + bar.height / 2;
        const isWithin =
          x > content.left && x < content.right && y > content.top && y < content.bottom;
        const straddles =
          bar.left < content.right &&
          bar.right > content.left &&
          bar.top < content.bottom &&
          bar.bottom > content.top;
        return isWithin === straddles ? isWithin : "astride the edge";
      };
      for (const position of ["left", "right", "top", "bottom"]) {
        update({ position, dragHandlePosition: "outside" });
        expect(middleIsWithin(), `outside at the ${position}`).toBe(false);
        update({ dragHandlePosition: "inside" });
        expect(middleIsWithin(), `inside at the ${position}`).toBe(true);
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.id.ids",
    says: "an id given to the Drawer is its root's, and its title's and body's ids are that id with -title and -body",
    about: "prop id",
    fixture: drawer({ id: "places" }),
    assert: ({ root, at }) => {
      expect(root.id, "the root's").toBe("places");
      expect(at({ part: "title" }).id, "the title's").toBe("places-title");
      expect(at({ part: "body" }).id, "the body's").toBe("places-body");
    },
    status: "holds",
  },
  {
    id: "Drawer.portal.default",
    says: "a Drawer renders in the node that portals share, and with withinPortal={false} where it is written",
    about: "prop withinPortal",
    fixture: fixture("Box", {}, [
      drawer({ withinPortal: false, id: "in-place" }),
      drawer({ id: "out" }),
    ]),
    assert: ({ root }) => {
      const out = document.querySelector("#out");
      expect(root.contains(document.querySelector("#in-place")), "in place").toBe(true);
      expect(out?.closest("[data-osechi-shared-portal-node]") ?? null, "a portal").not.toBeNull();
    },
    status: "holds",
  },
  {
    id: "Drawer.portal.props",
    says: "portalProps describe the Portal that a Drawer renders in",
    about: "prop portalProps",
    fixture: fixture("Box", {}, [
      drawer({ portalProps: { id: "drawer-spec-portal", reuseTargetNode: false } }),
    ]),
    assert: () =>
      expect(
        document.querySelector("#drawer-spec-portal [role=dialog]")?.checkVisibility(),
        "in it",
      ).toBe(true),
    status: "holds",
  },
  {
    id: "Drawer.scroll-area.component",
    says: "scrollAreaComponent is a component around what the content holds, given the children and a style with a height of 100%, so it scrolls and the content does not",
    about: "prop scrollAreaComponent",
    fixture: drawer(
      {
        size: 200,
        scrollAreaComponent: (props: { children: unknown; style: Record<string, string> }) => {
          const area = document.createElement("section");
          area.dataset.area = "";
          area.style.overflow = "auto";
          area.style.height = props.style.height;
          area.append(...[props.children].flat(3).filter((child) => child instanceof Node));
          return area;
        },
      },
      longText,
    ),
    assert: ({ at }) => {
      const viewport = at({ part: "viewport" });
      const area = viewport.querySelector<HTMLElement>("[data-area]");
      expect(area?.contains(at({ part: "body" })), "it holds the body").toBe(true);
      expect(area?.scrollHeight, "it scrolls").toBeGreaterThan(area?.clientHeight ?? 0);
      expect(viewport.scrollHeight, "the content does not").toBe(viewport.clientHeight);
    },
    status: "holds",
  },
  {
    id: "Drawer.keep-mounted.closed",
    says: "a closed Drawer mounts no body, and keepMounted keeps it",
    about: "prop keepMounted",
    fixture: drawer({ opened: false }),
    assert: ({ all, update }) => {
      expect(all({ part: "body" }), "while closed").toHaveLength(0);
      update({ keepMounted: true });
      expect(all({ part: "body" }), "while closed and kept").toHaveLength(1);
    },
    status: "holds",
  },
  {
    id: "Drawer.keep-mounted.mode",
    says: 'a kept closed Drawer with keepMountedMode="display-none" writes display: none on its root, and "activity" does not',
    about: "prop keepMountedMode",
    fixture: drawer({ opened: false, keepMounted: true }),
    assert: ({ root, update }) => {
      expect(root.style.display, "by default").toBe("");
      update({ keepMountedMode: "display-none" });
      expect(root.style.display, "with display-none").toBe("none");
    },
    status: "holds",
  },
];

const ends: string[] = [];

const motion: readonly DrawerEntry[] = [
  {
    id: "Drawer.transition.from-its-side",
    says: "with no transitionProps the content slides from its side of the page in 250ms and back in 200ms",
    about: "prop transitionProps",
    fixture: drawer(),
    assert: ({ at }) => {
      const content = at({ part: "content" });
      expect(computed(content, "transition-duration"), "in").toMatch(/^0\.25s/);
      expect(computed(content, "--layer-exit-duration"), "back").toBe("200ms");
    },
    status: "holds",
  },
  {
    id: "Drawer.transition.off-the-page",
    says: "a closed Drawer ends past its side of the page with its offset and its bar, and does not fade",
    about: "prop offset",
    fixture: drawer({ offset: 16, withHandle: true, size: 200 }),
    assert: ({ at, update }) => {
      const content = at({ part: "content" });
      expect(computed(content, "--layer-out-opacity"), "it does not fade").toBe("");
      for (const position of ["left", "right", "top", "bottom"]) {
        update({ position });
        content.style.setProperty("transition", "none");
        content.style.setProperty("transform", "var(--layer-out-transform)");
        for (const part of ["content", "handle"]) {
          const { left, right, top, bottom } = box(at({ part }));
          const isOff =
            right <= 0 || left >= window.innerWidth || bottom <= 0 || top >= window.innerHeight;
          expect(isOff, `the ${part} at the ${position}`).toBe(true);
        }
      }
    },
    status: "holds",
  },
  {
    id: "Drawer.transition.given",
    says: "transitionProps names the transition and its duration",
    about: "prop transitionProps",
    fixture: drawer({ transitionProps: { transition: "fade", duration: 300 } }),
    assert: ({ at }) => {
      const content = at({ part: "content" });
      expect(computed(content, "transition-duration"), "the duration").toMatch(/^0\.3s/);
      expect(computed(content, "--layer-out-opacity"), "it fades").toBe("0");
      expect(computed(content, "--layer-out-transform"), "it does not slide").toBe("");
    },
    status: "holds",
  },
  ...(["onEnterTransitionEnd", "onExitTransitionEnd"] as const).map((prop): DrawerEntry => {
    const opens = prop === "onEnterTransitionEnd";
    return {
      id: `Drawer.transition.${opens ? "entered" : "exited"}`,
      says: `${prop} runs once, after the Drawer has ${opens ? "opened" : "closed"}`,
      about: `prop ${prop}`,
      fixture: drawer({
        opened: !opens,
        transitionProps: { duration: 60 },
        [prop]: () => ends.push(prop),
      } satisfies Props),
      assert: async ({ update }) => {
        ends.length = 0;
        update({ opened: opens });
        expect(ends, "as it starts").toEqual([]);
        await drawnUntil(() => ends.length > 0, `${prop} was not called`);
        expect(ends, "once it ends").toEqual([prop]);
      },
      status: "holds",
    };
  }),
];

export const drawerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...layout, ...pieces, ...motion, ...drawerMembers, ...drawerBehaviour],
};
