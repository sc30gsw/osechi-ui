import { expect, vi } from "vite-plus/test";
import { computed, fixture, radiusLengths, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, PropsOf, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "opened",
    "keepMounted",
    "size",
    "withCloseButton",
    "closeButtonProps",
    "onClose",
    "transitionProps",
    "position",
    "withSafeArea",
    "zIndex",
    "withinPortal",
    "portalProps",
    "shadow",
    "radius",
    "withBorder",
    "children",
  ],
  parts: ["root", "closeButton"],
  variables: ["--dialog-size"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type DialogEntry = FunctionEntry<typeof reference>;

const { salmon } = testColours;
const { renderRoot: _renderRoot, ...statuses } = layoutStatuses;

const message = "Subscribe to our letters about tea.";
const shown = {
  opened: true,
  withinPortal: false,
  transitionProps: { duration: 0 },
} as const satisfies PropsOf<"Dialog">;

const dialog = (props: Partial<PropsOf<"Dialog">> = {}) =>
  fixture("Dialog", { ...shown, withCloseButton: true, ...props }, message);

const loose = (props: Props = {}) =>
  unbuilt("Dialog", { ...shown, withCloseButton: true, ...props }, message);

const closeButton = { part: "closeButton" } as const;
const affixOf = (root: HTMLElement) => {
  const { parentElement } = root;
  if (parentElement === null) throw new Error("the dialog has no parent");
  return parentElement;
};

const calls: string[] = [];

const dialogs = () => document.querySelectorAll(".osechi-Dialog-root");

export const dialogSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Dialog",
      reference,
      fixture: loose,
      statuses: { ...statuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Dialog", loose),
    {
      id: "Dialog.opened.absent",
      says: "nothing of a dialog that is not opened is in the document, its layer included",
      about: "prop opened",
      fixture: fixture("Box", {}, [
        fixture("Dialog", { ...shown, opened: false }, message),
        fixture("Dialog", { ...shown, opened: true }, message),
      ]),
      assert: ({ root }) => {
        expect(root.childElementCount, "layers").toBe(1);
        expect(root.textContent, "text").toBe(message);
      },
      status: "holds",
    },
    {
      id: "Dialog.opened.held",
      says: "Escape, a press outside and a press on the close button leave the dialog open while the app holds opened, and none of them moves the focus into it",
      about: "prop opened",
      fixture: dialog(),
      assert: ({ root, at }) => {
        const outsideTheDialog = (when: string) =>
          expect(root.contains(document.activeElement), `the focus ${when}`).toBe(false);
        outsideTheDialog("at first");
        document.body.click();
        outsideTheDialog("after a press outside");
        root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        outsideTheDialog("after Escape");
        at(closeButton).click();
        outsideTheDialog("after a press on the close button");
        expect(dialogs(), "dialogs").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Dialog.keep-mounted.hides",
      says: "with keepMounted a closed dialog stays in the document with display: none",
      about: "prop keepMounted",
      fixture: dialog({ keepMounted: true }),
      assert: ({ root, update }) => {
        update({ opened: false });
        expect(root.isConnected, "in the document").toBe(true);
        expect(computed(root, "display"), "display").toBe("none");
        update({ opened: true });
        expect(computed(root, "display"), "opened again").toBe("block");
      },
      status: "holds",
    },
    {
      id: "Dialog.transition.default",
      says: "a dialog that opens pops from its top right corner over 200 milliseconds, and one that closes is hidden after them",
      about: "prop transitionProps",
      fixture: dialog({ transitionProps: undefined, keepMounted: true, opened: false }),
      assert: async ({ root, update }) => {
        update({ opened: true });
        await vi.waitFor(() => expect(computed(root, "transition-duration")).toContain("0.2s"));
        expect(root.style.getPropertyValue("transform-origin"), "origin").toBe("right top");
        await vi.waitFor(() => expect(computed(root, "opacity"), "shown").toBe("1"));
        update({ opened: false });
        expect(computed(root, "display"), "as it starts to close").toBe("block");
        await vi.waitFor(() => expect(computed(root, "display"), "closed").toBe("none"));
      },
      status: "holds",
    },
    {
      id: "Dialog.transition.callbacks",
      says: "transitionProps give the transition its callbacks",
      about: "prop transitionProps",
      fixture: dialog({
        keepMounted: true,
        transitionProps: {
          duration: 0,
          onEntered: () => calls.push("entered"),
          onExited: () => calls.push("exited"),
        },
      }),
      assert: async ({ update }) => {
        calls.length = 0;
        update({ opened: false });
        await vi.waitFor(() => expect(calls, "after the exit").toEqual(["exited"]));
        update({ opened: true });
        await vi.waitFor(() => expect(calls, "after the enter").toEqual(["exited", "entered"]));
      },
      status: "holds",
    },
    {
      id: "Dialog.size.scale",
      says: "the width is 340 pixels, and each size from xs to xl gives its own width",
      about: "prop size",
      fixture: dialog(),
      assert: ({ root, update }) => {
        root.style.maxWidth = "none";
        expect(computed(root, "width"), "no size").toBe("340px");
        const widths = { xs: "160px", sm: "200px", md: "340px", lg: "400px", xl: "500px" };
        for (const [size, width] of Object.entries(widths)) {
          update({ size });
          expect(computed(root, "width"), size).toBe(width);
        }
        update({ size: 220 });
        expect(computed(root, "width"), "a number").toBe("220px");
        update({ size: "15rem" });
        expect(computed(root, "width"), "a length").toBe("240px");
      },
      status: "holds",
    },
    {
      id: "Dialog.size.variable",
      says: "--dialog-size gives the width, which stays inside the screen",
      about: "variable --dialog-size",
      fixture: dialog({ style: { "--dialog-size": "9rem" } }),
      assert: ({ root, update }) => {
        expect(computed(root, "width"), "9rem").toBe("144px");
        update({ style: { "--dialog-size": "9000px" } });
        expect(root.offsetWidth, "wider than the screen").toBeLessThan(window.innerWidth);
      },
      status: "holds",
    },
    {
      id: "Dialog.position.sides",
      says: "the dialog is fixed 30 pixels from the bottom and the right of the screen, and position moves it to other sides",
      about: "prop position",
      fixture: dialog(),
      assert: ({ root, update }) => {
        const affix = affixOf(root);
        const { clientHeight, clientWidth } = document.documentElement;
        const box = () => root.getBoundingClientRect();
        expect(computed(affix, "position"), "position").toBe("fixed");
        expect(clientHeight - box().bottom, "below").toBe(30);
        expect(clientWidth - box().right, "after").toBe(30);
        update({ position: { top: 20, left: 10 } });
        expect([box().top, box().left], "top and left").toEqual([20, 10]);
      },
      status: "holds",
    },
    {
      id: "Dialog.position.z-index",
      says: "zIndex gives the layer, 200 unless given",
      about: "prop zIndex",
      fixture: dialog(),
      assert: ({ root, update }) => {
        expect(computed(affixOf(root), "z-index"), "no zIndex").toBe("200");
        update({ zIndex: 7 });
        expect(computed(affixOf(root), "z-index"), "7").toBe("7");
      },
      status: "holds",
    },
    {
      id: "Dialog.position.safe-area",
      says: "withSafeArea reaches the layer, whose distances then add the covered part of the screen",
      about: "prop withSafeArea",
      fixture: dialog({ withSafeArea: true }),
      assert: ({ root }) => {
        expect(affixOf(root).hasAttribute("data-with-safe-area"), "data-with-safe-area").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Dialog.portal.within",
      says: "withinPortal={false} renders the dialog where it is written",
      about: "prop withinPortal",
      fixture: dialog(),
      assert: ({ root, container }) => {
        expect(container.contains(root), "in its place").toBe(true);
      },
      status: "holds",
    },
    (() => {
      const place = "[data-dialog-place]";
      return {
        id: "Dialog.portal.target",
        says: "a dialog renders in a portal unless withinPortal is false, in the target that portalProps give",
        about: "prop portalProps",
        fixture: fixture("Box", {}, [
          fixture("Box", { "data-dialog-place": "" }),
          fixture(
            "Dialog",
            { ...shown, withinPortal: undefined, portalProps: { target: place } },
            message,
          ),
        ]),
        assert: async ({ container }) => {
          const target = container.querySelector(place);
          await vi.waitFor(() =>
            expect(target?.querySelectorAll(".osechi-Dialog-root")).toHaveLength(1),
          );
        },
        status: "holds",
      } satisfies DialogEntry;
    })(),
    {
      id: "Dialog.surface.paper",
      says: "the dialog has a border unless withBorder is false",
      about: "prop withBorder",
      fixture: dialog(),
      assert: ({ root, update }) => {
        expect(computed(root, "border-top-width"), "the border").toBe("1px");
        update({ withBorder: false });
        expect(computed(root, "border-top-width"), "withBorder={false}").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Dialog.surface.shadow",
      says: "shadow gives a key of the shadow scale or a CSS shadow",
      about: "prop shadow",
      fixture: dialog(),
      assert: ({ root, update }) => {
        const unset = computed(root, "box-shadow");
        expect(unset, "no shadow given").not.toBe("none");
        update({ shadow: "md" });
        expect(computed(root, "box-shadow"), "md").toBe(unset);
        update({ shadow: "none" });
        expect(computed(root, "box-shadow"), "none").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Dialog.surface.radius",
      says: "each radius from xs to xl gives the corners that step of the radius scale",
      about: "prop radius",
      fixture: dialog(),
      assert: ({ root, update }) => {
        for (const [radius, length] of Object.entries(radiusLengths)) {
          update({ radius });
          expect(computed(root, "border-top-left-radius"), radius).toBe(length);
        }
      },
      status: "holds",
    },
    {
      id: "Dialog.children.shown",
      says: "children show in the root, a div with no role of its own, after the close button",
      about: "prop children",
      fixture: dialog(),
      assert: ({ root, at }) => {
        expect(root.localName, "element").toBe("div");
        expect(root.hasAttribute("role"), "role").toBe(false);
        expect(root.textContent, "text").toBe(message);
        expect(root.firstElementChild, "first").toBe(at(closeButton));
      },
      status: "holds",
    },
    {
      id: "Dialog.close-button.toggle",
      says: "withCloseButton shows a close button in the corner, and there is none unless it is given",
      about: "prop withCloseButton",
      fixture: dialog(),
      assert: ({ root, at, all, update }) => {
        const outer = root.getBoundingClientRect();
        const button = at(closeButton).getBoundingClientRect();
        expect([button.top - outer.top, outer.right - button.right], "from the corner").toEqual([
          9, 9,
        ]);
        update({ withCloseButton: undefined });
        expect(all(closeButton), "not given").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Dialog.close-button.click",
      says: "a press on the close button calls onClick of closeButtonProps, then onClose with nothing",
      about: "prop onClose",
      fixture: dialog({
        closeButtonProps: { onClick: (event) => calls.push(`onClick(${event.type})`) },
        onClose: (...given: unknown[]) => calls.push(`onClose(${given.length})`),
      }),
      assert: ({ at }) => {
        calls.length = 0;
        at(closeButton).click();
        expect(calls, "calls").toEqual(["onClick(click)", "onClose(0)"]);
      },
      status: "holds",
    },
    {
      id: "Dialog.close-button.props",
      says: "closeButtonProps reach the close button, which is named Close unless they name it, and their class and style join its own",
      about: "prop closeButtonProps",
      fixture: dialog(),
      assert: ({ at, update, classOf }) => {
        expect(at(closeButton).getAttribute("aria-label"), "no name given").toBe("Close");
        update({
          closeButtonProps: {
            "aria-label": "Hide",
            size: "xl",
            class: "given",
            style: { "outline-color": salmon },
          },
        });
        expect(at(closeButton).getAttribute("aria-label"), "a name").toBe("Hide");
        expect(computed(at(closeButton), "width"), "size").toBe("44px");
        expect([...at(closeButton).classList], "classes").toEqual(
          expect.arrayContaining(["given", classOf(closeButton)]),
        );
        expect(computed(at(closeButton), "outline-color"), "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Dialog.close-button.theme",
      says: "the close button takes the name that the theme gives every CloseButton, unless closeButtonProps name it",
      about: "prop closeButtonProps",
      fixture: {
        ...dialog(),
        provider: {
          unbuilt: {
            theme: { components: { CloseButton: { defaultProps: { "aria-label": "Shut" } } } },
          },
        },
      },
      assert: ({ at, update }) => {
        expect(at(closeButton).getAttribute("aria-label"), "the theme's name").toBe("Shut");
        update({ closeButtonProps: { "aria-label": "Hide" } });
        expect(at(closeButton).getAttribute("aria-label"), "a name given").toBe("Hide");
      },
      status: "holds",
    },
    {
      id: "Dialog.accessibility.axe",
      says: "a dialog with a role, a name and a close button has no accessibility violation",
      about: "every part",
      fixture: dialog({ role: "dialog", "aria-label": "Letters" }),
      assert: async ({ axe }) => {
        expect(await axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Dialog.unstyled.parts",
      says: "unstyled takes the look off the surface, the layer and the close button",
      about: "every part",
      fixture: dialog({ unstyled: true }),
      assert: ({ root, at }) => {
        expect(computed(root, "border-top-width"), "the surface").toBe("0px");
        expect(computed(affixOf(root), "position"), "the layer").toBe("static");
        expect(computed(at(closeButton), "position"), "the close button").toBe("static");
      },
      status: "holds",
    },
  ],
};
