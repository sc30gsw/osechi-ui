import type { TabsListProps, TabsProps, TabsTabProps } from "@osechi/core";

export const tabsLooksSection = "Tabs looks";

export const tabsLooksValues = {
  href: "#tabs-looks",
  color: "yellow",
  radius: "md",
  tabColor: "red",
  pillTabColor: "green",
  justify: "center",
} as const satisfies {
  href: string;
  color: TabsProps["color"];
  radius: TabsProps["radius"];
  tabColor: TabsTabProps["color"];
  pillTabColor: TabsTabProps["color"];
  justify: TabsListProps["justify"];
};

type TabsLookSetup = {
  readonly list: string;
  readonly root: TabsProps;
  readonly listProps?: TabsListProps;
  readonly firstTab?: Pick<TabsTabProps, "color" | "variant">;
  readonly thirdTab?:
    | Pick<TabsTabProps, "tabindex" | "ml">
    | Pick<TabsTabProps<"a">, "component" | "href">;
};

export const tabsLooksNames = {
  link: "Tabs looks",
  first: "First",
  second: "Second",
  third: "Third",
  left: "Before",
  right: "After",
};

export const grownList = "Grown";
export const ownVariantList = "A pill tab among line tabs";
export const pillsList = "Pills variant";
export const unstyledList = "Unstyled pills";
export const linkTabList = "A third tab that is a link";
export const endTabList = "A third tab at the end";
export const ownTabStopList = "A third tab with its own tab stop";

export const tabsLooks: readonly TabsLookSetup[] = [
  { list: linkTabList, root: {}, thirdTab: { component: "a", href: "#tabs-link" } },
  { list: "Default variant", root: { variant: "default" } },
  { list: "Outline variant", root: { variant: "outline", radius: tabsLooksValues.radius } },
  { list: pillsList, root: { variant: "pills" } },
  { list: "Inset variant", root: { variant: "inset" } },
  { list: "Pill-compact variant", root: { variant: "pill-compact" } },
  { list: "Contained variant", root: { variant: "contained" } },
  { list: "Enclosed variant", root: { variant: "enclosed" } },
  {
    list: "Vertical enclosed on the right",
    root: { variant: "enclosed", orientation: "vertical", placement: "right" },
  },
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
  { list: grownList, root: {}, listProps: { grow: true } },
  { list: "Centred", root: {}, listProps: { justify: tabsLooksValues.justify } },
  { list: "A tab in red", root: {}, firstTab: { color: tabsLooksValues.tabColor } },
  {
    list: "Pills in yellow with a tab in green",
    root: { variant: "pills", color: tabsLooksValues.color },
    firstTab: { color: tabsLooksValues.pillTabColor },
  },
  { list: ownVariantList, root: {}, firstTab: { variant: "pills" } },
  { list: endTabList, root: {}, thirdTab: { ml: "auto" } },
  { list: ownTabStopList, root: {}, thirdTab: { tabindex: 0 } },
  { list: unstyledList, root: { variant: "pills", unstyled: true } },
  { list: "Hidden by display none", root: { keepMountedMode: "display-none" } },
];

export function lookPanelOf(list: string, tab: string): string {
  return `${tab} panel of ${list}`;
}
