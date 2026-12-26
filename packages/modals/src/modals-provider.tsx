import { Modal, type ModalProps } from "@osechi/core";
import { dynamic, type JSX } from "@solidjs/web";
import {
  type Component,
  createEffect,
  createMemo,
  createSignal,
  flush,
  Loading,
  merge,
  omit,
  onFlush,
  Show,
  untrack,
} from "solid-js";
import { ConfirmContent } from "#/src/internal-confirm-content.tsx";
import { ModalsContext } from "#/src/internal-context.ts";
import { listenForModalsEvents } from "#/src/internal-events.ts";
import { modalIdOf } from "#/src/internal-id.ts";
import {
  abandonClose,
  afterOpen,
  askClose,
  type Close,
  finishClose,
  type ModalsState,
} from "#/src/internal-order.ts";
import { Rendered } from "#/src/internal-rendered.tsx";
import { moveContentIn, swapBetween } from "#/src/internal-swap-motion.ts";
import type {
  ConfirmModalProps,
  ContextModalProps,
  ModalsContextValue,
  ModalsProviderProps,
  ModalState,
  OpenContextModal,
} from "#/src/types.ts";

type Opened = ModalState & { readonly opening: symbol };

type OnPage = { readonly opening: symbol; readonly setInnerProps: (innerProps: object) => void };

const ownProps = {
  children: true,
  label: true,
  innerProps: true,
  onCancel: true,
  onConfirm: true,
  closeOnConfirm: true,
  closeOnCancel: true,
  cancelProps: true,
  confirmProps: true,
  groupProps: true,
  labels: true,
} satisfies Record<keyof ConfirmModalProps | "label" | "innerProps", true>;

function modalPropsOf(modal: ModalState): Partial<ModalProps> {
  return omit(modal.props as Record<string, unknown>, ...Object.keys(ownProps));
}

/**
 * Shows the modals that `createModals` and the functions of this package open, one at a time with
 * the last one opened on top, in one `Modal`. Render it once, around the app and inside
 * `OsechiProvider`.
 */
