import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { ModalBase, ModalPart } from "#/src/modal-base.ts";

export type ModalContextValue = ModalBase & {
  readonly carried: Carrier<ModalPart>;
};

export const ModalContext = createContext<ModalContextValue | null>(null);

export function useModal(part: string): ModalContextValue {
  const context = useContext(ModalContext);
  if (context === null) throw new Error(`${part} must be rendered inside Modal.Root.`);
  return context;
}
