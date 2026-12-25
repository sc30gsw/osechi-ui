import { Button, Popover, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = ["To the right", "With arrow", "With overlay", "Keep mounted"] as const;

type Toggle = (typeof toggles)[number];

function RenamePopover() {
  const { has, flip } = createToggles<Toggle>([]);
  const [calls, setCalls] = createSignal<readonly string[]>([]);
  const said = (call: string) => () => setCalls((before) => [...before, call]);
  return (
    <div data-testid="popover-rename" style={{ padding: "1rem 1rem 9rem" }}>
      <Popover
        id="popover-rename-target"
        position={has("To the right") ? "right" : "bottom-start"}
        withArrow={has("With arrow")}
        withOverlay={has("With overlay")}
        keepMounted={has("Keep mounted")}
        trapFocus
        returnFocus
        width={240}
        portalProps={{ id: "popover-portal", reuseTargetNode: false }}
        onOpen={said("open")}
        onClose={said("close")}
        onDismiss={said("dismiss")}
      >
        <Popover.Target>
          <Button>Rename the project</Button>
        </Popover.Target>
        <Popover.Dropdown data-testid="popover-rename-dropdown">
          <TextInput label="Project name" name="popover-project-name" />
        </Popover.Dropdown>
      </Popover>
      <output data-testid="popover-rename-calls">{calls().join(" ")}</output>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </div>
  );
}

function ConfirmPopover() {
  const [opened, setOpened] = createSignal(false);
  return (
    <div data-testid="popover-confirm" style={{ padding: "1rem" }}>
      <Popover
        opened={opened()}
        onChange={(next) => setOpened(next)}
        position="top"
        withinPortal={false}
        keepMounted
        withArrow
      >
        <Popover.Target popupType="dialog">
          {(target) => (
            <Button {...target} onClick={() => setOpened((before) => !before)}>
              Delete the project
            </Button>
          )}
        </Popover.Target>
        <Popover.Dropdown ref={refOf("PopoverDropdown")} data-testid="popover-confirm-dropdown">
          <p>The project and its files go away.</p>
          <Button onClick={() => setOpened(false)}>Keep it</Button>
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}

function SearchPopovers() {
  return (
    <div style={{ padding: "1rem" }}>
      <Popover>
        <Popover.Target>
          <div aria-label="Search by name" data-testid="popover-search-element">
            <input aria-label="Name" />
          </div>
        </Popover.Target>
        <Popover.Dropdown>Names start with a capital letter.</Popover.Dropdown>
      </Popover>
      <Popover>
        <Popover.Target>
          {(target) => (
            <div aria-label="Search by tag" data-testid="popover-search-function" {...target}>
              <input aria-label="Tag" />
            </div>
          )}
        </Popover.Target>
        <Popover.Dropdown>Tags are in lower case.</Popover.Dropdown>
      </Popover>
    </div>
  );
}

export function PopoverSection() {
  return (
    <section id="popover" aria-label="Popover">
      <h2>Popover</h2>
      <RenamePopover />
      <ConfirmPopover />
      <SearchPopovers />
    </section>
  );
}

placeOnPage(PopoverSection, 205);
