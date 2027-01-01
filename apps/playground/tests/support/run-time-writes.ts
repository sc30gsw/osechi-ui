import { join } from "node:path";
import type { Page } from "playwright";
import {
  behaviourSdkHiddenRule,
  LIBRARY_CLASS_PREFIX,
} from "../../../../packages/core/build-pipeline.ts";
import { stableClassPrefix } from "../../../../packages/core/src/stable-class.ts";
import { baseKey, stylePropClass } from "../../../../packages/core/src/style-prop-table.ts";
import {
  inALayerOrSetsMoreThanCustomProperties,
  outsideTheSdkLayer,
  pageStyleRules,
  stylesAddedToThePage,
} from "#/tests/support/page-styles.ts";
import { displayedByTheApp, tabsRegion } from "#/tests/support/tabs.ts";

const sdkHiddenRule = behaviourSdkHiddenRule(
  join(import.meta.dirname, "../../../../packages/core"),
);
const classOfTheLibraryOrTheApp = `^(?:${LIBRARY_CLASS_PREFIX}|${stableClassPrefix}|${displayedByTheApp.class}$)`;

type RunTimeWrites = {
  rulesTheSdkAddedOutsideItsLayer: string[];
  libraryRulesInALayerOrSettingMoreThanCustomProperties: string[];
  importantRulesOutsideTheSdkLayer: string[];
  theSdkAddedTheHiddenRuleTheBuildReadsFromIt: boolean;
  styleAttributesOnTheTabsParts: string[];
  styleAttributeOnTheHtmlElement: string;
  inertElementsButSlidesClosedPanelsAndHiddenActions: number;
  tabsPartsThatCarryAClassNeitherTheLibraryNorTheAppGave: number;
};

const measuredProperties = ["left", "right", "top", "bottom", "width", "height"].map(
  (side) => `--active-tab-${side}`,
);
const measureOfTheSelectedTab = "the SDK's measure of the selected tab: ";
const theSdksMeasureOfTheSelectedTab = `${measureOfTheSelectedTab}${measuredProperties.join(",")}`;

export const writesOfTheLibraryAndTheAppAlone: RunTimeWrites = {
  rulesTheSdkAddedOutsideItsLayer: [],
  libraryRulesInALayerOrSettingMoreThanCustomProperties: [],
  importantRulesOutsideTheSdkLayer: [],
  theSdkAddedTheHiddenRuleTheBuildReadsFromIt: true,
  styleAttributesOnTheTabsParts: [
    "",
    `--${stylePropClass("display", baseKey)}:flex`,
    displayedByTheApp.style,
  ].sort(),
  styleAttributeOnTheHtmlElement: "",
  inertElementsButSlidesClosedPanelsAndHiddenActions: 0,
  tabsPartsThatCarryAClassNeitherTheLibraryNorTheAppGave: 0,
};

export const writesOnceTheSdkHasMeasured: RunTimeWrites = {
  ...writesOfTheLibraryAndTheAppAlone,
  styleAttributesOnTheTabsParts: [
    ...writesOfTheLibraryAndTheAppAlone.styleAttributesOnTheTabsParts,
    theSdksMeasureOfTheSelectedTab,
  ].sort(),
};

export async function runTimeWrites(page: Page): Promise<RunTimeWrites> {
  const rules = await pageStyleRules(page);
  const added = await stylesAddedToThePage(page);
  const written = await page.evaluate(
    ([region, ownClass, measure]) => {
      const parts = [...document.querySelectorAll(`${region} [data-slot]`)];
      const ours = new RegExp(ownClass);
      return {
        partStyles: [
          ...new Set(
            parts.map((part) => {
              const measured =
                part.getAttribute("role") === "presentation" && part instanceof HTMLElement
                  ? [...part.style].join(",")
                  : "";
              return measured === "" ? (part.getAttribute("style") ?? "") : `${measure}${measured}`;
            }),
          ),
        ].sort(),
        htmlStyle: document.documentElement.getAttribute("style") ?? "",
        inert: document.querySelectorAll(
          '[inert]:not([data-slot="carousel-item"], [data-testid$="collapse-panel"], .osechi-ExpandingStatusDetails-root, .osechi-SwipeActionsActions-root:not([data-shown]))',
        ).length,
        foreign: parts.filter((part) => [...part.classList].some((name) => !ours.test(name)))
          .length,
      };
    },
    [tabsRegion, classOfTheLibraryOrTheApp, measureOfTheSelectedTab] as const,
  );
  return {
    rulesTheSdkAddedOutsideItsLayer: rules
      .filter((rule) => rule.addedAtRunTime && outsideTheSdkLayer(rule))
      .map(({ text }) => text),
    libraryRulesInALayerOrSettingMoreThanCustomProperties: rules
      .filter((rule) => rule.fromTheLibrary && inALayerOrSetsMoreThanCustomProperties(rule))
      .map(({ text }) => text),
    importantRulesOutsideTheSdkLayer: rules
      .filter((rule) => rule.important.length > 0 && outsideTheSdkLayer(rule))
      .map(({ text }) => text),
    theSdkAddedTheHiddenRuleTheBuildReadsFromIt: added.includes(sdkHiddenRule),
    styleAttributesOnTheTabsParts: written.partStyles,
    styleAttributeOnTheHtmlElement: written.htmlStyle,
    inertElementsButSlidesClosedPanelsAndHiddenActions: written.inert,
    tabsPartsThatCarryAClassNeitherTheLibraryNorTheAppGave: written.foreign,
  };
}
