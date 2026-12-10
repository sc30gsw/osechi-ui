import type { TabsListProps, TabsProps, TabsTabProps } from "@osechi/core";

export const tabsLooksSection = "Tabs looks";

export const tabsLooksValues = {
  href: "#tabs-looks",
  color: "yellow",
  radius: "md",
  tabColor: "red",
  justify: "center",
} as const satisfies {
  href: string;
  color: TabsProps["color"];
  radius: TabsProps["radius"];
  tabColor: TabsTabProps["color"];
  justify: TabsListProps["justify"];
};

export type TabsLookSetup = {
  readonly list: string;
  readonly root: TabsProps;
  readonly listProps?: TabsListProps;
  readonly firstTab?: Pick<TabsTabProps, "color">;
};

export const tabsLooksNames = {
  link: "Tabs looks",
  first: "First",
  second: "Second",
  third: "Third",
  left: "Before",
  right: "After",
};

export const tabsLooks: readonly TabsLookSetup[] = [
  { list: "Default variant", root: { variant: "default" } },
  { list: "Outline variant", root: { variant: "outline", radius: tabsLooksValues.radius } },
  { list: "Pills variant", root: { variant: "pills" } },
  { list: "Pills in yellow", root: { variant: "pills", color: tabsLooksValues.color } },
  {
    list: "Pills in yellow with white text",
    root: { variant: "pills", color: tabsLooksValues.color, autoContrast: false },
  },
  { list: "Inverted", root: { inverted: true } },
  { list: "Vertical on the left", root: { orientation: "vertical", placement: "left" } },
  { list: "Vertical on the right", root: { orientation: "vertical", placement: "right" } },
  {
    list: "Vertical outline on the right",
    root: { variant: "outline", orientation: "vertical", placement: "right" },
  },
  { list: "Grown", root: {}, listProps: { grow: true } },
  { list: "Centred", root: {}, listProps: { justify: tabsLooksValues.justify } },
  { list: "A tab in red", root: {}, firstTab: { color: tabsLooksValues.tabColor } },
  { list: "Hidden by display none", root: { keepMountedMode: "display-none" } },
];

export function lookOf(list: string): TabsLookSetup {
  const found = tabsLooks.find((setup) => setup.list === list);
  if (found === undefined) throw new Error(`no Tabs look is named ${list}`);
  return found;
}

export function lookPanelOf(list: string, tab: string): string {
  return `${tab} panel of ${list}`;
}
