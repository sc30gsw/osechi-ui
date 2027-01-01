import {
  Alert,
  Avatar,
  Badge,
  Blockquote,
  Burger,
  Button,
  Checkbox,
  Chip,
  Code,
  Divider,
  Group,
  Highlight,
  IconButton,
  Indicator,
  Loader,
  Mark,
  type OsechiColor,
  Progress,
  Radio,
  Slider,
  Stack,
  Switch,
  Tabs,
  Text,
  ThemeIcon,
} from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { createSignal, For } from "solid-js";
import {
  monochromePanelId,
  monochromePanels,
  monochromeSchemes,
  monochromeSectionId,
  monochromeSwitch,
} from "#/src/sections/monochrome-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

type Painted = { readonly color: OsechiColor | undefined };

const variants = [
  "filled",
  "light",
  "outline",
  "subtle",
  "transparent",
  "white",
  "default",
] as const;

const panels = {
  buttons: (props: Painted) => (
    <Group>
      <For each={variants}>
        {(variant) => (
          <Button variant={variant} color={props.color}>
            {variant}
          </Button>
        )}
      </For>
      <IconButton color={props.color} aria-label="Add">
        +
      </IconButton>
    </Group>
  ),
  controls: (props: Painted) => (
    <Stack>
      <Group>
        <Checkbox label="Checkbox" defaultChecked color={props.color} />
        <Radio label="Radio" defaultChecked color={props.color} />
        <Switch label="Switch" defaultChecked color={props.color} />
        <Chip defaultChecked color={props.color}>
          Chip
        </Chip>
        <Burger opened={false} color={props.color} aria-label="Menu" />
      </Group>
      <Slider defaultValue={40} color={props.color} thumbLabel="Volume" />
    </Stack>
  ),
  signs: (props: Painted) => (
    <Stack>
      <Group>
        <Badge color={props.color}>Badge</Badge>
        <Avatar color={props.color}>OS</Avatar>
        <ThemeIcon color={props.color}>★</ThemeIcon>
        <Indicator color={props.color}>
          <Text>Indicator</Text>
        </Indicator>
        <Code color={props.color}>Code</Code>
        <Text c={props.color}>Text</Text>
        <Text>
          <Mark color={props.color}>Mark</Mark>
        </Text>
        <Highlight highlight="light" color={props.color}>
          Highlight
        </Highlight>
      </Group>
      <Alert title="Alert" color={props.color}>
        The office closes at noon.
      </Alert>
      <Blockquote color={props.color}>Blockquote</Blockquote>
    </Stack>
  ),
  places: (props: Painted) => (
    <Stack>
      <Tabs defaultValue="first" color={props.color}>
        <Tabs.List>
          <Tabs.Tab value="first">Tabs</Tabs.Tab>
          <Tabs.Tab value="second">Second</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Progress value={60} color={props.color} aria-label="Upload" />
      <Divider label="Divider" color={props.color} />
      <Loader color={props.color} />
    </Stack>
  ),
} satisfies Record<keyof typeof monochromePanels, (props: Painted) => JSX.Element>;

const panelNames = Object.keys(panels) as (keyof typeof panels)[];

export function MonochromeSection() {
  const [on, setOn] = createSignal(false);
  const color = () => (on() ? "monochrome" : undefined);
  return (
    <section id={monochromeSectionId} aria-label="Monochrome">
      <h2>Monochrome</h2>
      <Stack>
        <button type="button" onClick={() => setOn((painted) => !painted)}>
          {monochromeSwitch}
        </button>
        <For each={panelNames}>
          {(name) => {
            const Panel = panels[name];
            return (
              <Stack>
                <Text>{monochromePanels[name]}</Text>
                <Group grow align="stretch">
                  <For each={monochromeSchemes}>
                    {(scheme) => (
                      <div
                        data-osechi-color-scheme={scheme}
                        data-testid={monochromePanelId(name, scheme)}
                        style={{
                          padding: "1rem",
                          color: "var(--osechi-color-text)",
                          background: "var(--osechi-color-body)",
                        }}
                      >
                        <Panel color={color()} />
                      </div>
                    )}
                  </For>
                </Group>
              </Stack>
            );
          }}
        </For>
      </Stack>
    </section>
  );
}

placeOnPage(MonochromeSection, 515);
