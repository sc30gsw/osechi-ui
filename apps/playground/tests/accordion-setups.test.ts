import { expect, test } from "vite-plus/test";
import {
  accordionNames,
  accordionTestIds,
  keptAccordion,
  modelledAccordion,
} from "#/src/sections/accordion-setups.ts";
import { accordionModel, accordionStartOf } from "../../../formal/accordion/setups.ts";

test(
  "the playground models a disableCollapse accordion beside the collapsible one, so a page replay can reach the request acceptsTheRequest cancels",
  { tags: ["rule:restated-model-tied"] },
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

test(
  "accordionStartOf refuses a setup whose number of items is not the three controls the accordion model has, naming the model",
  { tags: ["rule:restated-model-tied"] },
  () => {
    for (const items of [
      modelledAccordion.items.slice(0, 2),
      [...modelledAccordion.items, ...modelledAccordion.items.slice(0, 1)],
    ]) {
      expect(() => accordionStartOf({ ...modelledAccordion, items })).toThrow(accordionModel);
    }
  },
);
