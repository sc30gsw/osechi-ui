import { expect, vi } from "vite-plus/test";
import {
  atRest,
  compoundModal,
  computed,
  drawnUntil,
  fixture,
  modal,
  unbuilt,
  pixelsInRem,
} from "#/spec/fixtures.ts";
import type { FunctionSpec } from "#/spec/format.ts";
import { modalBehaviour } from "#/spec/modal-behaviour.ts";
import { modalMembers } from "#/spec/modal-members.ts";
import {
  type ModalEntry,
  modalMember as member,
  modalReference as reference,
} from "#/spec/modal-reference.ts";

const closed = (props: Record<string, unknown>) =>
  fixture("Modal", { label: "Dialog", opened: false, ...props }, "Body");

const longText = Array.from({ length: 1200 }, (_, index) => `Line ${index}`).join(" words ");

const longModal = (props: Record<string, unknown>) =>
  unbuilt("Modal.Root", { opened: true, transitionProps: { duration: 0 }, ...props }, [
    fixture("Modal.Content", {}, [
      fixture("Modal.Header", {}, "Header"),
      fixture("Modal.Body", {}, longText),
      fixture("Modal.Footer", {}, "Footer"),
    ]),
  ]);

const box = (element: HTMLElement) => element.getBoundingClientRect();

const timed = (opened: boolean, ends: string[], transitionProps: Record<string, unknown> = {}) =>
  unbuilt(
    "Modal",
    {
      label: "Dialog",
      opened,
      transitionProps: { transition: "fade", duration: 120, ...transitionProps },
      onEnterTransitionEnd: () => ends.push("enter"),
      onExitTransitionEnd: () => ends.push("exit"),
    },
    "Body",
  );

function endsOfTheMove(element: HTMLElement): unknown[] {
  const move = element
    .getAnimations()
    .find((each) => each instanceof CSSTransition && each.transitionProperty === "transform");
  if (!(move?.effect instanceof KeyframeEffect)) throw new Error("nothing moves");
  return move.effect.getKeyframes().map(({ transform }) => transform);
}

const opensEnds: string[] = [];

const closesEnds: string[] = [];

const testEnvEnds: string[] = [];

