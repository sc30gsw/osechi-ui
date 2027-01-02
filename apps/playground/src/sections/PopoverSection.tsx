import { Button, type FloatingPosition, Mark, Modal, Popover, TextInput } from "@osechi/core";
import { createDisclosure } from "@osechi/primitives";
import { createSignal, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { popoverAnswers, popoverLooks } from "#/src/sections/popover-setups.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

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

function FilterPopover() {
  const looks = createToggles<keyof typeof popoverLooks>([]);
  const answers = createToggles<keyof typeof popoverAnswers>([]);
  const [side, setSide] = createSignal<FloatingPosition>("bottom");
  const [entered, setEntered] = createSignal(0);
  const [exited, setExited] = createSignal(0);
  return (
    <div data-testid="popover-filter" style={{ padding: "1rem 1rem 14rem 10rem" }}>
      <ToggleButtons names={namesOf(popoverLooks)} has={looks.has} flip={looks.flip} />
      <ToggleButtons names={namesOf(popoverAnswers)} has={answers.has} flip={answers.flip} />
      <Popover
        width={240}
        withinPortal={false}
        zIndex={400}
        {...propsOf(popoverLooks, looks.has)}
        {...propsOf(popoverAnswers, answers.has)}
        onPositionChange={(side) => setSide(side)}
        onEnterTransitionEnd={() => setEntered((count) => count + 1)}
        onExitTransitionEnd={() => setExited((count) => count + 1)}
      >
        <Popover.Target>
          <Button>Filter the files</Button>
        </Popover.Target>
        <Popover.Dropdown data-testid="popover-filter-dropdown">
          <TextInput label="Owner" name="popover-owner" />
        </Popover.Dropdown>
      </Popover>
      <p>
        The dropdown is at <output data-testid="popover-filter-side">{side()}</output>. It finished
        opening {entered()} times and closing {exited()} times.
      </p>
    </div>
  );
}

function WordPopover() {
  const { has, flip } = createToggles<"Beside one line">([]);
  return (
    <div data-testid="popover-word" style={{ padding: "1rem 1rem 6rem", width: "24rem" }}>
      <ToggleButtons names={["Beside one line"]} has={has} flip={flip} />
      <p>
        Osechi is{" "}
        <Popover
          position="top"
          withinPortal={false}
          middlewares={{ inline: has("Beside one line") }}
        >
          <Popover.Target>
            <Mark role="button" tabindex={0}>
              a very long name of a dish that is served at the start of the year
            </Mark>
          </Popover.Target>
          <Popover.Dropdown data-testid="popover-word-dropdown">Osechi</Popover.Dropdown>
        </Popover>
        .
      </p>
    </div>
  );
}

function TipPopover() {
  const [shown, { toggle }] = createDisclosure(false);
  return (
    <div data-testid="popover-tip" style={{ padding: "1rem 1rem 6rem" }}>
      <Button aria-pressed={shown() ? "true" : "false"} onClick={toggle}>
        Show the new feature
      </Button>
      <Show when={shown()}>
        <Popover defaultOpened position="bottom-start" withinPortal={false}>
          <Popover.Target class="outlined">
            <Button>Share</Button>
          </Popover.Target>
          <Popover.Dropdown data-testid="popover-tip-dropdown">
            You can share a file from here.
          </Popover.Dropdown>
        </Popover>
      </Show>
    </div>
  );
}

const formats = [
  ["Font", "Serif or sans serif"],
  ["Colour", "Black or red"],
  ["Spacing", "Tight or wide"],
] as const;

function ToolbarPopovers() {
  return (
    <div
      data-testid="popover-toolbar"
      role="toolbar"
      aria-label="Format"
      style={{ display: "flex", gap: "0.5rem", padding: "1rem 1rem 6rem" }}
    >
      <Popover.Group>
        {formats.map(([format, choices]) => (
          <Popover closeOnClickOutside={false} returnFocus withinPortal={false}>
            <Popover.Target>
              <Button>{format}</Button>
            </Popover.Target>
            <Popover.Dropdown>{choices}</Popover.Dropdown>
          </Popover>
        ))}
      </Popover.Group>
    </div>
  );
}

const cities = Array.from({ length: 30 }, (_, index) => `City ${index + 1}`);

function CitiesPopover() {
  return (
    <div data-testid="popover-cities" style={{ padding: "1rem 1rem 16rem" }}>
      <Popover keepMounted position="bottom-start" width={200} withArrow withinPortal={false}>
        <Popover.Target>
          <Button>Show the cities</Button>
        </Popover.Target>
        <Popover.Dropdown data-testid="popover-cities-dropdown">
          <Popover.ScrollArea
            ref={refOf("PopoverScrollArea")}
            mah={180}
            offsetScrollbars
            viewportProps={{ role: "region", "aria-label": "Cities" }}
          >
            <For each={cities}>{(city) => <div>{city}</div>}</For>
          </Popover.ScrollArea>
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}

function FilePopover() {
  const { has, flip } = createToggles<"Browser's menu" | "Shorter hold">([]);
  const [last, setLast] = createSignal("nothing yet");
  const [opened, setOpened] = createSignal(false);
  const choose = (action: string) => {
    setLast(action);
    setOpened(false);
  };
  return (
    <div data-testid="popover-file" style={{ padding: "1rem 1rem 14rem", width: "24rem" }}>
      <ToggleButtons names={["Browser's menu", "Shorter hold"]} has={has} flip={flip} />
      <Popover opened={opened()} onChange={(next) => setOpened(next)} withinPortal={false}>
        <Popover.ContextMenu
          class="outlined"
          disabled={has("Browser's menu")}
          longPressDelay={has("Shorter hold") ? 200 : 500}
        >
          <div style={{ padding: "2rem" }}>report.pdf: right-click it, or hold a finger on it</div>
        </Popover.ContextMenu>
        <Popover.Dropdown aria-label="Actions" data-testid="popover-file-dropdown">
          <Button variant="subtle" onClick={() => choose("rename")}>
            Rename
          </Button>
          <Button variant="subtle" onClick={() => choose("copy")}>
            Copy
          </Button>
        </Popover.Dropdown>
      </Popover>
      <p>
        You chose <output data-testid="popover-file-choice">{last()}</output>.
      </p>
    </div>
  );
}

function AlbumPopover() {
  const [opened, { open, close }] = createDisclosure(false);
  const [editing, setEditing] = createSignal(false);
  return (
    <div data-testid="popover-album" style={{ padding: "1rem" }}>
      <Button onClick={open}>Open the album</Button>
      <Modal
        label="Album"
        opened={opened()}
        onClose={close}
        portalProps={{ id: "popover-album-portal", reuseTargetNode: false }}
      >
        <div style={{ "padding-bottom": "9rem" }}>
          <Popover position="bottom-start" width={240} withinPortal={false}>
            <Popover.Target>
              <Button>Details</Button>
            </Popover.Target>
            <Popover.Dropdown aria-label="Details of the album">
              <Show
                when={editing()}
                fallback={<Button onClick={() => setEditing(true)}>Edit the name</Button>}
              >
                <TextInput
                  label="Album name"
                  name="popover-album-name"
                  defaultValue="New Year"
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setEditing(false);
                  }}
                />
              </Show>
            </Popover.Dropdown>
          </Popover>
        </div>
      </Modal>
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
      <FilterPopover />
      <WordPopover />
      <TipPopover />
      <ToolbarPopovers />
      <CitiesPopover />
      <FilePopover />
      <AlbumPopover />
    </section>
  );
}

placeOnPage(PopoverSection, 205);
