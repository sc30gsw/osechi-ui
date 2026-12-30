import { createContext } from "solid-js";

export type CardSize = {
  readonly width: number;
  readonly height: number;
  readonly innerWidth: number;
};

export type StackMember = {
  readonly id: () => string;
  readonly opened: () => boolean;
  readonly present: () => boolean;
  readonly content: () => HTMLElement | undefined;
  readonly size: () => CardSize | undefined;
};

export type ModalStackContextValue = {
  readonly add: (member: StackMember) => () => void;
  readonly drawsCards: () => boolean;
  readonly depthOf: (id: string) => number;
  readonly isHidden: (id: string) => boolean;
  readonly hasOthers: (id: string) => boolean;
  readonly dims: (id: string) => boolean;
  readonly dimFades: (id: string) => boolean;
  readonly top: () => StackMember | undefined;
};

export const ModalStackContext = createContext<ModalStackContextValue | null>(null);
