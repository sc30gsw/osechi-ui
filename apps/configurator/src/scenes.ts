import { Demo as Grid } from "#/scenes/Grid.tsx";
import { Demo as GridCol } from "#/scenes/GridCol.tsx";
import { Demo as Modal } from "#/scenes/Modal.tsx";
import { Demo as SolixProvider } from "#/scenes/SolixProvider.tsx";
import { Demo as Tabs } from "#/scenes/Tabs.tsx";
import { Demo as TabsList } from "#/scenes/TabsList.tsx";
import { Demo as TabsPanel } from "#/scenes/TabsPanel.tsx";
import { Demo as TabsTab } from "#/scenes/TabsTab.tsx";
import { Demo as TextInput } from "#/scenes/TextInput.tsx";
import type { Renders } from "#/src/spec.ts";

/**
 * The scene each compound or stateful component is shown in, by its export name: a part inside
 * its carrier, a modal behind the button that opens it, a provider around content of its own.
 */
export const sceneRenders: Readonly<Record<string, Renders>> = {
  Grid,
  GridCol,
  Modal,
  SolixProvider,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  TextInput,
};
