import { Box, Button, createModalsStack, Group, Modal } from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import {
  closerName,
  modalStackNames,
  modalStackSection,
  modalStackValues,
  openerName,
  portalIdOf,
  stackedModals,
} from "#/src/sections/modal-stack-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const ids = stackedModals.map(({ id }) => id);

export function ModalStackSection() {
  const stack = createModalsStack(ids);
  const [order] = createSignal<readonly string[]>((before = []) => {
    const open: readonly string[] = ids.filter((id) => stack.state[id]);
    return [
      ...before.filter((id) => open.includes(id)),
      ...open.filter((id) => !before.includes(id)),
    ];
  });
  const labelOf = (id: string) => stackedModals.find((modal) => modal.id === id)?.label ?? id;
  const told = (list: readonly string[]) =>
    list.length === 0 ? modalStackNames.none : list.map(labelOf).join(", ");

  const [stacked, setStacked] = createSignal(true);
  const [shallow, setShallow] = createSignal(false);
  const [cardless, setCardless] = createSignal(false);
  const modals = () => (
    <For each={stackedModals}>
      {(modal) => (
        <Modal
          {...stack.register(modal.id)}
          label={modal.label}
          portalProps={{
            id: portalIdOf(modal.id),
            class: modalStackValues.portalClass,
            reuseTargetNode: false,
          }}
        >
          {controls()}
        </Modal>
      )}
    </For>
  );

  const controls = () => (
    <Group>
      <For each={stackedModals}>
        {(modal) => <Button onClick={() => stack.open(modal.id)}>{openerName(modal.label)}</Button>}
      </For>
      <For each={stackedModals}>
        {(modal) => (
          <Button onClick={() => stack.close(modal.id)}>{closerName(modal.label)}</Button>
        )}
      </For>
      <Button onClick={() => stack.closeAll()}>{modalStackNames.closeAll}</Button>
    </Group>
  );

  return (
    <Box component="section" id={modalStackValues.href.slice(1)} aria-label={modalStackSection}>
      <h2>
        <a href={modalStackValues.href}>{modalStackNames.link}</a>
      </h2>
      <Button aria-pressed={stacked() ? "true" : "false"} onClick={() => setStacked((on) => !on)}>
        {modalStackNames.stacked}
      </Button>
      <Button aria-pressed={shallow() ? "true" : "false"} onClick={() => setShallow((on) => !on)}>
        {modalStackNames.shallow}
      </Button>
      <Button aria-pressed={cardless() ? "true" : "false"} onClick={() => setCardless((on) => !on)}>
        {modalStackNames.cardless}
      </Button>
      {controls()}
      <p>
        {modalStackNames.opened}: <output>{told(ids.filter((id) => stack.state[id]))}</output>
      </p>
      <p>
        {modalStackNames.order}: <output>{told(order())}</output>
      </p>
      <Show when={stacked()} fallback={modals()}>
        <Modal.Stack maxDepth={shallow() ? 1 : undefined} withStackTransform={!cardless()}>
          {modals()}
        </Modal.Stack>
      </Show>
    </Box>
  );
}

placeOnPage(ModalStackSection, 200);
