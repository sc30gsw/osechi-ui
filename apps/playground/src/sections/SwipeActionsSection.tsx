import { SwipeActions, type SwipeActionsOpened } from "@osechi/animated";
import { Box, Button, Group, IconButton, Link, Menu, Stack, Text } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  swipeActionsDescription,
  swipeActionsMessages,
  swipeActionsPortals,
  type SwipeActionsMessage,
  swipeActionsSectionId,
  type SwipeActionsToggle,
  swipeActionsToggles,
} from "#/src/sections/swipe-actions-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function SwipeActionsSection() {
  const [names, setNames] = createSignal<readonly SwipeActionsMessage[]>(swipeActionsMessages);
  const [opened, setOpened] = createSignal<SwipeActionsOpened | null>(null);
  const [told, setTold] = createSignal("Nothing yet");
  const { has, flip } = createToggles<SwipeActionsToggle>([]);
  const remove = (verb: string, name: string) => {
    setTold(`${verb} ${name}`);
    if (!has("Keep every message")) setNames((all) => all.filter((each) => each !== name));
  };
  return (
    <section id={swipeActionsSectionId} aria-label="SwipeActions">
      <h2>SwipeActions</h2>
      <Stack>
        <Box maw={420}>
          <SwipeActions
            ref={refOf("SwipeActions")}
            rowDescription={swipeActionsDescription}
            defaultOpened={null}
            {...(has("Hold the open row") && { opened: opened(), onChange: setOpened })}
          >
            <For each={names()}>
              {(name, index) => (
                <SwipeActions.Row
                  ref={(element: Element) => {
                    if (index() === 0) refOf("SwipeActionsRow")(element);
                  }}
                  value={name}
                  disabled={has("Lock the first") && index() === 0}
                  onFullSwipe={(side) => remove(side === "end" ? "Deleted" : "Saved", name)}
                >
                  <SwipeActions.Actions
                    ref={(element: Element) => {
                      if (index() === 0) refOf("SwipeActionsActions")(element);
                    }}
                    side="start"
                  >
                    <SwipeActions.Action
                      ref={(element: Element) => {
                        if (index() === 0) refOf("SwipeActionsAction")(element);
                      }}
                      color="green"
                      onRowLeaveEnd={() => remove("Saved", name)}
                    >
                      Save
                    </SwipeActions.Action>
                  </SwipeActions.Actions>
                  <SwipeActions.Content
                    ref={(element: Element) => {
                      if (index() === 0) refOf("SwipeActionsContent")(element);
                    }}
                    p="md"
                  >
                    <Group justify="space-between">
                      <Link href={`#${name}`} onClick={() => setTold(`Opened ${name}`)}>
                        {`A message from ${name}`}
                      </Link>
                      <Menu
                        portalProps={{
                          id: swipeActionsPortals[name],
                          reuseTargetNode: false,
                        }}
                      >
                        <Menu.Target>
                          <IconButton variant="subtle" aria-label={`More for ${name}`}>
                            ⋯
                          </IconButton>
                        </Menu.Target>
                        <Menu.Dropdown>
                          <Menu.Item onClick={() => setTold(`Muted ${name}`)}>Mute</Menu.Item>
                          <Menu.Item color="red" onClick={() => remove("Deleted", name)}>
                            Delete
                          </Menu.Item>
                        </Menu.Dropdown>
                      </Menu>
                    </Group>
                  </SwipeActions.Content>
                  <SwipeActions.Actions side="end">
                    <SwipeActions.Action color="gray" onClick={() => setTold(`Muted ${name}`)}>
                      Mute
                    </SwipeActions.Action>
                    <SwipeActions.Action color="red" onRowLeaveEnd={() => remove("Deleted", name)}>
                      Delete
                    </SwipeActions.Action>
                  </SwipeActions.Actions>
                </SwipeActions.Row>
              )}
            </For>
          </SwipeActions>
        </Box>
        <Box maw={420}>
          <SwipeActions
            rowDescription={swipeActionsDescription}
            defaultOpened={{ value: "Eve", side: "end" }}
          >
            <SwipeActions.Row value="Eve">
              <SwipeActions.Content p="md">
                <Text>A row that is open at first</Text>
              </SwipeActions.Content>
              <SwipeActions.Actions side="end">
                <SwipeActions.Action
                  leftSection={<span aria-hidden="true">★</span>}
                  onClick={() => setTold("Pinned Eve")}
                >
                  Pin
                </SwipeActions.Action>
              </SwipeActions.Actions>
            </SwipeActions.Row>
          </SwipeActions>
        </Box>
        <Text>{told()}</Text>
        <Group>
          <Button onClick={() => setNames(swipeActionsMessages)}>Bring them back</Button>
        </Group>
        <ToggleButtons names={swipeActionsToggles} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(SwipeActionsSection, 532);
