import { Button, Checkbox, type FloatingPosition, Paper, Tooltip } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["On the right", "With arrow", "In blue", "On several lines", "Wait"] as const;

type Toggle = (typeof toggles)[number];

const staying = [
  "Pointer passes through",
  "Escape does nothing",
  "A press outside does nothing",
  "Slow",
  "Off",
] as const;

type Staying = (typeof staying)[number];

const floatingToggles = ["Under the pointer", "In colour", "Two lines", "Off"] as const;

type FloatingToggle = (typeof floatingToggles)[number];

function SaveTooltip() {
  const { has, flip } = createToggles<Toggle>([]);
  return (
    <div data-testid="tooltip-save" style={{ padding: "3.5rem 1rem 1rem" }}>
      <Tooltip
        ref={refOf("Tooltip")}
        id="tooltip-save-tip"
        label="Keeps a copy of the page and its pictures on this device"
        position={has("On the right") ? "right" : "top-start"}
        withArrow={has("With arrow")}
        arrowSize={8}
        arrowOffset={12}
        arrowRadius={2}
        arrowPosition="center"
        color={has("In blue") ? "blue.9" : undefined}
        autoContrast
        multiline={has("On several lines")}
        w={has("On several lines") ? 180 : undefined}
        openDelay={has("Wait") ? 500 : 0}
        portalProps={{ id: "tooltip-portal", reuseTargetNode: false }}
      >
        <Button>Save the page</Button>
      </Tooltip>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </div>
  );
}

function StayingTooltip() {
  const { has, flip } = createToggles<Staying>([]);
  return (
    <div data-testid="tooltip-staying" style={{ padding: "3rem 1rem 1rem" }}>
      <Tooltip
        label="Kept in the page while it is closed"
        interactive={!has("Pointer passes through")}
        closeOnEscape={!has("Escape does nothing")}
        closeOnClickOutside={!has("A press outside does nothing")}
        closeDelay={has("Slow") ? 300 : 0}
        transitionProps={{ transition: "fade", duration: has("Slow") ? 400 : 100 }}
        disabled={has("Off")}
        keepMounted
        radius="sm"
        offset={8}
        zIndex={400}
        withinPortal={false}
      >
        <Button variant="default">Read more</Button>
      </Tooltip>
      <ToggleButtons names={staying} has={has} flip={flip} />
    </div>
  );
}

function ShownByTheApp() {
  const [opened, setOpened] = createSignal(false);
  const [side, setSide] = createSignal<FloatingPosition>("top");
  return (
    <div data-testid="tooltip-controlled" style={{ padding: "3rem 1rem 1rem" }}>
      <Checkbox
        label="Show the password"
        checked={opened()}
        onChange={(event) => setOpened(event.currentTarget.checked)}
      />
      <p>
        The words{" "}
        <Tooltip
          label="At least 12 characters"
          opened={opened()}
          inline
          hideDetached={false}
          middlewares={{ flip: true, shift: { padding: 16 } }}
          onPositionChange={(position) => setSide(position)}
          withinPortal={false}
        >
          <a href="#tooltip">strong password</a>
        </Tooltip>{" "}
        have a tooltip that the app shows. It is on the side <output>{side()}</output>.
      </p>
      <Tooltip label="Shown from the start" defaultOpened position="right" withinPortal={false}>
        <Button variant="subtle">First visit</Button>
      </Tooltip>
    </div>
  );
}

function TextStyles() {
  return (
    <div
      data-testid="tooltip-group"
      style={{ display: "flex", gap: "0.5rem", padding: "3rem 1rem 1rem" }}
    >
      <Tooltip.Group openDelay={400} closeDelay={150}>
        <Tooltip label="Heavier letters" withinPortal={false}>
          <Button variant="default">Bold</Button>
        </Tooltip>
        <Tooltip label="Slanted letters" withinPortal={false}>
          <Button variant="default">Italic</Button>
        </Tooltip>
        <Tooltip label="A line under the words" withinPortal={false}>
          <Button variant="default">Underline</Button>
        </Tooltip>
      </Tooltip.Group>
    </div>
  );
}

function PressedTooltip() {
  return (
    <div data-testid="tooltip-press" style={{ padding: "3rem 1rem 1rem" }}>
      <Button id="tooltip-press-target" variant="default">
        What is this?
      </Button>
      <Tooltip
        target="#tooltip-press-target"
        label="A press shows and hides it, on a touch screen too"
        events={{ click: true }}
        withinPortal={false}
      />
    </div>
  );
}

function FoundByAFunction() {
  return (
    <div data-testid="tooltip-function" style={{ padding: "3rem 1rem 1rem" }}>
      <Tooltip
        target={() => document.querySelector("#tooltip-function-target")}
        label="Found by a function"
        defaultOpened
        withinPortal={false}
      />
      <Tooltip.Floating
        label={
          <span>
            Beside the <strong>pointer</strong>
          </span>
        }
        defaultOpened
        portalProps={{ id: "tooltip-beside-portal", reuseTargetNode: false }}
      >
        <Button id="tooltip-function-target" variant="default">
          Two at once
        </Button>
      </Tooltip.Floating>
    </div>
  );
}

function DropArea() {
  const { has, flip } = createToggles<FloatingToggle>([]);
  return (
    <div data-testid="tooltip-floating-card">
      <Tooltip.Floating
        ref={refOf("TooltipFloating")}
        label="Your files go here"
        data-testid="tooltip-floating"
        position={has("Under the pointer") ? "bottom" : "right"}
        offset={has("Under the pointer") ? 20 : 10}
        color={has("In colour") ? "teal.9" : undefined}
        autoContrast
        multiline={has("Two lines")}
        w={has("Two lines") ? 90 : undefined}
        disabled={has("Off")}
        defaultOpened={false}
        radius="md"
        zIndex={400}
        portalProps={{ id: "tooltip-floating-portal", reuseTargetNode: false }}
        withinPortal={false}
      >
        <Paper data-testid="tooltip-area" p="xl" withBorder style={{ margin: "1rem" }}>
          Move the pointer over this area
        </Paper>
      </Tooltip.Floating>
      <ToggleButtons names={floatingToggles} has={has} flip={flip} />
    </div>
  );
}

export function TooltipSection() {
  return (
    <section id="tooltip" aria-label="Tooltip">
      <h2>Tooltip</h2>
      <SaveTooltip />
      <StayingTooltip />
      <ShownByTheApp />
      <TextStyles />
      <PressedTooltip />
      <FoundByAFunction />
      <DropArea />
    </section>
  );
}

placeOnPage(TooltipSection, 207);
