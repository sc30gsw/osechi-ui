import { Box, Button, Modal, ScrollArea } from "@osechi/core";
import { createDisclosure, createMediaQuery } from "@osechi/primitives";
import { createSignal, Repeat } from "solid-js";
import { modalLooks, modalTermsRoots } from "#/src/sections/modal-look-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const portalId = "modal-looks-portal";
const inThisSection = { target: `#${portalId}` };

function LooksModal() {
  const [opened, { open, close }] = createDisclosure(false);
  const { has, flip } = createToggles<keyof typeof modalLooks>([]);
  return (
    <>
      <ToggleButtons names={namesOf(modalLooks)} has={has} flip={flip} />
      <Button onClick={open}>Open preferences</Button>
      <Modal
        opened={opened()}
        onClose={close}
        label="Preferences"
        zIndex={400}
        {...propsOf(modalLooks, has)}
        portalProps={inThisSection}
      >
        Choose how the app looks.
      </Modal>
    </>
  );
}

function GrowingModal() {
  const [opened, { open, close }] = createDisclosure(false);
  const [columns, setColumns] = createSignal(1);
  return (
    <>
      <Button onClick={open}>Open the growing modal</Button>
      <Modal
        opened={opened()}
        onClose={close}
        size="auto"
        label="As wide as its content"
        portalProps={inThisSection}
      >
        <div style={{ display: "flex", gap: "0.5rem", "margin-bottom": "1rem" }}>
          <Repeat count={columns()}>
            {(index) => <span style={{ "white-space": "nowrap" }}>Column {index + 1}</span>}
          </Repeat>
        </div>
        <Button onClick={() => setColumns((count) => count + 1)}>Add a column</Button>
      </Modal>
    </>
  );
}

function PhoneModal() {
  const [opened, { open, close }] = createDisclosure(false);
  const isPhone = createMediaQuery("(max-width: 50em)");
  return (
    <>
      <Button onClick={open}>Open the modal that fills a phone</Button>
      <Modal
        opened={opened()}
        onClose={close}
        label="Fills a phone"
        fullScreen={isPhone()}
        portalProps={inThisSection}
      >
        It covers the page on a narrow screen only.
      </Modal>
    </>
  );
}

function ScrollingModal() {
  const [opened, { open, close }] = createDisclosure(false);
  return (
    <>
      <Button onClick={open}>Open the modal with a scroll area</Button>
      <Modal
        opened={opened()}
        onClose={close}
        label="Terms"
        scrollAreaComponent={ScrollArea.Autosize}
        portalProps={inThisSection}
      >
        <Repeat count={40}>{(index) => <p>Term {index + 1}</p>}</Repeat>
      </Modal>
    </>
  );
}

function TermsModal() {
  const [opened, { open, close }] = createDisclosure(false);
  const { has, flip } = createToggles<keyof typeof modalTermsRoots>([]);
  return (
    <>
      <ToggleButtons names={namesOf(modalTermsRoots)} has={has} flip={flip} />
      <Button onClick={open}>Open the terms to accept</Button>
      <Modal.Root
        opened={opened()}
        onClose={close}
        fullScreenBelow="sm"
        yOffset={104}
        {...propsOf(modalTermsRoots, has)}
        portalProps={inThisSection}
      >
        <Modal.Overlay />
        <Modal.Content>
          <Modal.Header>
            <Modal.Title>Terms to accept</Modal.Title>
            <Modal.CloseButton />
          </Modal.Header>
          <Modal.Body>
            <Repeat count={40}>{(index) => <p>Term {index + 1}</p>}</Repeat>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="default" onClick={close}>
              Decline
            </Button>
            <Button onClick={close}>Accept</Button>
          </Modal.Footer>
        </Modal.Content>
      </Modal.Root>
    </>
  );
}

function NamedStack() {
  const [draft, drafts] = createDisclosure(false);
  const [question, questions] = createDisclosure(false);
  return (
    <>
      <Button onClick={drafts.open}>Open the draft</Button>
      <Modal.Stack>
        <Modal
          stackId="draft"
          opened={draft()}
          onClose={drafts.close}
          label="Draft"
          portalProps={inThisSection}
        >
          <Button onClick={questions.open}>Throw it away</Button>
        </Modal>
        <Modal
          stackId="question"
          opened={question()}
          onClose={questions.close}
          label="Throw the draft away?"
          portalProps={inThisSection}
        >
          <Button onClick={questions.close}>Keep the draft</Button>
        </Modal>
      </Modal.Stack>
    </>
  );
}

export function ModalLooksSection() {
  return (
    <Box component="section" id="modal-looks" aria-label="Modal looks">
      <h2>Modal looks</h2>
      <LooksModal />
      <GrowingModal />
      <PhoneModal />
      <ScrollingModal />
      <TermsModal />
      <NamedStack />
      <div id={portalId} />
    </Box>
  );
}

placeOnPage(ModalLooksSection, 185);
