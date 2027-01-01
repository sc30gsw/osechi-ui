import {
  dialogMembers,
  headerStyleProps,
  titleStyleProps,
  topLayerStyleProps,
} from "#/spec/dialog-members.ts";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import { modalReference } from "#/spec/modal-reference.ts";

export const modalMembers = dialogMembers({
  family: "Modal",
  reference: modalReference,
  members: [
    { name: "ModalOverlay", part: "overlay", styleProps: topLayerStyleProps },
    { name: "ModalContent", part: "content", styleProps: topLayerStyleProps },
    { name: "ModalHeader", part: "header", styleProps: headerStyleProps },
    { name: "ModalTitle", part: "title", styleProps: titleStyleProps },
    { name: "ModalCloseButton", part: "close" },
    { name: "ModalBody", part: "body" },
    { name: "ModalFooter", part: "footer", styleProps: headerStyleProps },
  ],
  whole: (props) =>
    unbuilt("Modal", { label: "Dialog", opened: true, ...props }, [
      fixture("ModalFooter", {}, "Footer"),
    ]),
  compound: (props) =>
    unbuilt("ModalRoot", { opened: true, ...props }, [
      fixture("ModalContent", {}, [fixture("ModalBody", {}, "Body")]),
    ]),
  parted: (of) =>
    unbuilt("ModalRoot", { opened: true }, [
      unbuilt("ModalOverlay", of("ModalOverlay")),
      unbuilt("ModalContent", of("ModalContent"), [
        unbuilt("ModalHeader", of("ModalHeader"), [
          unbuilt("ModalTitle", of("ModalTitle"), "Settings"),
          unbuilt("ModalCloseButton", of("ModalCloseButton")),
        ]),
        unbuilt("ModalBody", of("ModalBody"), "Body"),
        unbuilt("ModalFooter", of("ModalFooter"), "Footer"),
      ]),
    ]),
});
