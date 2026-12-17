import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";

const {
  Accordion,
  Box,
  Button,
  Center,
  CloseButton,
  Collapse,
  Container,
  Flex,
  Grid,
  Group,
  Input,
  InputBase,
  Loader,
  Modal,
  Overlay,
  SimpleGrid,
  Space,
  Stack,
  Tabs,
  TextInput,
  UnstyledButton,
} = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const appFont = "Palatino, serif";
const rootFont = "Georgia, serif";

const host = document.createElement("div");
host.style.fontFamily = appFont;
document.body.append(host);
let dispose = () => {};

const throughTheRoot = { ff: "monospace", styles: { root: { "--osechi-font-family": rootFont } } };

beforeAll(() => {
  const gate = openSolidDiagnosticsGate();
  dispose = render(
    () => (
      <>
        <Button data-testid="Button">Save</Button>
        <Button.Group data-testid="Button.Group">
          <Button.GroupSection data-testid="Button.GroupSection">Section</Button.GroupSection>
        </Button.Group>
        <CloseButton data-testid="CloseButton" aria-label="Close" />
        <Input data-testid="Input" aria-label="Mail" />
        <InputBase data-testid="InputBase" label="Street" />
        <TextInput data-testid="TextInput" label="Name" />
        <Input.Wrapper data-testid="Input.Wrapper" label="Wrapped" description="Hint">
          <Input aria-label="Wrapped" />
        </Input.Wrapper>
        <Input.ClearButton data-testid="Input.ClearButton" aria-label="Clear" />
        <Input.Label data-testid="Input.Label">Label</Input.Label>
        <Input.Description data-testid="Input.Description">Hint</Input.Description>
        <Input.Error data-testid="Input.Error">Wrong</Input.Error>
        <Input.Success data-testid="Input.Success">Fine</Input.Success>
        <Input.Placeholder data-testid="Input.Placeholder">Pick one</Input.Placeholder>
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
        <Accordion data-testid="Accordion">
          <Accordion.Item data-testid="Accordion.Item" value="first">
            <Accordion.Control data-testid="Accordion.Control">Shipping</Accordion.Control>
            <Accordion.Panel data-testid="Accordion.Panel">Panel</Accordion.Panel>
          </Accordion.Item>
        </Accordion>
        <Modal
          data-testid="Modal"
          label="Dialog"
          opened={false}
          keepMounted
          onClose={() => undefined}
        >
          Body
        </Modal>
        <Modal.Root data-testid="Modal.Root" opened={false} keepMounted onClose={() => undefined}>
          <Modal.Overlay data-testid="Modal.Overlay" />
          <Modal.Content data-testid="Modal.Content">
            <Modal.Header data-testid="Modal.Header">
              <Modal.Title data-testid="Modal.Title">Dialog</Modal.Title>
              <Modal.CloseButton data-testid="Modal.CloseButton" />
            </Modal.Header>
            <Modal.Body data-testid="Modal.Body">Body</Modal.Body>
          </Modal.Content>
        </Modal.Root>
        <UnstyledButton data-testid="UnstyledButton">Plain</UnstyledButton>
        <Box data-testid="Box">Box</Box>
        <Center data-testid="Center">Center</Center>
        <Container data-testid="Container">Container</Container>
        <Flex data-testid="Flex">Flex</Flex>
        <Grid data-testid="Grid">
          <Grid.Col data-testid="Grid.Col">Column</Grid.Col>
        </Grid>
        <Group data-testid="Group">Group</Group>
        <SimpleGrid data-testid="SimpleGrid">Cell</SimpleGrid>
        <Space data-testid="Space" />
        <Stack data-testid="Stack">Stack</Stack>
        <Collapse data-testid="Collapse" expanded>
          Content
        </Collapse>
        <Loader data-testid="Loader" />
        <Overlay data-testid="Overlay">Overlay</Overlay>
        <div data-case="TextInput">
          <TextInput {...throughTheRoot} label="Name" />
        </div>
        <div data-case="Tabs">
          <Tabs {...throughTheRoot} defaultValue="first">
            <Tabs.List>
              <Tabs.Tab value="first">First</Tabs.Tab>
            </Tabs.List>
          </Tabs>
        </div>
        <div data-case="Accordion">
          <Accordion {...throughTheRoot}>
            <Accordion.Item value="first">
              <Accordion.Control>Shipping</Accordion.Control>
            </Accordion.Item>
          </Accordion>
        </div>
        <div data-case="Button.Group">
          <Button.Group {...throughTheRoot}>
            <Button.GroupSection data-read="section">Section</Button.GroupSection>
            <Button data-read="button">Save</Button>
          </Button.Group>
        </div>
        <div data-case="Modal">
          <Modal
            {...throughTheRoot}
            label="Dialog"
            opened={false}
            keepMounted
            onClose={() => undefined}
          >
            Body
          </Modal>
        </div>
      </>
    ),
    host,
  );
  flush();
  expect(gate.finishDescribed()).toEqual([]);
  expect(fontAs("var(--osechi-font-family)")).not.toBe(fontAs(appFont));
  expect(fontAs(rootFont)).not.toBe(fontAs("var(--osechi-font-family)"));
});

