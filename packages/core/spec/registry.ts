import type { FunctionSpec, GapItem, LookSpec, OneOf } from "#/spec/format.ts";
import type { Section } from "#/spec/gaps.ts";
import { boxSpec } from "#/spec/Box.ts";
import { buttonSpec } from "#/spec/Button.ts";
import { centerSpec } from "#/spec/Center.ts";
import { accordionSpec } from "#/spec/Accordion.ts";
import { closeButtonSpec } from "#/spec/CloseButton.ts";
import { collapseSpec } from "#/spec/Collapse.ts";
import { colorSchemeScriptSpec } from "#/spec/ColorSchemeScript.ts";
import { containerSpec } from "#/spec/Container.ts";
import { directionProviderSpec } from "#/spec/DirectionProvider.ts";
import { flexSpec } from "#/spec/Flex.ts";
import { focusTrapSpec } from "#/spec/FocusTrap.ts";
import { gridSpec } from "#/spec/Grid.ts";
import { inputSpec } from "#/spec/Input.ts";
import { groupSpec } from "#/spec/Group.ts";
import { loaderSpec } from "#/spec/Loader.ts";
import { portalSpec } from "#/spec/Portal.ts";
import { overlaySpec } from "#/spec/Overlay.ts";
import { simpleGridSpec } from "#/spec/SimpleGrid.ts";
import { spaceSpec } from "#/spec/Space.ts";
import { stackSpec } from "#/spec/Stack.ts";
import { foundationsSpec } from "#/spec/foundations.ts";
import { buttonLook } from "#/spec/look/Button.ts";
import { accordionLook } from "#/spec/look/Accordion.ts";
import { closeButtonLook } from "#/spec/look/CloseButton.ts";
import { collapseLook } from "#/spec/look/Collapse.ts";
import { foundationsLook } from "#/spec/look/foundations.ts";
import { inputLook } from "#/spec/look/Input.ts";
import { loaderLook } from "#/spec/look/Loader.ts";
import { modalLook } from "#/spec/look/Modal.ts";
import { overlayLook } from "#/spec/look/Overlay.ts";
import { tabsLook } from "#/spec/look/Tabs.ts";
import { textInputLook } from "#/spec/look/TextInput.ts";
import { unstyledButtonLook } from "#/spec/look/UnstyledButton.ts";
import { modalSpec } from "#/spec/Modal.ts";
import { osechiProviderSpec } from "#/spec/OsechiProvider.ts";
import { tabsSpec } from "#/spec/Tabs.ts";
import { textInputSpec } from "#/spec/TextInput.ts";
import { unstyledButtonSpec } from "#/spec/UnstyledButton.ts";

export type Slot<D> = OneOf<
  { readonly written: D; readonly completedBy?: GapItem } | { readonly writtenBy: GapItem }
>;

export type Registered = OneOf<
  | { readonly function: Slot<FunctionSpec>; readonly look: Slot<LookSpec> | "draws none" }
  | { readonly coveredBy: Section }
>;

export type Named<D> = readonly (readonly [section: string, document: D])[];

export const registry = {
  foundations: { function: { written: foundationsSpec }, look: { written: foundationsLook } },
  Accordion: { function: { written: accordionSpec }, look: { written: accordionLook } },
  AccordionChevron: { coveredBy: "Accordion" },
  AccordionControl: { coveredBy: "Accordion" },
  AccordionItem: { coveredBy: "Accordion" },
  AccordionPanel: { coveredBy: "Accordion" },
  Box: { function: { written: boxSpec }, look: "draws none" },
  Button: { function: { written: buttonSpec }, look: { written: buttonLook } },
  ButtonGroup: { coveredBy: "Button" },
  ButtonGroupSection: { coveredBy: "Button" },
  Center: { function: { written: centerSpec }, look: "draws none" },
  CloseButton: { function: { written: closeButtonSpec }, look: { written: closeButtonLook } },
  Collapse: { function: { written: collapseSpec }, look: { written: collapseLook } },
  ColorSchemeScript: {
    function: { written: colorSchemeScriptSpec },
    look: "draws none",
  },
  Container: { function: { written: containerSpec }, look: "draws none" },
  DirectionProvider: { function: { written: directionProviderSpec }, look: "draws none" },
  Flex: { function: { written: flexSpec }, look: "draws none" },
  FocusTrap: { function: { written: focusTrapSpec }, look: "draws none" },
  Grid: { function: { written: gridSpec }, look: "draws none" },
  GridCol: { coveredBy: "Grid" },
  Group: { function: { written: groupSpec }, look: "draws none" },
  Input: { function: { written: inputSpec }, look: { written: inputLook } },
  InputBase: { coveredBy: "TextInput" },
  InputClearButton: { coveredBy: "Input" },
  InputDescription: { coveredBy: "Input" },
  InputError: { coveredBy: "Input" },
  InputLabel: { coveredBy: "Input" },
  InputPlaceholder: { coveredBy: "Input" },
  InputSuccess: { coveredBy: "Input" },
  InputWrapper: { coveredBy: "Input" },
  Loader: { function: { written: loaderSpec }, look: { written: loaderLook } },
  ModalBody: { coveredBy: "Modal" },
  ModalCloseButton: { coveredBy: "Modal" },
  ModalContent: { coveredBy: "Modal" },
  ModalHeader: { coveredBy: "Modal" },
  ModalOverlay: { coveredBy: "Modal" },
  ModalRoot: { coveredBy: "Modal" },
  ModalStack: { coveredBy: "Modal" },
  ModalTitle: { coveredBy: "Modal" },
  OptionalPortal: { coveredBy: "Portal" },
  Portal: { function: { written: portalSpec }, look: "draws none" },
  Overlay: { function: { written: overlaySpec }, look: { written: overlayLook } },
  Modal: {
    function: { written: modalSpec, completedBy: "step 13" },
    look: { written: modalLook, completedBy: "step 13" },
  },
  SimpleGrid: { function: { written: simpleGridSpec }, look: "draws none" },
  OsechiProvider: {
    function: { written: osechiProviderSpec, completedBy: "step 14" },
    look: "draws none",
  },
  Space: { function: { written: spaceSpec }, look: "draws none" },
  Stack: { function: { written: stackSpec }, look: "draws none" },
  Tabs: { function: { written: tabsSpec }, look: { written: tabsLook } },
  TabsIndicator: { coveredBy: "Tabs" },
  TabsList: { coveredBy: "Tabs" },
  TabsPanel: { coveredBy: "Tabs" },
  TabsTab: { coveredBy: "Tabs" },
  TextInput: {
    function: { written: textInputSpec },
    look: { written: textInputLook },
  },
  Transition: { coveredBy: "foundations" },
  UnstyledButton: {
    function: { written: unstyledButtonSpec },
    look: { written: unstyledButtonLook },
  },
} as const satisfies Record<Section, Registered>;

const sections: Named<Registered> = Object.entries(registry);

export const functionSpecs: Named<FunctionSpec> = sections.flatMap(([section, registered]) =>
  registered.function !== undefined && registered.function.written !== undefined
    ? [[section, registered.function.written] as const]
    : [],
);

export const lookSpecs: Named<LookSpec> = sections.flatMap(([section, registered]) =>
  typeof registered.look === "object" && registered.look.written !== undefined
    ? [[section, registered.look.written] as const]
    : [],
);
