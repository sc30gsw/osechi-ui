import {
  Box,
  Button,
  createDirection,
  DirectionProvider,
  FocusTrap,
  Group,
  LoadingOverlay,
  Overlay,
  Portal,
  Stack,
  Text,
  Transition,
} from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  layerDetails,
  layerDetailsSectionId,
  layerNames,
} from "#/src/sections/layer-details-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

function Quote() {
  const { dir } = createDirection();
  return (
    <Text dir={dir()} title={layerNames.quote}>
      This line starts at the side its provider names.
    </Text>
  );
}

export function LayerDetailsSection() {
  const { has, flip } = createToggles<(typeof layerDetails)[number]>([]);
  const [saving, setSaving] = createSignal(false);
  const [steps, setSteps] = createSignal<readonly string[]>([]);
  const tell = (step: string) => setSteps((before) => [...before, step]);
  const letGo = () => {
    if (has("Trap the focus")) flip("Trap the focus");
  };
  const [trapped, setTrapped] = createSignal("nothing");
  return (
    <section id={layerDetailsSectionId} aria-label="Details of the layers">
      <h2>Details of the layers</h2>
      <Stack>
        <Box pos="relative" p="md" maw={384}>
          <Button
            onClick={() => {
              if (saving()) return;
              setSteps([]);
              setSaving(true);
            }}
          >
            {layerNames.save}
          </Button>
          <Text pos="absolute" top={8} right={8} style={{ "z-index": 450 }}>
            {layerNames.stamp}
          </Text>
          <LoadingOverlay
            title={layerNames.overlay}
            visible={saving()}
            zIndex={has("Lift the cover") ? 500 : undefined}
            transitionProps={{ duration: 200 }}
            onEnter={() => tell("enters")}
            onEntered={() => tell("covers")}
            onExit={() => tell("leaves")}
            onExited={() => tell("is gone")}
          />
        </Box>
        <Button onClick={() => setSaving(false)}>{layerNames.finish}</Button>
        <p>
          The cover: <output aria-label="The cover">{steps().join(", ")}</output>
        </p>
        <Box pos="relative" w={200} h={80} bg="surface">
          <Text pos="absolute" top={8} left={8} style={{ "z-index": 210 }}>
            {layerNames.tag}
          </Text>
          <Overlay
            title={layerNames.shade}
            zIndex={has("Lift the shade over the tag") ? 220 : undefined}
          />
        </Box>
        <Transition
          mounted={has("Show the slow note")}
          duration={300}
          enterDelay={400}
          timingFunction="linear"
          keepMounted={!has("Take the slow note off the page")}
        >
          {(style) => (
            <Text title={layerNames.fade} style={style()}>
              This note waits before it fades in.
            </Text>
          )}
        </Transition>
        <FocusTrap
          active={has("Trap the focus")}
          innerRef={(element) => setTrapped(element.getAttribute("aria-label") ?? "nothing")}
        >
          <Group role="group" aria-label={layerNames.trap}>
            <Button onClick={letGo}>{layerNames.yes}</Button>
            <Button onClick={letGo}>{layerNames.no}</Button>
          </Group>
        </FocusTrap>
        <p>
          {layerNames.held}: <output aria-label={layerNames.held}>{trapped()}</output>
        </p>
        <DirectionProvider initialDirection="rtl" detectDirection={false}>
          <Quote />
        </DirectionProvider>
        <Show when={has("Show the note")}>
          <Portal
            reuseTargetNode={false}
            id={layerNames.portal}
            style={{ position: "fixed", bottom: "1rem", left: "1rem" }}
          >
            <Text bg="surface" p="sm">
              {layerNames.note}
            </Text>
          </Portal>
        </Show>
      </Stack>
      <ToggleButtons names={layerDetails} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(LayerDetailsSection, 206);
