import {
  Accordion,
  Badge,
  Button,
  Checkbox,
  createTheme,
  HeadlessOsechiProvider,
  Stack,
  Switch,
  Tabs,
  TextInput,
} from "@osechi/core";
import { createSignal, For, Match, Switch as Choose } from "solid-js";
import {
  type HeadlessLook,
  headlessLooks,
  headlessPanelId,
  headlessSectionId,
  headlessTabs,
} from "#/src/sections/headless-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

const ownTheme = createTheme({
  components: {
    Button: Button.extend({
      styles: {
        root: {
          padding: "0.5rem 1rem",
          color: "white",
          background: "seagreen",
          border: "3px solid black",
        },
      },
    }),
    Badge: Badge.extend({
      styles: { root: { padding: "0.25rem", border: "2px dashed seagreen" } },
    }),
    TextInput: TextInput.extend({
      styles: { input: { padding: "0.5rem", border: "3px solid seagreen" } },
    }),
    TabsTab: Tabs.Tab.extend({
      styles: { root: { padding: "0.5rem", border: "2px solid seagreen" } },
    }),
  },
});

function Parts() {
  return (
    <>
      <Button size="lg" color="red">
        Save
      </Button>
      <Badge size="xl">New</Badge>
      <TextInput label="Name" description="As on the card" placeholder="Hanako" />
      <Checkbox label="Remember me" defaultChecked />
      <Switch label="Send mail" />
      <Tabs defaultValue="opened">
        <Tabs.List>
          <Tabs.Tab value="opened">{headlessTabs.opened.name}</Tabs.Tab>
          <Tabs.Tab value="other">{headlessTabs.other.name}</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="opened">{headlessTabs.opened.panel}</Tabs.Panel>
        <Tabs.Panel value="other">{headlessTabs.other.panel}</Tabs.Panel>
      </Tabs>
      <Accordion defaultValue="one">
        <Accordion.Item value="one">
          <Accordion.Control>Question</Accordion.Control>
          <Accordion.Panel>Answer</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </>
  );
}

export function HeadlessSection() {
  const [look, setLook] = createSignal<HeadlessLook>("library");
  return (
    <section id={headlessSectionId} aria-label="Headless">
      <h2>Headless</h2>
      <Stack>
        <div>
          <For each={Object.keys(headlessLooks) as HeadlessLook[]}>
            {(name) => (
              <button
                type="button"
                aria-pressed={look() === name ? "true" : "false"}
                onClick={() => setLook(name)}
              >
                {headlessLooks[name]}
              </button>
            )}
          </For>
        </div>
        <div data-testid={headlessPanelId}>
          <Choose>
            <Match when={look() === "library"}>
              <Parts />
            </Match>
            <Match when={look() === "none"}>
              <HeadlessOsechiProvider>
                <Parts />
              </HeadlessOsechiProvider>
            </Match>
            <Match when={look() === "own"}>
              <HeadlessOsechiProvider theme={ownTheme}>
                <Parts />
              </HeadlessOsechiProvider>
            </Match>
          </Choose>
        </div>
      </Stack>
    </section>
  );
}

placeOnPage(HeadlessSection, 516);
