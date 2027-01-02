import { Button, Group, Modal, Text, Tour } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { pageHasParameter } from "#/src/page-parameter.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { tourValues } from "#/src/sections/tour-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Beacons",
  "Use the target",
  "No overlay",
  "End by a press beside it",
  "Own look",
  "Own words",
  "Own motion",
  "Start at the last step",
  "In place",
] as const;

const words = { skip: "Not now", back: "Before", next: "Go on", close: "Got it" } as const;

type Toggle = (typeof toggles)[number];

const board = {
  display: "grid",
  gap: "1rem",
  padding: "1rem",
  border: "2px dashed #4a90e2",
  "max-width": "28rem",
} as const;

const list = { height: "7rem", "overflow-y": "auto", border: "1px solid #888" } as const;

export function TourSection() {
  const isOpenOnLoad = pageHasParameter(tourValues.openParameter);
  const { has, flip } = createToggles<Toggle>(isOpenOnLoad ? ["In place"] : []);
  const [active, setActive] = createSignal(isOpenOnLoad);
  const [hasReport, setHasReport] = createSignal(false);
  const [saves, setSaves] = createSignal(0);
  const [last, setLast] = createSignal("nothing");
  const [hasSeenAll, setHasSeenAll] = createSignal(false);
  const [opened, setOpened] = createSignal(false);
  const [inTheModal, setInTheModal] = createSignal(false);
  return (
    <section id="tour" aria-label="Tour">
      <h2>Tour</h2>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <div style={board}>
        <Group>
          <Button onClick={() => setActive(true)}>Start the tour</Button>
          <Button id="tour-save" onClick={() => setSaves((count) => count + 1)}>
            Save the page
          </Button>
          <Text data-testid="tour-saves">Saved {saves()} times</Text>
        </Group>
        <Text data-testid="tour-log">
          Last: {last()}
          {hasSeenAll() ? ", seen to the end" : ""}
        </Text>
        <Show when={hasReport()}>
          <Text id="tour-report">The report is here.</Text>
        </Show>
        <div data-testid="tour-list" tabindex={0} role="group" aria-label="Orders" style={list}>
          <div style={{ height: "16rem" }}>Orders of this year</div>
          <Text id="tour-last">The first order</Text>
        </div>
        <Button onClick={() => setOpened(true)}>Open the settings</Button>
      </div>
      <Tour
        ref={refOf("Tour")}
        active={active()}
        mode={has("Beacons") ? "beacon" : "guided"}
        withOverlay={!has("No overlay")}
        withOverlayInteraction={has("Use the target")}
        closeOnOverlayClick={has("End by a press beside it")}
        withCloseButton={!has("Own look")}
        withinPortal={!has("In place")}
        defaultStep={has("Start at the last step") ? 2 : undefined}
        labels={has("Own words") ? words : undefined}
        color={has("Own look") ? "grape" : undefined}
        overlayColor={has("Own look") ? "rgb(60 0 90 / 0.5)" : undefined}
        tooltipShadow={has("Own look") ? "xl" : undefined}
        zIndex={has("Own look") ? 500 : undefined}
        spotlightPadding={has("Own look") ? 14 : undefined}
        spotlightRadius={has("Own look") ? 24 : undefined}
        maxWidth={has("Own look") ? 280 : undefined}
        stepTransitionDuration={has("Own motion") ? 800 : undefined}
        transitionProps={has("Own motion") ? { transition: "slide-up", duration: 600 } : undefined}
        scrollToHandler={
          has("Own motion") ? (element) => element.scrollIntoView({ block: "end" }) : undefined
        }
        portalProps={{ id: "tour-portal", reuseTargetNode: false }}
        onStepOpen={(step) => setLast(`step ${step + 1} opened`)}
        onStepClose={(step) => setLast(`step ${step + 1} closed`)}
        onClose={() => {
          setActive(false);
          setHasReport(false);
        }}
      >
        <Tour.Step target="#tour-save" title="Save the page">
          Keep what you wrote.
        </Tour.Step>
        <Tour.Step
          target="#tour-report"
          title="Read the report"
          withBeacon={false}
          onStepOpen={() => setTimeout(() => setHasReport(true), 1500)}
        >
          It comes a moment later.
        </Tour.Step>
        <Tour.Step
          target="#tour-last"
          title="Look back"
          position="right"
          onStepClose={() => setHasSeenAll(true)}
        >
          Your first order is at the end of the list.
        </Tour.Step>
      </Tour>
      <Modal
        label="Settings"
        opened={opened()}
        portalProps={{ id: "tour-modal-portal", reuseTargetNode: false }}
        onClose={() => setOpened(false)}
      >
        <Group>
          <Button onClick={() => setInTheModal(true)}>Explain the settings</Button>
          <Button id="tour-sound">Sound</Button>
        </Group>
      </Modal>
      <Tour
        active={inTheModal()}
        withScrollIntoView={false}
        portalProps={{ id: "tour-settings-portal", reuseTargetNode: false }}
        onClose={() => setInTheModal(false)}
      >
        <Tour.Step
          target="#tour-sound"
          title="Turn the sound on"
          withOverlay={!has("No overlay")}
          spotlightPadding={4}
          spotlightRadius={8}
        >
          You hear each new order.
        </Tour.Step>
      </Tour>
    </section>
  );
}

placeOnPage(TourSection, 208);