afterAll(() => {
  dispose();
  host.remove();
  stylesheet.remove();
});

const byTestId = (id: string) => host.querySelector(`[data-testid="${id}"]`);
const inside = (id: string, selector: string) => byTestId(id)?.querySelector(selector) ?? null;

const theToken = "the --osechi-font-family token";
const theApps = "the app's font";

type Read = [part: string, font: typeof theToken | typeof theApps, of: () => Element | null];

const reads: {
  [Name in keyof typeof Library as Name extends ComponentName ? Name : never]: Read[];
} = {
  Accordion: [["root", theApps, () => byTestId("Accordion")]],
  AccordionChevron: [],
  AccordionControl: [["root", theToken, () => byTestId("Accordion.Control")]],
  AccordionItem: [["root", theApps, () => byTestId("Accordion.Item")]],
  AccordionPanel: [["root", theApps, () => byTestId("Accordion.Panel")]],
  Box: [["root", theApps, () => byTestId("Box")]],
  Button: [["root", theToken, () => byTestId("Button")]],
  ButtonGroup: [["root", theApps, () => byTestId("Button.Group")]],
  ButtonGroupSection: [["root", theToken, () => byTestId("Button.GroupSection")]],
  Center: [["root", theApps, () => byTestId("Center")]],
  CloseButton: [["root", theToken, () => byTestId("CloseButton")]],
  Collapse: [["root", theApps, () => byTestId("Collapse")]],
  Container: [["root", theApps, () => byTestId("Container")]],
  Flex: [["root", theApps, () => byTestId("Flex")]],
  Grid: [["root", theApps, () => byTestId("Grid")]],
  GridCol: [["root", theApps, () => byTestId("Grid.Col")]],
  Group: [["root", theApps, () => byTestId("Group")]],
  Input: [
    ["control", theToken, () => byTestId("Input")],
    ["root", theApps, () => byTestId("Input")?.parentElement ?? null],
  ],
  InputBase: [
    ["control", theToken, () => byTestId("InputBase")],
    [
      "label",
      theToken,
      () => byTestId("InputBase")?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
  InputClearButton: [["root", theToken, () => byTestId("Input.ClearButton")]],
  InputDescription: [["root", theToken, () => byTestId("Input.Description")]],
  InputError: [["root", theToken, () => byTestId("Input.Error")]],
  InputLabel: [["root", theToken, () => byTestId("Input.Label")]],
  InputPlaceholder: [["root", theToken, () => byTestId("Input.Placeholder")]],
  InputSuccess: [["root", theToken, () => byTestId("Input.Success")]],
  InputWrapper: [["root", theApps, () => byTestId("Input.Wrapper")]],
  Loader: [["root", theApps, () => byTestId("Loader")]],
  Modal: [
    ["root", theApps, () => byTestId("Modal")],
    ["heading", theToken, () => inside("Modal", "h2")],
    ["close button", theToken, () => inside("Modal", "button")],
    ["content", theApps, () => inside("Modal", "header + div")],
  ],
  ModalBody: [["root", theApps, () => byTestId("Modal.Body")]],
  ModalCloseButton: [["root", theToken, () => byTestId("Modal.CloseButton")]],
  ModalContent: [["root", theApps, () => byTestId("Modal.Content")]],
  ModalHeader: [["root", theToken, () => byTestId("Modal.Header")]],
  ModalOverlay: [["root", theApps, () => byTestId("Modal.Overlay")]],
  ModalRoot: [["root", theApps, () => byTestId("Modal.Root")]],
  ModalTitle: [["root", theToken, () => byTestId("Modal.Title")]],
  Overlay: [["root", theApps, () => byTestId("Overlay")]],
  SimpleGrid: [["root", theApps, () => byTestId("SimpleGrid")]],
  Space: [["root", theApps, () => byTestId("Space")]],
  Stack: [["root", theApps, () => byTestId("Stack")]],
  Tabs: [["root", theApps, () => byTestId("Tabs")]],
  TabsIndicator: [],
  TabsList: [["root", theApps, () => byTestId("Tabs.List")]],
  TabsPanel: [["root", theApps, () => byTestId("Tabs.Panel")]],
  TabsTab: [["root", theToken, () => byTestId("Tabs.Tab")]],
  TextInput: [
    ["control", theToken, () => byTestId("TextInput")],
    [
      "label",
      theToken,
      () => byTestId("TextInput")?.closest("div:has(> label)")?.querySelector("label") ?? null,
    ],
  ],
  UnstyledButton: [["root", theApps, () => byTestId("UnstyledButton")]],
};

function fontAs(written: string): string {
  const probe = document.createElement("span");
  probe.style.fontFamily = written;
  host.append(probe);
  const font = getComputedStyle(probe).fontFamily;
  probe.remove();
  return font;
}

function computedFont(of: () => Element | null, what: string): string {
  const element = of();
  if (element === null) throw new Error(`${what} did not render.`);
  return getComputedStyle(element).fontFamily;
}

test.each(
  Object.entries(reads).flatMap(([name, parts]) =>
    parts.map(([part, font, of]): [string, string, Read[1], Read[2]] => [name, part, font, of]),
  ),
)(
  "under an app's font, the %s's %s computes %s: what shows the library's own text or is a native control the library styles takes the token, and what holds the app's content, UnstyledButton included, keeps the app's",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  (name, part, font, of) => {
    expect(computedFont(of, `${name}'s ${part}`)).toBe(
      fontAs(font === theToken ? "var(--osechi-font-family)" : appFont),
    );
  },
);

const ofCase = (name: string, selector: string) => () =>
  host.querySelector(`[data-case="${name}"]`)?.querySelector(selector) ?? null;

test.each([
  ["TextInput", "label", ofCase("TextInput", "label")],
  ["TextInput", "field", ofCase("TextInput", "input")],
  ["Tabs", "tab", ofCase("Tabs", "[role=tab]")],
  ["Accordion", "control", ofCase("Accordion", "[data-accordion-control]")],
  ["Button.Group", "section", ofCase("Button.Group", "[data-read=section]")],
  ["Button.Group", "button", ofCase("Button.Group", "[data-read=button]")],
  ["Modal", "heading", ofCase("Modal", "h2")],
  ["Modal", "close button", ofCase("Modal", "button")],
])(
  "--osechi-font-family on the %s's root reaches its %s, where ff on that root does not",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  (name, part, of) => {
    expect(computedFont(ofCase(name, ":scope > *"), `${name}'s root`)).toBe(
      fontAs(throughTheRoot.ff),
    );
    expect(computedFont(of, `${name}'s ${part}`)).toBe(fontAs(rootFont));
  },
);
