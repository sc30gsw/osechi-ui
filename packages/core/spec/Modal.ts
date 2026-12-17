import { expect } from "vite-plus/test";
import { compoundModal, fixture, modal, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference } from "#/spec/format.ts";

const reference = {
  props: [
    "zIndex",
    "withOverlay",
    "withCloseButton",
    "closeButtonProps",
    "overlayProps",
    "keepMounted",
    "keepMountedMode",
    "stackId",
  ],
  parts: [],
  variables: ["--mb-z-index"],
  exports: [
    "ModalRoot",
    "ModalOverlay",
    "ModalContent",
    "ModalHeader",
    "ModalTitle",
    "ModalCloseButton",
    "ModalBody",
  ],
} as const satisfies Reference;

const member = {
  overlay: { of: "Modal.Overlay", part: "root" },
  content: { of: "Modal.Content", part: "root" },
  header: { of: "Modal.Header", part: "root" },
  title: { of: "Modal.Title", part: "root" },
  close: { of: "Modal.CloseButton", part: "root" },
  body: { of: "Modal.Body", part: "root" },
} as const;

const closed = (props: Record<string, unknown>) =>
  fixture("Modal", { label: "Dialog", opened: false, ...props }, "Body");

export const modalSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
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
      says: "unstyled on Modal.Root drops the library's look from every member, and each keeps its stable class",
      about: "export ModalRoot",
      fixture: compoundModal({ root: { unstyled: true } }),
      assert: ({ at }) => {
        for (const address of Object.values(member)) {
          expect(at(address).classList, `the ${address.of} classes`).toContain(
            `osechi-${address.of.replace(".", "")}-root`,
          );
        }
        expect(getComputedStyle(at(member.content)).borderTopStyle, "the content's border").toBe(
          "none",
        );
        expect(getComputedStyle(at(member.body)).paddingTop, "the body's padding").toBe("0px");
      },
      status: "holds",
    },
    {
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
      says: "a Modal.Content with no Modal.Title gives the dialog no aria-labelledby",
      about: "export ModalContent",
      fixture: compoundModal({ titled: false }),
      assert: ({ at }) => {
        expect(at(member.content).hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
      },
      status: "holds",
    },
    {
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
      says: "Modal.CloseButton is a CloseButton named Close, which takes CloseButton's size and variant",
      about: "export ModalCloseButton",
      fixture: compoundModal({ close: { size: "lg", variant: "transparent" } }),
      assert: ({ at }) => {
        const close = at(member.close);
        expect(close.classList, "its classes").toContain("osechi-CloseButton-root");
        expect(close.getAttribute("aria-label"), "its label").toBe("Close");
        expect(close.dataset.size, "its size").toBe("lg");
        expect(close.dataset.variant, "its variant").toBe("transparent");
        expect(close.getAttribute("type"), "its type").toBe("button");
      },
      status: "holds",
    },
    {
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
      says: "closeButtonProps reach the Close button as the props of a CloseButton",
      about: "prop closeButtonProps",
      fixture: modal({ closeButtonProps: { size: "lg", variant: "transparent" } }),
      assert: ({ at }) => {
        const close = at({ part: "close" });
        expect(close.dataset.size, "its size").toBe("lg");
        expect(close.dataset.variant, "its variant").toBe("transparent");
      },
      status: "holds",
    },
    {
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
      says: "zIndex={0} sets --mb-z-index to 0 on the Modal's root",
      about: "prop zIndex",
      fixture: modal({ zIndex: 0 }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--mb-z-index"), "--mb-z-index").toBe("0");
      },
      status: { until: "Modal 8", fails: "--mb-z-index: expected '' to be '0'" },
      decision: "Q173",
    },
    {
      says: "with no zIndex, --mb-z-index is set to the default layer",
      about: "variable --mb-z-index",
      fixture: modal(),
      assert: ({ root }) => {
        expect(getComputedStyle(root).getPropertyValue("--mb-z-index"), "--mb-z-index").not.toBe(
          "",
        );
      },
      status: { until: "Modal 8", fails: "--mb-z-index: expected '' not to be ''" },
      decision: "Q173",
    },
    {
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
  ],
};
