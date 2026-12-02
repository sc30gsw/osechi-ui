import { Demo as Grid } from "#/scenes/Grid.tsx";
import { Demo as GridCol } from "#/scenes/GridCol.tsx";
import { Demo as Modal } from "#/scenes/Modal.tsx";
import { Demo as SolixProvider } from "#/scenes/SolixProvider.tsx";
import { Demo as Tabs } from "#/scenes/Tabs.tsx";
import { Demo as TabsList } from "#/scenes/TabsList.tsx";
import { Demo as TabsPanel } from "#/scenes/TabsPanel.tsx";
import { Demo as TabsTab } from "#/scenes/TabsTab.tsx";
import type { Renders } from "#/src/spec.ts";

/** The scene each part, compound or stateful component is shown in, by its export name. */
export const sceneRenders: Readonly<Record<string, Renders>> = {
  Grid,
  GridCol,
  Modal,
  SolixProvider,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
};
