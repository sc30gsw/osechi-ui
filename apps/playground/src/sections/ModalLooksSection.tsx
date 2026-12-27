import { Box, Button, Modal, ScrollArea } from "@osechi/core";
import { createDisclosure, createMediaQuery } from "@osechi/primitives";
import { createSignal, For } from "solid-js";
import { modalLooks } from "#/src/sections/modal-look-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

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
        withinPortal={false}
      >
        Choose how the app looks.
      </Modal>
    </>
  );
}

function GrowingModal() {
  const [opened, { open, close }] = createDisclosure(false);
  const [badges, setBadges] = createSignal(1);
  return (
    <>
      <Button onClick={open}>Open the growing modal</Button>
      <Modal
        opened={opened()}
        onClose={close}
        size="auto"
        label="As wide as its content"
        withinPortal={false}
      >
        <div style={{ display: "flex", gap: "0.5rem", "margin-bottom": "1rem" }}>
          <For each={Array.from({ length: badges() }, (_, index) => index + 1)}>
            {(number) => <span style={{ "white-space": "nowrap" }}>Column {number}</span>}
          </For>
        </div>
        <Button onClick={() => setBadges((count) => count + 1)}>Add a column</Button>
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
        withinPortal={false}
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
        withinPortal={false}
      >
        <For each={Array.from({ length: 40 }, (_, index) => index + 1)}>
          {(number) => <p>Term {number}</p>}
        </For>
      </Modal>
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
    </Box>
  );
}

placeOnPage(ModalLooksSection, 185);