export const modalSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "Modal.stack.no-provider",
      says: "a Modal whose stackId names no Modal.Stack draws its overlay as a lone Modal does",
      about: "prop stackId",
      fixture: fixture("Modal", { label: "Dialog", opened: true, stackId: "settings" }, "Body"),
      assert: ({ at }) => {
        expect(
          getComputedStyle(at({ part: "overlay" })).backgroundColor,
          "the overlay's background",
        ).not.toBe("rgba(0, 0, 0, 0)");
      },
      status: "holds",
    },
    {
      id: "Modal.overlay.toggle",
      says: "an open Modal draws its overlay, and withOverlay={false} draws none",
      about: "prop withOverlay",
      fixture: modal(),
      assert: ({ all, update }) => {
        expect(all({ part: "overlay" }), "overlays by default").toHaveLength(1);
        update({ withOverlay: false });
        expect(all({ part: "overlay" }), "overlays with withOverlay false").toHaveLength(0);
      },
      status: "holds",
    },
    {
      id: "Modal.close-button.toggle",
      says: "an open Modal has a Close button in its header, and withCloseButton={false} has none",
      about: "prop withCloseButton",
      fixture: modal(),
      assert: ({ all, at, update }) => {
        expect(all({ part: "close" }), "close buttons by default").toHaveLength(1);
        expect(at({ part: "close" }).closest("header"), "the header holds it").toBe(
          at({ part: "header" }),
        );
        update({ withCloseButton: false });
        expect(all({ part: "close" }), "close buttons with withCloseButton false").toHaveLength(0);
        expect(all({ part: "title" }), "the heading stays").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Modal.close-button.attributes",
      says: "closeButtonProps reach the Close button, which keeps its type",
      about: "prop closeButtonProps",
      fixture: fixture(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          closeButtonProps: { "aria-label": "Dismiss", "data-test-id": "dismiss" },
        },
        "Body",
      ),
      assert: ({ at }) => {
        const close = at({ part: "close" });
        expect(close.getAttribute("aria-label"), "its label").toBe("Dismiss");
        expect(close.dataset.testId, "its attribute").toBe("dismiss");
        expect(close.getAttribute("type"), "its type").toBe("button");
      },
      status: "holds",
    },
    {
      id: "Modal.parts.compound",
      says: "Modal.Root with Modal.Overlay, Modal.Content, Modal.Header, Modal.Title, Modal.CloseButton and Modal.Body renders an open modal dialog that its title names, with the Close button in its header",
      about: "export ModalRoot",
      fixture: compoundModal(),
      assert: ({ all, at }) => {
        const content = at(member.content);
        expect(content.getAttribute("role"), "the content's role").toBe("dialog");
        expect(content.getAttribute("aria-modal"), "aria-modal").toBe("true");
        expect(content.getAttribute("aria-labelledby"), "the dialog's label").toBe(
          at(member.title).id,
        );
        expect(at(member.title).localName, "the title's element").toBe("h2");
        expect(at(member.close).closest("header"), "the header holds the Close button").toBe(
          at(member.header),
        );
        expect(all(member.overlay), "overlays").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Modal.unstyled.members",
      says: "unstyled on Modal.Root drops the library's look from every member, and each keeps its stable class",
      about: "export ModalRoot",
      fixture: compoundModal({ root: { unstyled: true } }),
      assert: ({ at }) => {
        for (const address of Object.values(member)) {
          expect(at(address).classList, `the ${address.of} classes`).toContain(
            `osechi-${address.of.replace(".", "")}-root`,
          );
        }
        expect(getComputedStyle(at(member.content)).boxShadow, "the content's shadow").toBe("none");
        expect(getComputedStyle(at(member.body)).paddingTop, "the body's padding").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Modal.unstyled.theme-defaults",
      says: "unstyled that a theme gives Overlay and CloseButton by default reaches the overlay and the close button of a Modal that is given none",
      about: "export ModalRoot",
      fixture: {
        ...compoundModal({}),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Overlay: { defaultProps: { unstyled: true } },
                CloseButton: { defaultProps: { unstyled: true } },
              },
            },
          },
        },
      },
      assert: ({ at }) => {
        expect(getComputedStyle(at(member.overlay)).backgroundColor, "the overlay").toBe(
          "rgba(0, 0, 0, 0)",
        );
        expect(
          getComputedStyle(at(member.close)).borderTopStyle,
          "the close button's border, as the browser draws it",
        ).toBe("outset");
      },
      status: "holds",
    },
    {
      id: "Modal.overlay.backdrop",
      says: "Modal.Overlay is the open Modal's backdrop and takes the classes, styles and attributes Modal.Root gives its overlay part",
      about: "export ModalOverlay",
      fixture: compoundModal({
        root: {
          classes: { overlay: "given-on-root" },
          styles: { overlay: { "--given-on-root": "1" } },
          attributes: { overlay: { "data-given-on-root": "" } },
        },
      }),
      assert: ({ at }) => {
        const overlay = at(member.overlay);
        expect(overlay.getAttribute("role"), "the overlay's role").toBe("presentation");
        expect(overlay.matches(":popover-open"), "the overlay is shown").toBe(true);
        expect(overlay.classList, "the class given on Modal.Root").toContain("given-on-root");
        expect(overlay.style.getPropertyValue("--given-on-root"), "the style given").toBe("1");
        expect(overlay.hasAttribute("data-given-on-root"), "the attribute given").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Modal.keep-mounted.content",
      says: "Modal.Content mounts its children only while the Modal is open, unless Modal.Root keeps them mounted",
      about: "export ModalContent",
      fixture: compoundModal({ root: { opened: false } }),
      assert: ({ all, update }) => {
        expect(all(member.body), "bodies while closed").toHaveLength(0);
        update({ keepMounted: true });
        expect(all(member.body), "bodies while closed and kept").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Modal.aria.no-title",
      says: "a Modal.Content with no Modal.Title gives the dialog no aria-labelledby",
      about: "export ModalContent",
      fixture: compoundModal({ titled: false }),
      assert: ({ at }) => {
        expect(at(member.content).hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Modal.aria.labelledby-own",
      says: "an aria-labelledby a consumer gives Modal.Content names the dialog, over a Modal.Title",
      about: "export ModalContent",
      fixture: compoundModal({
        content: { "aria-labelledby": "profile-body" },
        body: { id: "profile-body" },
      }),
      assert: ({ at }) => {
        expect(at(member.content).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          "profile-body",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.aria.labelledby-own-untitled",
      says: "an aria-labelledby a consumer gives Modal.Content names a dialog with no Modal.Title",
      about: "export ModalContent",
      fixture: compoundModal({
        titled: false,
        content: { "aria-labelledby": "profile-body" },
        body: { id: "profile-body" },
      }),
      assert: ({ at }) => {
        expect(at(member.content).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          "profile-body",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.aria.labelledby-attributes",
      says: "an aria-labelledby Modal.Root's attributes give its content part names the dialog, over a Modal.Title",
      about: "export ModalContent",
      fixture: compoundModal({
        root: { attributes: { content: { "aria-labelledby": "profile-body" } } },
        body: { id: "profile-body" },
      }),
      assert: ({ at }) => {
        expect(at(member.content).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          "profile-body",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.aria.labelledby-any-case",
      says: "an aria-labelledby written in any case that Modal.Root's attributes give its content part names the dialog, over a Modal.Title",
      about: "export ModalContent",
      fixture: compoundModal({
        root: { attributes: { content: { "ARIA-LABELLEDBY": "profile-body" } } },
        body: { id: "profile-body" },
      }),
      assert: ({ at }) => {
        expect(at(member.content).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          "profile-body",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.header.element",
      says: "Modal.Header is a header element and takes the classes Modal.Root gives its header part",
      about: "export ModalHeader",
      fixture: compoundModal({ root: { classes: { header: "given-on-root" } } }),
      assert: ({ at }) => {
        expect(at(member.header).localName, "the header's element").toBe("header");
        expect(at(member.header).classList, "the class given on Modal.Root").toContain(
          "given-on-root",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.header.forced-colors",
      says: "with forced colours, which would draw a transparent border, Modal.Header has no border and leaves the same room for a focus ring in its margin",
      about: "export ModalHeader",
      fixture: compoundModal({}),
      media: { forcedColors: true },
      assert: ({ at }) => {
        const header = at(member.header);
        expect(header.offsetHeight - header.clientHeight, "the border").toBe(0);
        expect(computed(header, "padding-bottom"), "the space it paints").toBe("8px");
        expect(computed(header, "margin-bottom"), "the space it leaves").toBe("4px");
      },
      status: "holds",
    },
    {
      id: "Modal.title.attributes-id",
      says: "attributes cannot move Modal.Title's id, which the dialog's aria-labelledby names",
      about: "export ModalTitle",
      fixture: compoundModal({ root: { attributes: { title: { id: "elsewhere" } } } }),
      assert: ({ at }) => {
        expect(at(member.title).id, "the title's id").not.toBe("elsewhere");
        expect(at(member.content).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          at(member.title).id,
        );
      },
      status: "holds",
    },
    {
      id: "Modal.close.close-button",
      says: "Modal.CloseButton is a CloseButton named Close, which takes CloseButton's size and variant",
      about: "export ModalCloseButton",
      fixture: compoundModal({ close: { size: "lg", variant: "subtle" } }),
      assert: ({ at }) => {
        const close = at(member.close);
        expect(close.classList, "its classes").toContain("osechi-CloseButton-root");
        expect(close.getAttribute("aria-label"), "its label").toBe("Close");
        expect(close.dataset.size, "its size").toBe("lg");
        expect(close.dataset.variant, "its variant").toBe("subtle");
        expect(close.getAttribute("type"), "its type").toBe("button");
      },
      status: "holds",
    },
    {
      id: "Modal.close.variant-default",
      says: "the variant of Modal.CloseButton is transparent by default",
      about: "export ModalCloseButton",
      fixture: compoundModal({}),
      assert: ({ at }) => {
        expect(at(member.close).dataset.variant, "its variant").toBe("transparent");
      },
      status: "holds",
    },
    {
      id: "Modal.close.disabled",
      says: "a disabled Modal.CloseButton is a disabled native button that keeps the dialog's close slot",
      about: "export ModalCloseButton",
      fixture: compoundModal({ close: { disabled: true } }),
      assert: ({ at }) => {
        const close = at(member.close);
        expect(close.hasAttribute("disabled"), "disabled").toBe(true);
        expect(close.hasAttribute("data-disabled"), "data-disabled").toBe(true);
        expect(close.hasAttribute("aria-disabled"), "aria-disabled").toBe(false);
        expect(close.getAttribute("type"), "type").toBe("button");
        expect(close.dataset.slot, "data-slot").toBe("dialog-close");
      },
      status: "holds",
    },
    {
      id: "Modal.body.content",
      says: "Modal.Body holds the Modal's content and takes the styles Modal.Root gives its body part",
      about: "export ModalBody",
      fixture: compoundModal({ root: { styles: { body: { "--given-on-root": "1" } } } }),
      assert: ({ at }) => {
        const body = at(member.body);
        expect(body.textContent, "its content").toBe("Body");
        expect(body.closest("[role=dialog]"), "the dialog holds it").toBe(at(member.content));
        expect(body.style.getPropertyValue("--given-on-root"), "the style given").toBe("1");
      },
      status: "holds",
    },
    {
      id: "Modal.overlay.props-reach",
      says: "overlayProps reach the Modal's overlay",
      about: "prop overlayProps",
      fixture: modal({ overlayProps: { class: "given-overlay", "data-given": "overlay" } }),
      assert: ({ at }) => {
        const overlay = at({ part: "overlay" });
        expect(overlay.dataset.given, "the attribute").toBe("overlay");
        expect(overlay.classList, "the class").toContain("given-overlay");
      },
      status: "holds",
    },
    {
      id: "Modal.close-button.props",
      says: "closeButtonProps reach the Close button as the props of a CloseButton",
      about: "prop closeButtonProps",
      fixture: modal({ closeButtonProps: { size: "lg", variant: "subtle" } }),
      assert: ({ at }) => {
        const close = at({ part: "close" });
        expect(close.dataset.size, "its size").toBe("lg");
        expect(close.dataset.variant, "its variant").toBe("subtle");
      },
      status: "holds",
    },
    {
      id: "Modal.keep-mounted.closed",
      says: "a closed Modal mounts no header and no body, and keepMounted keeps both",
      about: "prop keepMounted",
      fixture: closed({}),
      assert: ({ all, update }) => {
        expect(all({ part: "header" }), "headers while closed").toHaveLength(0);
        expect(all({ part: "body" }), "bodies while closed").toHaveLength(0);
        update({ keepMounted: true });
        expect(all({ part: "header" }), "headers while closed and kept").toHaveLength(1);
        expect(all({ part: "body" }), "bodies while closed and kept").toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "Modal.keep-mounted.mode",
      says: 'a kept closed Modal with keepMountedMode="display-none" writes display: none on its root, and "activity" does not',
      about: "prop keepMountedMode",
      fixture: closed({ keepMounted: true }),
      assert: ({ root, update }) => {
        expect(root.style.display, "display with the default mode").toBe("");
        update({ keepMountedMode: "display-none" });
        expect(root.style.display, "display with display-none").toBe("none");
      },
      status: "holds",
    },
    {
      id: "Modal.size.value",
      says: "size sets --modal-size on the root, a number of pixels in rem or a CSS length as given, and the content is that wide",
      about: "prop size",
      fixture: modal({ size: 300 }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "--modal-size"), "--modal-size of 300").toBe(pixelsInRem(300));
        expect(box(at({ part: "content" })).width, "the width of 300").toBe(300);
        update({ size: "15rem" });
        expect(box(at({ part: "content" })).width, "the width of 15rem").toBe(240);
      },
      status: "holds",
    },
    {
      id: "Modal.size.scale",
      says: "a key of the modal-size scale names data-size on the root and sets --modal-size, and a wider key makes a wider content",
      about: "prop size",
      fixture: modal({ size: "xs" }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "--modal-size"), "--modal-size of xs").not.toBe("");
        expect(root.dataset.size, "data-size").toBe("xs");
        const xs = box(at({ part: "content" })).width;
        update({ size: "xl" });
        expect(box(at({ part: "content" })).width, "xl against xs").toBeGreaterThan(xs);
      },
      status: "holds",
    },
    {
      id: "Modal.size.auto",
      says: 'size="auto" makes the content as wide as what it holds',
      about: "prop size",
      fixture: modal({ size: "auto" }),
      assert: ({ at, update }) => {
        const content = at({ part: "content" });
        const fitted = box(content).width;
        expect(content.scrollWidth, "nothing overflows").toBeLessThanOrEqual(content.clientWidth);
        update({ size: 400 });
        expect(fitted, "narrower than a size that leaves room").toBeLessThan(box(content).width);
      },
      status: "holds",
    },
    {
      id: "Modal.variables.modal-size",
      says: "--modal-size given in the root's style sizes the content",
      about: "variable --modal-size",
      fixture: modal({ style: { "--modal-size": "250px" } }),
      assert: ({ at }) => {
        expect(box(at({ part: "content" })).width, "the width").toBe(250);
      },
      status: "holds",
    },
    {
      id: "Modal.radius.value",
      says: "radius sets --modal-radius on the root, which rounds the content, and with no radius --modal-radius is not set",
      about: "prop radius",
      fixture: modal({ radius: 12 }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "--modal-radius"), "--modal-radius of 12").toBe(pixelsInRem(12));
        expect(computed(at({ part: "content" }), "border-top-left-radius"), "the corner").toBe(
          "12px",
        );
        update({ radius: undefined });
        expect(computed(root, "--modal-radius"), "--modal-radius with none").toBe("");
      },
      status: "holds",
    },
    {
      id: "Modal.variables.modal-radius",
      says: "--modal-radius given in the root's style rounds the content",
      about: "variable --modal-radius",
      fixture: modal({ style: { "--modal-radius": "3px" } }),
      assert: ({ at }) => {
        expect(computed(at({ part: "content" }), "border-top-left-radius"), "the corner").toBe(
          "3px",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.padding.value",
      says: "padding sets --mb-padding on the root, which pads the header, the body and the footer, and the body takes no top padding under the header",
      about: "prop padding",
      fixture: modal({ padding: 10 }),
      assert: ({ root, at }) => {
        expect(computed(root, "--mb-padding"), "--mb-padding of 10").toBe(pixelsInRem(10));
        const header = at({ part: "header" });
        const body = at({ part: "body" });
        expect(computed(header, "padding-top"), "the header's top").toBe("10px");
        expect(computed(body, "padding-bottom"), "the body's bottom").toBe("10px");
        expect(computed(body, "padding-left"), "the body's side").toBe("10px");
        expect(computed(body, "padding-top"), "the body's top").toBe("0px");
      },
      status: "holds",
    },
    {
      id: "Modal.body.only-child",
      says: "a Modal.Body that is the only child of its Modal.Content takes the top padding too",
      about: "export ModalBody",
      fixture: unbuilt("Modal.Root", { opened: true, padding: 10 }, [
        unbuilt("Modal.Content", {}, [unbuilt("Modal.Body", {}, "Body")]),
      ]),
      assert: ({ at }) => {
        expect(computed(at(member.body), "padding-top"), "the body's top").toBe("10px");
      },
      status: "holds",
    },
    {
      id: "Modal.variables.mb-padding",
      says: "--mb-padding given in the root's style pads the body",
      about: "variable --mb-padding",
      fixture: modal({ style: { "--mb-padding": "7px" } }),
      assert: ({ at }) => {
        expect(computed(at({ part: "body" }), "padding-bottom"), "the body's bottom").toBe("7px");
      },
      status: "holds",
    },
    {
      id: "Modal.shadow.value",
      says: "shadow sets --mb-shadow on the root, the content's shadow, and with no shadow --mb-shadow is not set",
      about: "prop shadow",
      fixture: modal({ shadow: "0 0 0 3px rgb(255, 0, 0)" }),
      assert: ({ root, at, update }) => {
        expect(computed(root, "--mb-shadow"), "--mb-shadow").toBe("0 0 0 3px rgb(255, 0, 0)");
        expect(computed(at({ part: "content" }), "box-shadow"), "the content's shadow").toBe(
          "rgb(255, 0, 0) 0px 0px 0px 3px",
        );
        update({ shadow: undefined });
        expect(computed(root, "--mb-shadow"), "--mb-shadow with none").toBe("");
      },
      status: "holds",
    },
    {
      id: "Modal.variables.mb-shadow",
      says: "--mb-shadow given in the root's style is the content's shadow",
      about: "variable --mb-shadow",
      fixture: modal({ style: { "--mb-shadow": "0 0 0 2px rgb(0, 128, 0)" } }),
      assert: ({ at }) => {
        expect(computed(at({ part: "content" }), "box-shadow"), "the content's shadow").toBe(
          "rgb(0, 128, 0) 0px 0px 0px 2px",
        );
      },
      status: "holds",
    },
    {
      id: "Modal.layout.centered",
      says: "centered sets data-centered on the root and the content, whose middle is then the page's",
      about: "prop centered",
      fixture: modal({ centered: true }),
      assert: ({ root, at }) => {
        const content = at({ part: "content" });
        expect(root.hasAttribute("data-centered"), "data-centered on the root").toBe(true);
        expect(content.hasAttribute("data-centered"), "data-centered on the content").toBe(true);
        const { top, bottom } = box(content);
        expect(Math.abs(top - (window.innerHeight - bottom)), "above against below").toBeLessThan(
          1,
        );
      },
      status: "holds",
    },
    {
      id: "Modal.layout.place",
      says: "with neither centered nor yOffset the content is at the bottom of a page narrower than 40rem, as far from it as from the sides, and in the middle of a wider one",
      about: "prop centered",
      fixture: modal({ transitionProps: { duration: 0 } }),
      assert: async ({ at, atWidth }) => {
        const spaces = () => {
          const { top, bottom, left } = box(at({ part: "content" }));
          return { above: top, below: window.innerHeight - bottom, beside: left };
        };
        await atWidth(400, () => {
          const { above, below, beside } = spaces();
          expect(below, "below on a phone").toBeCloseTo(beside, 0);
          expect(above, "above on a phone").toBeGreaterThan(below);
        });
        await atWidth(1024, () => {
          const { above, below } = spaces();
          expect(Math.abs(above - below), "above against below").toBeLessThan(1);
        });
      },
      status: "holds",
    },
    {
      id: "Modal.layout.keyboard",
      says: "at the bottom of a page the content rises by --keyboard-inset, the height of an open on-screen keyboard",
      about: "part content",
      fixture: modal({ transitionProps: { duration: 0 } }),
      assert: async ({ at, atWidth }) => {
        await atWidth(400, () => {
          const content = at({ part: "content" });
          const before = box(content).bottom;
          content.style.setProperty("--keyboard-inset", "200px");
          expect(before - box(content).bottom, "it rises").toBeCloseTo(200, 0);
        });
      },
      status: "holds",
    },
    {
      id: "Modal.layout.keyboard-in-the-middle",
      says: "in the middle of a wide page a tall content stays between the top and an open on-screen keyboard",
      about: "part content",
      fixture: modal({ transitionProps: { duration: 0 } }),
      assert: async ({ at, atWidth }) => {
        await atWidth(1000, () => {
          const content = at({ part: "content" });
          content.style.setProperty("height", "200vh");
          content.style.setProperty("--keyboard-inset", "200px");
          expect(box(content).top, "its top").toBeGreaterThanOrEqual(0);
          expect(box(content).bottom, "its bottom").toBeLessThanOrEqual(window.innerHeight - 200);
        });
      },
      status: "holds",
    },
    {
      id: "Modal.layout.tall-at-the-bottom",
      says: "a content taller than a narrow page stays inside it, however large xOffset is",
      about: "prop xOffset",
      fixture: modal({ xOffset: "30vw", transitionProps: { duration: 0 } }),
      assert: async ({ at, atWidth }) => {
        await atWidth(500, () => {
          const content = at({ part: "content" });
          content.style.setProperty("height", "200vh");
          expect(box(content).top, "its top").toBeGreaterThanOrEqual(0);
          expect(window.innerHeight - box(content).bottom, "below it").toBeCloseTo(150, 0);
        });
      },
      status: "holds",
    },
    {
      id: "Modal.layout.top",
      says: "centered={false} puts the content below the top of the page, by 5dvh unless yOffset is given",
      about: "prop centered",
      fixture: modal({ centered: false, transitionProps: { duration: 0 } }),
      assert: ({ at, update }) => {
        const top = () => box(at({ part: "content" })).top;
        expect(top(), "with no yOffset").toBeCloseTo(window.innerHeight / 20, 0);
        update({ yOffset: 40 });
        expect(top(), "with a yOffset of 40").toBe(40);
      },
      status: "holds",
    },
    {
      id: "Modal.layout.full-screen",
      says: "fullScreen sets data-full-screen on the root and the content, which then fills the page with square corners",
      about: "prop fullScreen",
      fixture: modal({ fullScreen: true }),
      assert: ({ root, at, update }) => {
        const content = at({ part: "content" });
        expect(root.hasAttribute("data-full-screen"), "data-full-screen on the root").toBe(true);
        expect(content.hasAttribute("data-full-screen"), "data-full-screen on the content").toBe(
          true,
        );
        expect(box(content).toJSON(), "the content's box").toMatchObject({
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        });
        expect(computed(content, "border-top-left-radius"), "the corner").toBe("0px");
        update({ centered: true, yOffset: 40 });
        expect(box(content).top, "the top when also centered").toBe(0);
      },
      status: "holds",
    },
    {
      id: "Modal.full-screen.below",
      says: "fullScreenBelow fills the page only while the page is narrower than it",
      about: "prop fullScreenBelow",
      fixture: modal({ fullScreenBelow: 600 }),
      assert: async ({ root, at, atWidth }) => {
        const content = at({ part: "content" });
        const fills = () =>
          [root, content].map((element) => element.hasAttribute("data-full-screen"));
        await atWidth(700, async () => {
          await vi.waitFor(() => expect(fills(), "on a wider page").toEqual([false, false]));
          expect(box(content).width, "the width").toBeLessThan(window.innerWidth);
        });
        await atWidth(500, async () => {
          await vi.waitFor(() => expect(fills(), "on a narrower one").toEqual([true, true]));
          expect(box(content).width, "the width").toBe(window.innerWidth);
          expect(box(content).height, "the height").toBe(window.innerHeight);
        });
      },
      status: "holds",
    },
    ...(["header", "footer"] as const).map((part): ModalEntry => {
      const prop = part === "header" ? "stickyHeader" : "stickyFooter";
      return {
        id: `Modal.sticky.${part}`,
        says: `the ${part} stays in view while the body scrolls and carries data-sticky, and with ${prop}={false} it does neither`,
        about: `prop ${prop}`,
        fixture: longModal({}),
        assert: ({ at, update }) => {
          const content = at(member.content);
          const element = at(member[part]);
          const isInView = () =>
            box(element).top >= box(content).top - 1 &&
            box(element).bottom <= box(content).bottom + 1;
          content.scrollTop = 200;
          expect(content.scrollTop, "scrolled").toBe(200);
          expect(isInView(), "in view").toBe(true);
          expect(element.hasAttribute("data-sticky"), "data-sticky").toBe(true);
          update({ [prop]: false });
          expect(isInView(), `in view with ${prop} false`).toBe(false);
          expect(element.hasAttribute("data-sticky"), `data-sticky, ${prop} false`).toBe(false);
        },
        status: "holds",
      };
    }),
    {
      id: "Modal.footer.element",
      says: "Modal.Footer is a footer element, padded by the padding of Modal.Root, and takes the classes Modal.Root gives its footer part",
      about: "export ModalFooter",
      fixture: compoundModal({ root: { padding: 10, classes: { footer: "given-on-root" } } }),
      assert: ({ at }) => {
        const footer = at(member.footer);
        expect(footer.localName, "the element").toBe("footer");
        expect(footer.classList, "the class given on Modal.Root").toContain("given-on-root");
        expect(computed(footer, "padding-left"), "its side").toBe("10px");
        expect(computed(footer, "padding-bottom"), "its bottom").toBe("10px");
      },
      status: "holds",
    },
    {
      id: "Modal.footer.at-the-end",
      says: "Modal.Footer is at the end of a full-screen content however little the body holds, without a scrollAreaComponent",
      about: "export ModalFooter",
      fixture: compoundModal({ root: { fullScreen: true } }),
      assert: ({ at }) => {
        expect(box(at(member.footer)).bottom, "its bottom").toBeCloseTo(window.innerHeight, 0);
      },
      status: "holds",
    },
    {
      id: "Modal.layout.y-offset",
      says: "yOffset sets --modal-y-offset on the root, the space above the content",
      about: "prop yOffset",
      fixture: modal({ yOffset: 40 }),
      assert: ({ root, at }) => {
        expect(computed(root, "--modal-y-offset"), "--modal-y-offset of 40").toBe(pixelsInRem(40));
        expect(box(at({ part: "content" })).top, "the content's top").toBe(40);
      },
      status: "holds",
    },
    {
      id: "Modal.variables.modal-y-offset",
      says: "--modal-y-offset given in the root's style is the space above the content",
      about: "variable --modal-y-offset",
      fixture: modal({ style: { "--modal-y-offset": "24px" } }),
      assert: ({ at }) => {
        expect(box(at({ part: "content" })).top, "the content's top").toBe(24);
      },
      status: "holds",
    },
    {
      id: "Modal.layout.x-offset",
      says: "xOffset sets --modal-x-offset on the root, the least space beside the content",
      about: "prop xOffset",
      fixture: modal({ xOffset: 30, size: 100_000 }),
      assert: ({ root, at }) => {
        expect(computed(root, "--modal-x-offset"), "--modal-x-offset of 30").toBe(pixelsInRem(30));
        expect(box(at({ part: "content" })).left, "the content's left").toBe(30);
      },
      status: "holds",
    },
    {
      id: "Modal.variables.modal-x-offset",
      says: "--modal-x-offset given in the root's style is the least space beside the content",
      about: "variable --modal-x-offset",
      fixture: modal({ size: 100_000, style: { "--modal-x-offset": "12px" } }),
      assert: ({ at }) => {
        expect(box(at({ part: "content" })).left, "the content's left").toBe(12);
      },
      status: "holds",
    },
    {
      id: "Modal.content.marker",
      says: "Modal.Content carries data-modal-content",
      about: "export ModalContent",
      fixture: compoundModal(),
      assert: ({ at }) => {
        expect(at(member.content).hasAttribute("data-modal-content"), "data-modal-content").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Modal.transition.default",
      says: "with no transitionProps the content settles into its place in 250ms and the overlay fades in 150ms",
      about: "prop transitionProps",
      fixture: modal(),
      assert: ({ at }) => {
        const content = at({ part: "content" });
        const overlay = at({ part: "overlay" });
        expect(computed(content, "transition-property"), "the content's properties").toBe(
          "opacity, transform",
        );
        expect(computed(content, "transition-duration"), "the content's duration").toBe("0.25s");
        expect(computed(overlay, "transition-property"), "the overlay's properties").toBe(
          "opacity",
        );
        expect(computed(overlay, "transition-duration"), "the overlay's duration").toBe("0.15s");
      },
      status: "holds",
    },
    {
      id: "Modal.transition.default-sides",
      says: "with no transition given the content enters from 105% of its size and leaves to 95%",
      about: "prop transitionProps",
      fixture: closed({ transitionProps: { duration: 60_000 } }),
      assert: async ({ at, update }) => {
        update({ opened: true });
        const content = at({ part: "content" });
        await drawnUntil(
          () => !content.hasAttribute("data-starting-style"),
          "the content still stands where it starts",
        );
        expect(endsOfTheMove(content), "entering").toEqual(["scale(1.05)", "none"]);
        update({ opened: false });
        await vi.waitFor(() => expect(endsOfTheMove(content)[1], "leaving").toBe("scale(0.95)"));
      },
      status: "holds",
    },
    {
      id: "Modal.transition.full-screen",
      says: "a fullScreen Modal with no transition given fades and does not change its size",
      about: "prop fullScreen",
      fixture: modal({ fullScreen: true }),
      assert: ({ at }) => {
        const content = at({ part: "content" });
        expect(computed(content, "transition-property"), "the properties").toBe("opacity");
        expect(computed(content, "transition-duration"), "the duration").toBe("0.25s");
      },
      status: "holds",
    },
    {
      id: "Modal.transition.exit-duration",
      says: "with no transitionProps the exit runs 100ms, and with a duration alone it runs that long",
      about: "prop transitionProps",
      fixture: modal(),
      assert: ({ at, update }) => {
        const exits = () =>
          (["content", "overlay"] as const).map((part) =>
            computed(at({ part }), "--layer-exit-duration"),
          );
        expect(exits(), "with none").toEqual(["100ms", "100ms"]);
        update({ transitionProps: { duration: 300 } });
        expect(exits(), "with a duration").toEqual(["300ms", "300ms"]);
      },
      status: "holds",
    },
    {
      id: "Modal.transition.given",
      says: "transitionProps names the content's transition, its duration, timing function and delay",
      about: "prop transitionProps",
      fixture: modal({
        transitionProps: {
          transition: "scale",
          duration: 300,
          timingFunction: "linear",
          enterDelay: 50,
        },
      }),
      assert: ({ at }) => {
        const content = at({ part: "content" });
        expect(computed(content, "transition-property"), "the properties").toBe(
          "transform, opacity",
        );
        expect(computed(content, "transition-duration"), "the duration").toBe("0.3s");
        expect(computed(content, "transition-timing-function"), "the timing").toBe("linear");
        expect(computed(content, "transition-delay"), "the delay").toBe("0.05s");
      },
      status: "holds",
    },
    {
      id: "Modal.transition.callback-only",
      says: "a transitionProps that names only a callback keeps the default transition and its 250ms duration",
      about: "prop transitionProps",
      fixture: modal({ transitionProps: { onEntered: () => undefined } }),
      assert: ({ at }) => {
        const content = at({ part: "content" });
        expect(computed(content, "transition-property"), "the content's properties").toBe(
          "opacity, transform",
        );
        expect(computed(content, "transition-duration"), "the content's duration").toBe("0.25s");
      },
      status: "holds",
    },
    {
      id: "Modal.transition.entered",
      says: "opening calls onEnterTransitionEnd once, after the enter transition has run",
      about: "prop onEnterTransitionEnd",
      fixture: timed(false, opensEnds),
      assert: async ({ update }) => {
        try {
          update({ opened: true });
          expect(opensEnds, "as it opens").toEqual([]);
          await drawnUntil(() => opensEnds.length > 0, "no transition end was called");
          expect(opensEnds, "once it has opened").toEqual(["enter"]);
          await atRest();
          expect(opensEnds, "later").toEqual(["enter"]);
        } finally {
          opensEnds.length = 0;
        }
      },
      status: "holds",
    },
    {
      id: "Modal.transition.exited",
      says: "closing keeps the dialog shown until its exit transition has run, and then calls onExitTransitionEnd once",
      about: "prop onExitTransitionEnd",
      fixture: timed(true, closesEnds),
      assert: async ({ at, update }) => {
        try {
          const content = at({ part: "content" });
          await drawnUntil(
            () =>
              !content.hasAttribute("data-starting-style") && content.getAnimations().length === 0,
            "the content is still entering",
          );
          expect(closesEnds, "once it has mounted open").toEqual([]);
          update({ opened: false });
          expect(content.matches(":popover-open"), "shown as it closes").toBe(true);
          expect(closesEnds, "as it closes").toEqual([]);
          await vi.waitFor(() => expect(closesEnds, "once it has closed").toEqual(["exit"]));
          expect(content.matches(":popover-open"), "shown once it has closed").toBe(false);
        } finally {
          closesEnds.length = 0;
        }
      },
      status: "holds",
    },
    {
      id: "Modal.transition.test-env",
      says: "in the test environment the Modal runs no transition and waits no delay: it hides as it closes, and still calls onEnterTransitionEnd and onExitTransitionEnd once each",
      about: "prop transitionProps",
      fixture: {
        ...timed(false, testEnvEnds, { enterDelay: 200, exitDelay: 200 }),
        provider: { props: { env: "test" } },
      },
      assert: async ({ at, update }) => {
        try {
          update({ opened: true });
          await drawnUntil(() => testEnvEnds.length > 0, "no transition end was called");
          expect(testEnvEnds, "once it has opened").toEqual(["enter"]);
          const content = at({ part: "content" });
          const overlay = at({ part: "overlay" });
          expect(computed(content, "transition-duration"), "the content's duration").toBe("0s");
          expect(computed(content, "transition-delay"), "the content's enter delay").toBe("0s");
          expect(computed(overlay, "transition-delay"), "the overlay's enter delay").toBe("0s");
          update({ opened: false });
          await Promise.resolve();
          expect(content.matches(":popover-open"), "shown as it closes").toBe(false);
          expect(testEnvEnds, "as it closes").toEqual(["enter", "exit"]);
        } finally {
          testEnvEnds.length = 0;
        }
      },
      status: "holds",
    },
    {
      id: "Modal.z-index.zero",
      says: "zIndex={0} sets --mb-z-index to 0 on the Modal's root and --overlay-z-index to 0 on its overlay",
      about: "prop zIndex",
      fixture: modal({ zIndex: 0 }),
      assert: ({ root, at }) => {
        expect(getComputedStyle(root).getPropertyValue("--mb-z-index"), "--mb-z-index").toBe("0");
        expect(computed(at({ part: "overlay" }), "--overlay-z-index"), "--overlay-z-index").toBe(
          "0",
        );
      },
      status: "holds",
      decision: "Q173",
    },
    {
      id: "Modal.z-index.default",
      says: "with no zIndex, --mb-z-index is set to the default layer",
      about: "variable --mb-z-index",
      fixture: modal(),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--mb-z-index"), "--mb-z-index").not.toBe(
          "",
        );
      },
      status: "holds",
      decision: "Q173",
    },
    {
      id: "Modal.attributes.parts",
      says: "attributes add to the root and to the parts they name, label the dialog by the content's aria-labelledby, and change no other attribute the Modal gives them",
      about: "shared attributes",
      fixture: fixture(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          attributes: {
            root: { "data-test-id": "root" },
            content: { "aria-labelledby": "elsewhere" },
            title: { id: "elsewhere" },
            close: { type: "submit", "data-test-id": "close" },
          },
        },
        "Body",
      ),
      assert: ({ root, at }) => {
        const heading = at({ part: "title" });
        const close = at({ part: "close" });
        expect(root.dataset.testId, "the root's attribute").toBe("root");
        expect(close.dataset.testId, "the close part's attribute").toBe("close");
        expect(at({ part: "header" }).hasAttribute("data-test-id"), "a part not named").toBe(false);
        expect(heading.id, "the heading's id").not.toBe("elsewhere");
        expect(at({ part: "content" }).getAttribute("aria-labelledby"), "the dialog's label").toBe(
          "elsewhere",
        );
        expect(close.getAttribute("type"), "the close part's type").toBe("button");
      },
      status: "holds",
    },
    {
      id: "Modal.attributes.names",
      says: "a prop, or a key of the root's or a part's attributes, whose name is not an attribute name writes nothing, and the others are written",
      about: "shared attributes",
      fixture: unbuilt(
        "Modal",
        {
          label: "Dialog",
          opened: true,
          "a b": 1,
          "data-prop": "prop",
          attributes: {
            root: { "": 0, "data-root": "root" },
            close: { "a=b": 1, "data-close": "close" },
          },
        },
        "Body",
      ),
      assert: ({ root, at }) => {
        expect(root.dataset.prop, "the prop with an attribute name").toBe("prop");
        expect(root.dataset.root, "the root's attribute name").toBe("root");
        expect(at({ part: "close" }).dataset.close, "the close part's attribute name").toBe(
          "close",
        );
      },
      status: "holds",
    },
    ...modalMembers,
    ...modalBehaviour,
  ],
};
