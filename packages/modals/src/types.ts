import type { ButtonProps, GroupProps, ModalProps } from "@osechi/core";
import type { Component } from "solid-js";
import type { JSX } from "@solidjs/web";

type DataAttributes = { [name: `data-${string}`]: unknown };

/**
 * What a modal opened by a function call shows. Give a function, `() => <p>Saved</p>`: it runs
 * inside `ModalsProvider` while the modal shows, so what it renders reads the contexts around the
 * provider and is disposed when the modal has left the page or another one opens over it. JSX
 * written outside a function is created at the call, outside them, and is never disposed.
 */
export type ModalsContent = JSX.Element | (() => JSX.Element);

/** The props of the `Modal` that shows one opened modal: every prop of `Modal` but `opened`. */
export type ModalSettings = Partial<Omit<ModalProps, "opened" | "children" | "label">> &
  DataAttributes & {
    /** Names the modal, to close or update it. Made up unless given. Opening an id that is open does nothing. */
    modalId?: string;
    /** The modal's heading, and its accessible name. */
    label?: ModalsContent;
    /** What the modal's body holds. */
    children?: ModalsContent;
  };

export type ConfirmPress = MouseEvent & { currentTarget: HTMLButtonElement; target: Element };

/** The names of a confirm modal's two buttons. */
export type ConfirmLabels = Readonly<Record<"confirm" | "cancel", ModalsContent>>;

type ConfirmButtonProps = Partial<Omit<ButtonProps, "onClick">> &
  DataAttributes & { onClick?: (event: ConfirmPress) => void };

export type ConfirmModalProps = {
  /** What the modal's body holds above the two buttons. */
  children?: ModalsContent;
  /** Called when the user presses the cancel button, or a `closeModal(id, true)` closes the modal, before `onClose`. */
  onCancel?: () => void;
  /** Called when the user presses the confirm button. */
  onConfirm?: () => void;
  /** On unless `false`: the confirm button closes the modal. */
  closeOnConfirm?: boolean;
  /** On unless `false`: the cancel button closes the modal. */
  closeOnCancel?: boolean;
  /** The props of the cancel button. Its `children` take the place of its label, and its `onClick` runs first. */
  cancelProps?: ConfirmButtonProps;
  /** The props of the confirm button. Its `children` take the place of its label, and its `onClick` runs first. */
  confirmProps?: ConfirmButtonProps;
  /** The props of the `Group` around the two buttons. */
  groupProps?: Partial<GroupProps>;
  /** The names of the two buttons, over those of `ModalsProvider`. */
  labels?: ConfirmLabels;
};

export type OpenConfirmModal = Omit<ModalSettings, keyof ConfirmModalProps> & ConfirmModalProps;

export type OpenContextModal<InnerProps extends object = Record<string, unknown>> =
  ModalSettings & {
    /** The props of the registered modal's own content. */
    innerProps: InnerProps;
  };

/** The props that a modal registered in `ModalsProvider` gets. */
export type ContextModalProps<InnerProps extends object = Record<string, unknown>> = {
  context: ModalsContextValue;
  id: string;
  innerProps: InnerProps;
};

type AnyContextModal = (props: never) => JSX.Element;

/**
 * Types the modals that `openContextModal` opens. Register them once:
 * `declare module "@osechi/modals" { interface OsechiModalsOverride { modals: typeof modals } }`.
 */
export interface OsechiModalsOverride {}

export type OsechiModals = OsechiModalsOverride extends {
  modals: infer Registered extends Record<string, AnyContextModal>;
}
  ? Registered
  : Record<string, Component<ContextModalProps>>;

export type OsechiModal = keyof OsechiModals;

export type InnerPropsOf<Name extends OsechiModal> = Parameters<OsechiModals[Name]>[0] extends {
  innerProps: infer InnerProps extends object;
}
  ? InnerProps
  : never;

export type ModalUpdate = { modalId: string } & Partial<OpenConfirmModal>;

export type ContextModalUpdate<InnerProps extends object = Record<string, unknown>> = {
  modalId: string;
} & Partial<Omit<OpenContextModal, "innerProps">> & { innerProps?: Partial<InnerProps> };

export type ModalState = { readonly id: string } & (
  | { readonly type: "content"; readonly props: ModalSettings }
  | { readonly type: "confirm"; readonly props: OpenConfirmModal }
  | { readonly type: "context"; readonly props: OpenContextModal<object>; readonly ctx: string }
);

/** What `createModals` gives. */
export type ModalsContextValue = {
  /** The props of `ModalsProvider`'s `modalProps`. */
  readonly modalProps: SharedModalProps;
  /** The open modals, the last one on top. */
  readonly modals: readonly ModalState[];
  openModal: (props: ModalSettings) => string;
  openConfirmModal: (props: OpenConfirmModal) => string;
  openContextModal: <Name extends OsechiModal>(
    modal: Name,
    props: OpenContextModal<InnerPropsOf<Name>>,
  ) => string;
  /** Closes one modal. With `canceled` a confirm modal's `onCancel` runs before its `onClose`. */
  closeModal: (id: string, canceled?: boolean) => void;
  /** The same as `closeModal`. */
  closeContextModal: (id: string, canceled?: boolean) => void;
  /** Calls each `onClose`, from the top modal down, then takes every modal out. */
  closeAll: () => void;
  updateModal: (update: ModalUpdate) => void;
  /** Changes an open registered modal. The `innerProps` given are laid over those it has. */
  updateContextModal: (update: ContextModalUpdate) => void;
};

/** The `Modal` props that every opened modal shares. A modal's own win over them. */
export type SharedModalProps = Omit<ModalSettings, "modalId" | "children" | "onClose">;

export type ModalsProviderProps = {
  /** The app, whose code opens the modals. */
  children?: JSX.Element;
  /** The modals `openContextModal` opens, by name. */
  modals?: Readonly<Record<string, AnyContextModal>>;
  modalProps?: SharedModalProps;
  /** The names of a confirm modal's two buttons, unless it gives its own. */
  labels?: ConfirmLabels;
};
