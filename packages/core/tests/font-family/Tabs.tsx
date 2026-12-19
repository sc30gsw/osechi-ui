import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Tabs } = library;

const reads = {
  Tabs: [["root", theApps, byTestId("Tabs")]],
  TabsIndicator: [],
  TabsList: [["root", theApps, byTestId("Tabs.List")]],
  TabsPanel: [["root", theApps, byTestId("Tabs.Panel")]],
  TabsTab: [["root", theToken, byTestId("Tabs.Tab")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tabsFontFamily: FontFamilySection = {
  markup: () => (
    <Tabs data-testid="Tabs" defaultValue="first">
      <Tabs.List data-testid="Tabs.List">
        <Tabs.Tab data-testid="Tabs.Tab" value="first">
          First
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel data-testid="Tabs.Panel" value="first">
        Panel
      </Tabs.Panel>
    </Tabs>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Tabs",
      markup: (props) => (
        <Tabs {...props} defaultValue="first">
          <Tabs.List>
            <Tabs.Tab value="first">First</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      ),
      parts: [["tab", "[role=tab]"]],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
