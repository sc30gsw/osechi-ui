import type { JSX } from "@solidjs/web";
import { createContext } from "solid-js";
import type { AccordionState } from "#/src/create-accordion-state.ts";
import type { accordion, Behaviour } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import type { Carrier } from "#/src/carried-styling.ts";
import { requiredContext } from "#/src/parent-context.ts";

/** @public */
export type AccordionVariant = "default" | "contained" | "filled" | "separated";

/** @public */
export type AccordionChevronPosition = "left" | "right";

/** @public */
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
  state: () => AccordionState;
  isOpen: (value: string) => boolean;
  baseId: () => string | undefined;
  variant: () => AccordionVariant;
  chevronPosition: () => AccordionChevronPosition;
  disableChevronRotation: () => boolean;
  order: () => AccordionHeadingOrder | undefined;
  chevron: () => JSX.Element;
  keepMounted: () => boolean;
  keepMountedMode: () => KeepMountedMode;
  carried: Carrier<AccordionCarriedPart>;
  requestOnceSettled: (theSdkHears: () => void) => void;
  onKeyDown: (event: KeyboardEvent & { currentTarget: HTMLElement }) => void;
};

type AccordionItemContextValue = {
  value: () => string;
  settle: (handler: (open: boolean) => void) => () => void;
};

export const AccordionContext = createContext<AccordionContextValue | null>(null);

export const AccordionItemContext = createContext<AccordionItemContextValue | null>(null);

export const useAccordion = requiredContext(AccordionContext, "Accordion");

export const useAccordionItem = requiredContext(AccordionItemContext, "Accordion.Item");
