import { Demo as Accordion } from "#/scenes/Accordion.tsx";
import { Demo as AccordionChevron } from "#/scenes/AccordionChevron.tsx";
import { Demo as AccordionControl } from "#/scenes/AccordionControl.tsx";
import { Demo as AccordionItem } from "#/scenes/AccordionItem.tsx";
import { Demo as AccordionPanel } from "#/scenes/AccordionPanel.tsx";
import { Demo as Collapse } from "#/scenes/Collapse.tsx";
import { Demo as DirectionProvider } from "#/scenes/DirectionProvider.tsx";
import { Demo as FocusTrap } from "#/scenes/FocusTrap.tsx";
import { Demo as Flex } from "#/scenes/Flex.tsx";
import { Demo as Grid } from "#/scenes/Grid.tsx";
import { Demo as GridCol } from "#/scenes/GridCol.tsx";
import { Demo as Group } from "#/scenes/Group.tsx";
import { Demo as Modal } from "#/scenes/Modal.tsx";
import { Demo as ModalBody } from "#/scenes/ModalBody.tsx";
import { Demo as ModalCloseButton } from "#/scenes/ModalCloseButton.tsx";
import { Demo as ModalContent } from "#/scenes/ModalContent.tsx";
import { Demo as ModalHeader } from "#/scenes/ModalHeader.tsx";
import { Demo as ModalOverlay } from "#/scenes/ModalOverlay.tsx";
import { Demo as ModalRoot } from "#/scenes/ModalRoot.tsx";
import { Demo as ModalStack } from "#/scenes/ModalStack.tsx";
import { Demo as ModalTitle } from "#/scenes/ModalTitle.tsx";
import { Demo as OptionalPortal } from "#/scenes/OptionalPortal.tsx";
import { Demo as Portal } from "#/scenes/Portal.tsx";
import { Demo as Overlay } from "#/scenes/Overlay.tsx";
import { Demo as SimpleGrid } from "#/scenes/SimpleGrid.tsx";
import { Demo as OsechiProvider } from "#/scenes/OsechiProvider.tsx";
import { Demo as Stack } from "#/scenes/Stack.tsx";
import { Demo as Tabs } from "#/scenes/Tabs.tsx";
import { Demo as TabsIndicator } from "#/scenes/TabsIndicator.tsx";
import { Demo as TabsList } from "#/scenes/TabsList.tsx";
import { Demo as TabsPanel } from "#/scenes/TabsPanel.tsx";
import { Demo as TabsTab } from "#/scenes/TabsTab.tsx";
import { Demo as Transition } from "#/scenes/Transition.tsx";
import type { Renders } from "#/src/spec.ts";

/** The scene each component with a module in `apps/configurator/scenes` is shown in, by its export name. */
export const sceneRenders: Readonly<Record<string, Renders>> = {
  Accordion,
  AccordionChevron,
  AccordionControl,
  AccordionItem,
  AccordionPanel,
  Collapse,
  DirectionProvider,
  Flex,
  FocusTrap,
  Grid,
  GridCol,
  Group,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalHeader,
  ModalOverlay,
  ModalRoot,
  ModalStack,
  ModalTitle,
  OptionalPortal,
  Portal,
  Overlay,
  SimpleGrid,
  OsechiProvider,
  Stack,
  Tabs,
  TabsIndicator,
  TabsList,
  TabsPanel,
  TabsTab,
  Transition,
};
