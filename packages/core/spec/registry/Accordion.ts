import { accordionLook } from "#/spec/look/Accordion.ts";
import { accordionSpec } from "#/spec/Accordion.ts";
import type { RegistryRows } from "#/spec/registry.ts";

export const accordionRows = {
  Accordion: { function: { written: accordionSpec }, look: { written: accordionLook } },
  AccordionChevron: { coveredBy: "Accordion" },
  AccordionControl: { coveredBy: "Accordion" },
  AccordionItem: { coveredBy: "Accordion" },
  AccordionPanel: { coveredBy: "Accordion" },
} as const satisfies RegistryRows;

type Own = typeof accordionRows;

declare module "#/spec/registry.ts" {
  interface Registry extends Own {}
}
