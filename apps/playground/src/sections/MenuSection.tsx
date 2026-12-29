import { Button, Menu } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Stays open on a press",
  "Filled",
  "With arrow",
  "Ends stop",
  "First item first",
] as const;

type Toggle = (typeof toggles)[number];

function FileMenu() {
  const { has, flip } = createToggles<Toggle>([]);
  const [picked, setPicked] = createSignal("nothing");
  const [calls, setCalls] = createSignal<readonly string[]>([]);
  const said = (call: string) => () => setCalls((before) => [...before, call]);
  return (
    <div data-testid="menu-file" style={{ padding: "1rem 1rem 18rem" }}>
      <Menu
        position="bottom-start"
        closeOnItemClick={!has("Stays open on a press")}
        variant={has("Filled") ? "filled" : "default"}
        withArrow={has("With arrow")}
        loop={!has("Ends stop")}
        withInitialFocusPlaceholder={!has("First item first")}
        menuItemTabIndex={has("First item first") ? 0 : -1}
        portalProps={{ id: "menu-portal", reuseTargetNode: false }}
        onOpen={said("open")}
        onClose={said("close")}
      >
        <Menu.Target>
          <Button>Edit the file</Button>
        </Menu.Target>
        <Menu.Dropdown data-testid="menu-file-dropdown">
          <Menu.Label>File</Menu.Label>
          <Menu.Item description="Change the name only" onClick={() => setPicked("Rename")}>
            Rename
          </Menu.Item>
          <Menu.Item disabled onClick={() => setPicked("Move")}>
            Move
          </Menu.Item>
          <Menu.Item leftSection="⧉" rightSection="⌘D" onClick={() => setPicked("Duplicate")}>
            Duplicate
          </Menu.Item>
          <Menu.Item component="a" href="#menu">
            Open its page
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item color="red" onClick={() => setPicked("Delete")}>
            Delete
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <p>
        Picked: <output data-testid="menu-file-picked">{picked()}</output>. Calls:{" "}
        <output data-testid="menu-file-calls">{calls().join(" ")}</output>
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </div>
  );
}

const hovering = [
  { trigger: "hover", name: "Open on hover" },
  { trigger: "click-hover", name: "Open on hover or press" },
] as const;

function HoverMenus() {
  return (
    <div style={{ padding: "1rem 1rem 8rem" }}>
      <For each={hovering}>
        {({ trigger, name }) => (
          <Menu
            trigger={trigger}
            openDelay={50}
            closeDelay={150}
            position="bottom-start"
            withinPortal={false}
          >
            <Menu.Target>
              <Button>{name}</Button>
            </Menu.Target>
            <Menu.Dropdown data-testid={`menu-${trigger}-dropdown`}>
              <Menu.Item>Day</Menu.Item>
              <Menu.Item>Week</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        )}
      </For>
    </div>
  );
}

function AccountMenu() {
  const [opened, setOpened] = createSignal(false);
  const [quiet, setQuiet] = createSignal(false);
  return (
    <div data-testid="menu-account" style={{ padding: "1rem 1rem 8rem" }}>
      <Menu
        opened={opened()}
        onChange={(next) => setOpened(next)}
        position="bottom-start"
        withinPortal={false}
        keepMounted
        trapFocus={false}
        returnFocus={false}
        clickOutsideEvents={["mousedown", "touchstart"]}
      >
        <Menu.Target>{(target) => <Button {...target}>Hana Sato</Button>}</Menu.Target>
        <Menu.Dropdown ref={refOf("MenuDropdown")} data-testid="menu-account-dropdown">
          <Menu.Label ref={refOf("MenuLabel")}>Account</Menu.Label>
          <Menu.Item closeMenuOnClick={false} onClick={() => setQuiet((before) => !before)}>
            {quiet() ? "Turn sound on" : "Turn sound off"}
          </Menu.Item>
          <Menu.Divider ref={refOf("MenuDivider")} />
          <Menu.Item ref={refOf("MenuItem")}>Sign out</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <output data-testid="menu-account-state">{opened() ? "open" : "closed"}</output>
    </div>
  );
}

