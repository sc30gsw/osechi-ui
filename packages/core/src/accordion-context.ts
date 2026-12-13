import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import type { accordion, Behaviour } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import type { CarriedStyling } from "#/src/parts.ts";

export type AccordionVariant = "default" | "contained" | "filled" | "separated";

export type AccordionChevronPosition = "left" | "right";

export type AccordionHeadingOrder = 2 | 3 | 4 | 5 | 6;

export type AccordionCarriedPart =
  | "item"
  | "control"
  | "itemTitle"
  | "chevron"
  | "label"
  | "icon"
  | "panel"
  | "content";

type AccordionContextValue = {
  behaviour: Behaviour<typeof accordion>;
  isOpen: (value: string) => boolean;
  baseId: () => string | undefined;
  variant: () => AccordionVariant;
  chevronPosition: () => AccordionChevronPosition;
  disableChevronRotation: () => boolean;
  order: () => AccordionHeadingOrder | undefined;
  chevron: () => JSX.Element;
  keepMounted: () => boolean;
  keepMountedMode: () => KeepMountedMode;
  carried: <OwnPart extends string>(
    parts: CarriedStyling<OwnPart, AccordionCarriedPart>["parts"],
  ) => CarriedStyling<OwnPart, AccordionCarriedPart>;
  onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
};

type AccordionItemContextValue = {
  value: () => string;
  settle: (handler: (open: boolean) => void) => () => void;
};

export const AccordionContext = createContext<AccordionContextValue | null>(null);

export const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

export function useAccordion(part: string): AccordionContextValue {
  const context = useContext(AccordionContext);
  if (context === null) throw new Error(`${part} must be rendered inside Accordion.`);
  return context;
}

export function useAccordionItem(part: string): AccordionItemContextValue {
  const context = useContext(AccordionItemContext);
  if (context === null) throw new Error(`${part} must be rendered inside Accordion.Item.`);
  return context;
}
