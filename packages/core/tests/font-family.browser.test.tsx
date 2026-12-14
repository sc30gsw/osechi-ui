import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { afterAll, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import type { StylesApiProps } from "#/src/parts.ts";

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

const host = document.createElement("div");
host.style.fontFamily = appFont;
document.body.append(host);
const dispose = render(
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
      <Modal data-testid="Modal" label="Dialog" opened={false} onClose={() => undefined}>
        Body
      </Modal>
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
    </>
  ),
  host,
);
flush();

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

type Styled = {
  [Name in keyof typeof Library]: (typeof Library)[Name] extends (props: infer Props) => unknown
    ? keyof StylesApiProps<object> extends keyof Props
      ? Name
      : never
    : never;
}[keyof typeof Library];

const reads: {
  [Name in keyof typeof Library as Name extends Styled ? Name : never]: Read[];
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
    ["body", theApps, () => inside("Modal", "header + div")],
  ],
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

test.each(
  Object.entries(reads).flatMap(([name, parts]) =>
    parts.map(([part, font, of]): [string, string, Read[1], Read[2]] => [name, part, font, of]),
  ),
)(
  "under an app's font, the %s's %s computes %s: what shows the library's own text or is a native control takes the token, and what holds the app's content keeps the app's",
  { tags: ["rule:library-text-takes-osechi-font-family"] },
  (_, __, font, of) => {
    const element = of();
    const token = fontAs("var(--osechi-font-family)");
    const app = fontAs(appFont);

    expect(token).not.toBe(app);
    expect(element).not.toBeNull();
    expect(getComputedStyle(element ?? host).fontFamily).toBe(font === theToken ? token : app);
  },
);
