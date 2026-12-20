import { expect, test } from "vite-plus/test";
import {
  accordionNames,
  accordionTestIds,
  keptAccordion,
  modelledAccordion,
} from "#/src/sections/accordion-setups.ts";
import { accordionStartOf } from "../../../formal/accordion/setups.ts";

test(
  "the playground models a disableCollapse accordion beside the collapsible one, so a page replay can reach the request acceptsTheRequest cancels",
  { tags: ["rule:restated-model-accordion-tied"] },
  () => {
    expect(modelledAccordion.disableCollapse).toBe(false);
    expect(keptAccordion.disableCollapse).toBe(true);
    expect(keptAccordion.multiple).toBe(false);
    expect(keptAccordion.items).toHaveLength(3);
    expect(accordionStartOf(keptAccordion).keepsOne).toBe(true);
    expect(accordionTestIds.kept).not.toBe(accordionTestIds.modelled);
    expect(accordionTestIds.kept).not.toBe(accordionTestIds.styled);
    expect(accordionNames.kept).not.toBe(accordionNames.modelled);
    expect(keptAccordion.items.map(({ value }) => value)).not.toEqual(
      modelledAccordion.items.map(({ value }) => value),
    );
  },
);
