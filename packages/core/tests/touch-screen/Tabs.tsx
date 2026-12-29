import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Tabs } = library;

export const tabsTouch: TouchCases = Object.fromEntries(
  (["default", "outline", "pills", "inset", "pill-compact", "contained", "enclosed"] as const).map(
    (variant) => [
      `${variant} Tabs.Tab that is not selected`,
      {
        view: () => (
          <Tabs variant={variant}>
            <Tabs.List aria-label="Mail">
              <Tabs.Tab value="one">One</Tabs.Tab>
            </Tabs.List>
          </Tabs>
        ),
      },
    ],
  ),
);
