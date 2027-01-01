import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Modal } = library;

const reads = {
  Modal: [
    ["root", theApps, byTestId("Modal")],
    ["heading", theToken, inside("Modal", "h2")],
    ["close button", theToken, inside("Modal", "button")],
    ["content", theApps, inside("Modal", "header + div")],
  ],
  ModalBody: [["root", theApps, byTestId("Modal.Body")]],
  ModalCloseButton: [["root", theToken, byTestId("Modal.CloseButton")]],
  ModalContent: [["root", theApps, byTestId("Modal.Content")]],
  ModalFooter: [["root", theToken, byTestId("Modal.Footer")]],
  ModalHeader: [["root", theToken, byTestId("Modal.Header")]],
  ModalOverlay: [["root", theApps, byTestId("Modal.Overlay")]],
  ModalRoot: [["root", theApps, byTestId("Modal.Root")]],
  ModalTitle: [["root", theToken, byTestId("Modal.Title")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const modalFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Modal
        withinPortal={false}
        data-testid="Modal"
        label="Dialog"
        opened={false}
        keepMounted
        onClose={() => undefined}
      >
        Body
      </Modal>
      <Modal.Root
        withinPortal={false}
        data-testid="Modal.Root"
        opened={false}
        keepMounted
        onClose={() => undefined}
      >
        <Modal.Overlay data-testid="Modal.Overlay" />
        <Modal.Content data-testid="Modal.Content">
          <Modal.Header data-testid="Modal.Header">
            <Modal.Title data-testid="Modal.Title">Dialog</Modal.Title>
            <Modal.CloseButton data-testid="Modal.CloseButton" />
          </Modal.Header>
          <Modal.Body data-testid="Modal.Body">Body</Modal.Body>
          <Modal.Footer data-testid="Modal.Footer">Footer</Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Modal",
      markup: (props) => (
        <Modal
          withinPortal={false}
          {...props}
          label="Dialog"
          opened={false}
          keepMounted
          onClose={() => undefined}
        >
          Body
        </Modal>
      ),
      parts: [
        ["heading", "h2"],
        ["close button", "button"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
