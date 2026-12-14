import { createContext } from "solid-js";

export type ModalStackContextValue = {
  add: (id: string) => void;
  remove: (id: string) => void;
  isCovered: (id: string) => boolean;
};

export const ModalStackContext = createContext<ModalStackContextValue | null>(null);