export function ModalsProvider(props: ModalsProviderProps): JSX.Element {
  let current: ModalsState<Opened> = { modals: [], shown: undefined, running: undefined };
  const [state, setState] = createSignal(current);

  let onPage: OnPage | undefined;

  const publishAfterTick = (next: ModalsState<Opened>) => {
    current = next;
    onFlush(() => {
      const { shown } = current;
      if (shown?.type === "context" && shown.opening === onPage?.opening) {
        onPage.setInnerProps(shown.props.innerProps);
        flush();
      }
      setState(() => current);
    });
  };

  const open = (id: string, modal: ModalState) => {
    publishAfterTick(afterOpen(current, { ...modal, opening: Symbol(id) }));
    return id;
  };

  const close = (asked: Close, canceled = false) => {
    const { state: asking, calls } = askClose(current, asked);
    publishAfterTick(asking);
    if (calls.length === 0) return;
    let finished = false;
    try {
      for (const modal of calls) {
        if (canceled && modal.type === "confirm") modal.props.onCancel?.();
        modal.props.onClose?.();
      }
      finished = true;
    } finally {
      publishAfterTick(finished ? finishClose(current) : abandonClose(current));
    }
  };

  const update = (modalId: string, changes: object) => {
    const changed = (modal: Opened) =>
      modal.id === modalId ? ({ ...modal, props: merge(modal.props, changes) } as Opened) : modal;
    if (!current.modals.some((modal) => modal.id === modalId)) return;
    publishAfterTick({
      ...current,
      modals: current.modals.map(changed),
      shown: current.shown && changed(current.shown),
    });
  };

  const openRegistered = (modal: string, { modalId, ...settings }: OpenContextModal<object>) => {
    if (untrack(() => props.modals?.[modal]) === undefined) {
      throw new Error(
        `[@osechi/modals] ModalsProvider registers no modal named "${modal}". Add it to the provider's modals.`,
      );
    }
    const id = modalIdOf({ modalId });
    return open(id, {
      id,
      type: "context",
      ctx: modal,
      props: settings,
    });
  };

  const closeModal = (id: string, canceled?: boolean) => close({ closes: id }, canceled);

  const context: ModalsContextValue = {
    get modalProps() {
      return props.modalProps ?? {};
    },
    get modals() {
      return state().modals;
    },
    openModal: ({ modalId, ...settings }) => {
      const id = modalIdOf({ modalId });
      return open(id, { id, type: "content", props: settings });
    },
    openConfirmModal: ({ modalId, ...settings }) => {
      const id = modalIdOf({ modalId });
      return open(id, { id, type: "confirm", props: settings });
    },
    openContextModal: openRegistered,
    closeModal,
    closeContextModal: closeModal,
    closeAll: () => close({ closesAll: true }),
    updateModal: ({ modalId, ...changes }) => update(modalId, changes),
    updateContextModal: ({ modalId, innerProps, ...changes }) => {
      const modal = current.modals.find((each) => each.id === modalId);
      update(
        modalId,
        innerProps === undefined || modal?.type !== "context"
          ? changes
          : merge(changes, { innerProps: merge(modal.props.innerProps, innerProps) }),
      );
    },
  };

  createEffect(
    () => undefined,
    () =>
      listenForModalsEvents({
        openModal: context.openModal,
        openConfirmModal: context.openConfirmModal,
        openContextModal: ({ modal, ...settings }) => openRegistered(modal, settings),
        closeModal: (id) => context.closeModal(id),
        closeAllModals: context.closeAll,
        updateModal: context.updateModal,
        updateContextModal: context.updateContextModal,
      }),
  );

  const transitionProps = () => settings().transitionProps ?? props.modalProps?.transitionProps;

  const opening = createMemo(() => state().shown?.opening);
  const settings = createMemo(() => {
    const { shown } = state();
    return shown === undefined ? {} : modalPropsOf(shown);
  });

  let root: HTMLElement | undefined;
  const withOwnRef: Pick<ModalProps, "ref"> = {
    get ref() {
      const given = settings().ref ?? props.modalProps?.ref ?? [];
      return [(element: HTMLDivElement) => (root = element), given];
    },
  };
  createEffect(
    () => ({ modals: state().modals, shown: state().shown?.opening }),
    (after, before) => {
      const swap = before && swapBetween(before, after);
      if (swap === undefined || root === undefined) return;
      moveContentIn(root, swap, untrack(transitionProps)?.duration);
    },
  );

  const label = () => {
    const own = state().shown?.props;
    return own !== undefined && "label" in own ? own.label : props.modalProps?.label;
  };

  const contentOf = (): JSX.Element => {
    const first = untrack(() => state().shown);
    if (first === undefined) return undefined;
    const propsOf = <Of extends Opened>(opened: Of) =>
      createMemo((before: Of["props"] = opened.props) => {
        const { shown } = state();
        return shown?.opening === opened.opening ? (shown.props as Of["props"]) : before;
      });
    if (first.type === "confirm") {
      const given = propsOf(first);
      return (
        <ConfirmContent
          settings={given()}
          providerLabels={props.labels}
          close={() => closeModal(first.id)}
        />
      );
    }
    if (first.type === "content") {
      const given = propsOf(first);
      return <Rendered content={given().children} />;
    }
    const Registered = dynamic(
      () => props.modals?.[first.ctx] as Component<ContextModalProps<object>> | undefined,
    );
    const [innerProps, setInnerProps] = createSignal<object>(first.props.innerProps);
    onPage = { opening: first.opening, setInnerProps: (next) => setInnerProps(() => next) };
    return (
      <Loading>
        <Registered context={context} id={first.id} innerProps={innerProps()} />
      </Loading>
    );
  };

  return (
    <ModalsContext value={context}>
      <Modal
        {...props.modalProps}
        {...settings()}
        {...withOwnRef}
        label={<Rendered content={label()} />}
        opened={state().modals.length > 0}
        onClose={() => {
          const top = untrack(() => state().shown);
          if (top !== undefined) closeModal(top.id);
        }}
      >
        <Show when={opening()} keyed>
          {contentOf()}
        </Show>
      </Modal>
      {props.children}
    </ModalsContext>
  );
}