function ViewMenu() {
  const [shown, setShown] = createSignal<readonly string[]>(["grid"]);
  const [size, setSize] = createSignal<string | null>("small");
  const [wraps, setWraps] = createSignal(false);
  return (
    <div data-testid="menu-view" style={{ padding: "1rem 1rem 20rem" }}>
      <Menu position="bottom-start" withinPortal={false} alignItemsLabels="all">
        <Menu.Target>
          <Button>Change the view</Button>
        </Menu.Target>
        <Menu.Dropdown data-testid="menu-view-dropdown">
          <Menu.Item>Reload</Menu.Item>
          <Menu.CheckboxItem
            ref={refOf("MenuCheckboxItem")}
            checked={wraps()}
            onChange={(next) => setWraps(next)}
          >
            Wrap the lines
          </Menu.CheckboxItem>
          <Menu.Divider />
          <Menu.CheckboxGroup value={shown()} onChange={(next) => setShown(next)}>
            <Menu.CheckboxItem value="grid" rightSection="⌘G">
              Show the grid
            </Menu.CheckboxItem>
            <Menu.CheckboxItem value="rulers">Show the rulers</Menu.CheckboxItem>
          </Menu.CheckboxGroup>
          <Menu.Divider />
          <Menu.RadioGroup value={size()} onChange={(next) => setSize(next)}>
            <Menu.RadioItem ref={refOf("MenuRadioItem")} value="small">
              Small
            </Menu.RadioItem>
            <Menu.RadioItem value="large">Large</Menu.RadioItem>
          </Menu.RadioGroup>
        </Menu.Dropdown>
      </Menu>
      <output data-testid="menu-view-state">
        {[...shown(), size(), wraps() ? "wrapped" : "not wrapped"].join(" ")}
      </output>
    </div>
  );
}

function SortMenu() {
  const [newestFirst, setNewestFirst] = createSignal(true);
  return (
    <div data-testid="menu-sort" style={{ padding: "1rem 1rem 18rem" }}>
      <Menu position="bottom-start" withinPortal={false} keepMounted checkIcon="●">
        <Menu.Target>
          <Button>Sort the list</Button>
        </Menu.Target>
        <Menu.Dropdown data-testid="menu-sort-dropdown">
          <Menu.RadioItem
            value="newest"
            checked={newestFirst()}
            onChange={() => setNewestFirst(true)}
          >
            Newest first
          </Menu.RadioItem>
          <Menu.RadioItem
            value="oldest"
            checked={!newestFirst()}
            onChange={() => setNewestFirst(false)}
          >
            Oldest first
          </Menu.RadioItem>
          <Menu.Divider />
          <Menu.RadioGroup defaultValue="all">
            <Menu.RadioItem value="all">Every file</Menu.RadioItem>
            <Menu.RadioItem value="mine" color="indigo" closeMenuOnClick>
              My files, and close
            </Menu.RadioItem>
          </Menu.RadioGroup>
          <Menu.Divider />
          <Menu.CheckboxGroup defaultValue={["size"]}>
            <Menu.CheckboxItem value="size" checkIcon="✓">
              Size
            </Menu.CheckboxItem>
            <Menu.CheckboxItem value="owner" disabled>
              Owner
            </Menu.CheckboxItem>
          </Menu.CheckboxGroup>
          <Menu.CheckboxItem defaultChecked color="red">
            Deleted files
          </Menu.CheckboxItem>
        </Menu.Dropdown>
      </Menu>
      <output data-testid="menu-sort-state">{newestFirst() ? "newest" : "oldest"}</output>
    </div>
  );
}

export function MenuSection() {
  return (
    <section id="menu" aria-label="Menu">
      <h2>Menu</h2>
      <FileMenu />
      <HoverMenus />
      <AccountMenu />
      <ViewMenu />
      <SortMenu />
    </section>
  );
}

placeOnPage(MenuSection, 206);
