import { Box, Button, Group } from "@osechi/core";
import {
  type ContextModalProps,
  createModals,
  modals as anywhere,
  ModalsProvider,
} from "@osechi/modals";
import { createSignal } from "solid-js";
import {
  answers,
  headings,
  inside,
  modalsManagerId,
  modalsManagerSection,
  nothingYet,
  openers,
  portalClass,
  type Setting,
  settings,
} from "#/src/sections/modals-manager-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";
import { placeOnPage } from "#/src/section-order.ts";

function Greeting(props: ContextModalProps<{ name: string }>) {
  return (
    <>
      <p>Hello, {props.innerProps.name}.</p>
      <Button
        onClick={() =>
          props.context.updateContextModal({ modalId: props.id, innerProps: { name: "Ren" } })
        }
      >
        {inside.greet}
      </Button>
    </>
  );
}

function Openers(props: { readonly has: (setting: Setting) => boolean }) {
  const modals = createModals();
  const [told, setTold] = createSignal<readonly string[]>([]);
  const tell = (what: string) => () => setTold((before) => [...before, what]);
  const openMessage = () =>
    modals.openModal({
      label: headings.content,
      children: () => (
        <>
          <p>Your changes are saved.</p>
          <Group>
            <Button onClick={() => askToDelete()}>{inside.another}</Button>
            <Button variant="default" onClick={() => modals.closeAll()}>
              {inside.closeAll}
            </Button>
          </Group>
        </>
      ),
      onClose: tell("message closed"),
    });
  const askToDelete = () =>
    modals.openConfirmModal({
      label: headings.confirm,
      children: "The file cannot be restored.",
      confirmProps: { color: "red" },
      closeOnConfirm: !props.has("Stay open on confirm"),
      onConfirm: tell("confirmed"),
      onCancel: tell("canceled"),
      onClose: tell("closed"),
    });
  const askTwice = () =>
    modals.openConfirmModal({
      label: headings.confirm,
      children: "The file cannot be restored.",
      closeOnConfirm: false,
      onConfirm: () =>
        modals.openConfirmModal({
          label: headings.again,
          closeOnConfirm: false,
          onConfirm: () => modals.closeAll(),
          onClose: tell("second closed"),
        }),
      onClose: tell("first closed"),
    });
  const openUpdating = () => {
    const finish = () =>
      modals.updateModal({
        modalId,
        label: headings.done,
        children: "The work is done. You can close this.",
        closeOnEscape: true,
        closeOnClickOutside: true,
        withCloseButton: true,
      });
    const modalId = modals.openModal({
      label: headings.waiting,
      closeOnEscape: false,
      closeOnClickOutside: false,
      withCloseButton: false,
      children: () => <Button onClick={finish}>{inside.finish}</Button>,
    });
  };
  return (
    <>
      <Group>
        <Button onClick={openMessage}>{openers.content}</Button>
        <Button onClick={askToDelete}>{openers.confirm}</Button>
        <Button onClick={askTwice}>{openers.nested}</Button>
        <Button
          onClick={() =>
            modals.openContextModal("greeting", {
              label: headings.registered,
              innerProps: { name: "Aya" },
            })
          }
        >
          {openers.registered}
        </Button>
        <Button onClick={openUpdating}>{openers.updating}</Button>
        <Button
          onClick={() => anywhere.open({ label: headings.outside, children: "No component here." })}
        >
          {openers.outside}
        </Button>
      </Group>
      <p>
        Told: <output>{told().length === 0 ? nothingYet : told().join(", ")}</output>
      </p>
    </>
  );
}

export function ModalsManagerSection() {
  const { has, flip } = createToggles<Setting>([]);
  return (
    <Box component="section" id={modalsManagerId} aria-label={modalsManagerSection}>
      <h2>{modalsManagerSection}</h2>
      <ToggleButtons names={settings} has={has} flip={flip} />
      <ModalsProvider
        labels={answers}
        modals={{ greeting: Greeting }}
        modalProps={{
          centered: has("Centered"),
          portalProps: { class: portalClass, reuseTargetNode: false },
        }}
      >
        <Openers has={has} />
      </ModalsProvider>
    </Box>
  );
}

placeOnPage(ModalsManagerSection, 210);
