import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { ModalBase, ModalPart } from "#/src/modal-base.ts";
import { contextOf } from "#/src/parent-context.ts";

export type ModalContextValue = ModalBase & {
  readonly carried: Carrier<ModalPart>;
};

export const ModalContext = createContext<ModalContextValue | null>(null);

export const useModal = contextOf(ModalContext, "Modal.Root");
