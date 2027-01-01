import { Button, createMenubar, Group, Menu, Menubar } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { menubarNames } from "#/src/sections/menubar-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const menus = [
  { name: menubarNames.file, items: [menubarNames.firstOfFile, "Open", "Close"] },
  { name: menubarNames.edit, items: ["Undo", menubarNames.lastOfEdit] },
  { name: "Share", items: ["Copy the link"] },
  { name: menubarNames.view, items: ["Zoom in", "Zoom out"] },
] as const;

const toggles = [
  "Share is off",
  "Ends stop",
  "Above",
  "Escape keeps it open",
  "Focus moves in",
] as const;

type Toggle = (typeof toggles)[number];

function DocumentBar() {
  const { has, flip } = createToggles<Toggle>(["Share is off"]);
  const [picked, setPicked] = createSignal("nothing");
  const [open, setOpen] = createSignal<number | null>(null);
  const [calls, setCalls] = createSignal<readonly string[]>([]);
  return (
    <div data-testid="menubar-document" style={{ padding: "9rem 1rem 11rem" }}>
      <Menubar
        ref={refOf("Menubar")}
        aria-label="Document"
        loop={!has("Ends stop")}
        position={has("Above") ? "top-start" : "bottom-start"}
        openIndex={open()}
        onOpenChange={(index) => {
          setOpen(index);
          setCalls((before) => [...before, String(index)]);
        }}
      >
        <For each={menus}>
          {({ name, items }, index) => (
            <Menubar.Menu
              closeOnEscape={!has("Escape keeps it open")}
              trapFocus={has("Focus moves in")}
              withinPortal={false}
            >
              <Menubar.Target
                ref={[index() === 0 ? refOf("MenubarTarget") : undefined]}
                disabled={name === "Share" && has("Share is off")}
              >
                {name}
              </Menubar.Target>
              <Menubar.Dropdown data-testid={`menubar-list-${name}`}>
                <For each={items}>
                  {(item) => <Menu.Item onClick={() => setPicked(item)}>{item}</Menu.Item>}
                </For>
              </Menubar.Dropdown>
            </Menubar.Menu>
          )}
        </For>
      </Menubar>
      <p>
        Picked: <output data-testid="menubar-picked">{picked()}</output>. Calls:{" "}
        <output data-testid="menubar-calls">{calls().join(" ")}</output>
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </div>
  );
}

function HoverBar() {
  return (
    <div data-testid="menubar-hover" style={{ padding: "1rem 1rem 9rem" }}>
      <Menubar aria-label="Calendar" defaultOpenIndex={null} trigger="hover">
        <For each={["Day", "Week", "Month"]}>
          {(name) => (
            <Menubar.Menu disabled={name === "Month"} keepMounted withinPortal={false}>
              <Menubar.Target>{name}</Menubar.Target>
              <Menubar.Dropdown
                ref={[name === "Day" ? refOf("MenubarDropdown") : undefined]}
                data-testid={`menubar-list-${name}`}
              >
                <Menu.Item>{`This ${name.toLowerCase()}`}</Menu.Item>
                <Menu.Item>{`Next ${name.toLowerCase()}`}</Menu.Item>
              </Menubar.Dropdown>
            </Menubar.Menu>
          )}
        </For>
      </Menubar>
    </div>
  );
}

function DrivenBar() {
  const bar = createMenubar({ loop: false });
  return (
    <div data-testid="menubar-driven" style={{ padding: "1rem 1rem 9rem" }}>
      <Group mb="sm">
        <Button
          onClick={() => {
            bar.openMenu(1);
            bar.focusMenuItem(1, "last");
          }}
        >
          Show the last colour
        </Button>
        <Button variant="outline" onClick={() => bar.focusMenu(0)}>
          Go to the first menu
        </Button>
      </Group>
      <Menubar controller={bar} aria-label="Drawing">
        <For each={["Shape", "Colour"]}>
          {(name) => (
            <Menubar.Menu menuItemTabIndex={0} withinPortal={false}>
              <Menubar.Target>{name}</Menubar.Target>
              <Menubar.Dropdown data-testid={`menubar-list-${name}`}>
                <Menu.Item>{`${name} one`}</Menu.Item>
                <Menu.Item>{`${name} two`}</Menu.Item>
              </Menubar.Dropdown>
            </Menubar.Menu>
          )}
        </For>
      </Menubar>
      <p>
        Open: <output data-testid="menubar-open">{String(bar.openIndex())}</output>. Tab reaches:{" "}
        <output data-testid="menubar-active">{bar.activeIndex()}</output>
      </p>
    </div>
  );
}

export function MenubarSection() {
  return (
    <section id="menubar" aria-label="Menubar">
      <h2>Menubar</h2>
      <DocumentBar />
      <HoverBar />
      <DrivenBar />
    </section>
  );
}

placeOnPage(MenubarSection, 206);
