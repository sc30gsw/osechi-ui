import { Box, Tabs } from "@osechi/core";
import { For } from "solid-js";
import {
  lookPanelOf,
  tabsLooks,
  tabsLooksNames,
  tabsLooksSection,
  tabsLooksValues,
} from "#/src/sections/tabs-looks-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const { first, second, third, left, right } = tabsLooksNames;

export function TabsLooksSection() {
  return (
    <Box component="section" id={tabsLooksValues.href.slice(1)} aria-label={tabsLooksSection}>
      <p>
        <a href={tabsLooksValues.href}>{tabsLooksNames.link}</a>: the default, outline, pills,
        inset, pill-compact, contained and enclosed variants, pills in {tabsLooksValues.color} with
        and without autoContrast, an inverted list, vertical lists on either side, a grown and a
        centred list, a tab in its own colour, one in its own variant, one with its own tab stop,
        one at the end of its list and one that is a link, an unstyled list, tab sections before and
        after a label, and panels kept hidden by display none.
      </p>
      <For each={tabsLooks}>
        {(setup) => (
          <Tabs {...setup.root} defaultValue={first}>
            <Tabs.List {...setup.listProps} aria-label={setup.list}>
              <Tabs.Tab
                {...setup.firstTab}
                value={first}
                leftSection={<span>{left}</span>}
                rightSection={<span>{right}</span>}
              >
                {first}
              </Tabs.Tab>
              <Tabs.Tab value={second}>{second}</Tabs.Tab>
              <Tabs.Tab {...setup.thirdTab} value={third}>
                {third}
              </Tabs.Tab>
            </Tabs.List>
            <For each={[first, second, third]}>
              {(tab) => <Tabs.Panel value={tab}>{lookPanelOf(setup.list, tab)}</Tabs.Panel>}
            </For>
          </Tabs>
        )}
      </For>
    </Box>
  );
}

placeOnPage(TabsLooksSection, 320);
