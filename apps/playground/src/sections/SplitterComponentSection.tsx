import {
  Button,
  Group,
  Splitter,
  type SplitterApi,
  type SplitterPaneProps,
  type SplitterPaneSize,
  type SplitterProps,
} from "@osechi/core";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const look = { bg: "surface", p: "sm" } as const;
const frame = {
  bd: "1px solid var(--osechi-color-border)",
  style: { "border-radius": "var(--osechi-radius-lg)", overflow: "hidden" },
} as const;

const settings = {
  "Stacked panes": { orientation: "vertical", h: 320 },
  "Thick line": { lineSize: 8 },
  Dots: { handleVariant: "dots" },
  "Red line": { handleColor: "red" },
  "Own icon": { handleIcon: "·" },
  "No thumb": { withHandle: false },
  "First line fixed": {
    getHandleProps: (index) =>
      index === 0 ? { "aria-label": "Fixed line", disabled: true, withHandle: false } : {},
  },
  "From the nearest": { redistribute: "nearest" },
  "From all": { redistribute: "equal" },
  "Wide steps": { step: 5, shiftStep: 20 },
  "No reset": { resetOnDoubleClick: false },
} satisfies Readonly<Record<string, Partial<SplitterProps>>>;

const inPixels = {
  defaultSize: "240px",
  min: "160px",
  max: "50%",
} satisfies SplitterPaneProps;

const ratios = [
  [30, 30, 40],
  [20, 60, 20],
] as const;

export function SplitterComponentSection() {
  const { has, flip } = createToggles<keyof typeof settings>([]);
  const [pixels, setPixels] = createSignal(false);
  const [api, setApi] = createSignal<SplitterApi>();
  const [collapsed, setCollapsed] = createSignal(false);
  const [drag, setDrag] = createSignal("No drag yet");
  const [sizes, setSizes] = createSignal<readonly SplitterPaneSize[]>(ratios[0]);
  const shares = () => sizes().map((size) => Math.round(Number(size)));
  return (
    <section id="splitter-component" aria-label="Splitter component">
      <h2>Splitter component</h2>
      <ToggleButtons names={namesOf(settings)} has={has} flip={flip} />
      <Show when={pixels() ? "pixels" : "shares"} keyed>
        <Splitter
          ref={refOf("Splitter")}
          h={200}
          mt="md"
          {...frame}
          splitterRef={setApi}
          onCollapseChange={(_, isCollapsed) => setCollapsed(isCollapsed)}
          onResizeStart={(line) => setDrag(`Dragging line ${line + 1}`)}
          onResizeEnd={(line) => setDrag(`Line ${line + 1} let go`)}
          {...propsOf(settings, has)}
        >
          <Splitter.Pane
            ref={refOf("SplitterPane")}
            aria-label="Files"
            defaultSize={30}
            min={15}
            max={60}
            collapsible
            collapseThreshold={8}
            {...look}
            {...(pixels() ? inPixels : {})}
          >
            Files
          </Splitter.Pane>
          <Splitter.Pane defaultSize={40} min={20} aria-label="Editor" {...look}>
            Editor
          </Splitter.Pane>
          <Splitter.Pane defaultSize={30} min={10} {...look}>
            Preview
          </Splitter.Pane>
        </Splitter>
      </Show>
      <Group mt="md">
        <Button onClick={() => api()?.toggleCollapse(0)}>
          {collapsed() ? "Show files" : "Hide files"}
        </Button>
        <Button
          aria-pressed={pixels() ? "true" : "false"}
          onClick={() => setPixels((shown) => !shown)}
        >
          Files in pixels
        </Button>
        <Button onClick={() => api()?.setSizes([30, 40, 30])}>First sizes</Button>
        <output>{drag()}</output>
      </Group>
      <Splitter h={160} mt="md" {...frame} sizes={sizes()} onSizeChange={(next) => setSizes(next)}>
        <For each={["Inbox", "Message", "Notes"]}>
          {(name, index) => (
            <Splitter.Pane defaultSize={30} min={10} aria-label={name} {...look}>
              {name} {shares()[index()]}%
            </Splitter.Pane>
          )}
        </For>
      </Splitter>
      <Group mt="md">
        <For each={ratios}>
          {(ratio) => <Button onClick={() => setSizes(ratio)}>{ratio.join(" / ")}</Button>}
        </For>
      </Group>
    </section>
  );
}

placeOnPage(SplitterComponentSection, 515);
