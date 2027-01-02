import { Button, Group, Paper, Stack, Tabs, Text, Title } from "@osechi/core";
import { createParts, type ElementProps } from "@osechi/core/authoring";
import { createBehaviour, definePrimitive, dialog, toggle, tooltip } from "@osechi/core/ui-sdk";
import { Portal } from "@solidjs/web";
import { createSignal, type ParentProps, Show } from "solid-js";

type MuteOptions = { onMutedChange?: (muted: boolean) => void };

const mute = definePrimitive({
  name: "mute-button",
  options: { onMutedChange: "callback" },
  state: (_options: MuteOptions) => ({ muted: false }),
  api: (context) => ({
    toggle: () => {
      const muted = !context.store.get().muted;
      context.store.set({ muted });
      context.options().onMutedChange?.(muted);
    },
  }),
  slots: (slot) => ({
    root: slot({
      attrs: (state) => ({ type: "button", "aria-pressed": String(state.muted) }),
      press: ({ api }) => api.toggle(),
    }),
  }),
});

export function MuteButton() {
  const [muted, setMuted] = createSignal(false);
  const behaviour = createBehaviour(mute, () => ({ onMutedChange: setMuted }));
  return (
    <Button variant={muted() ? "filled" : "default"} {...behaviour.slot("root")}>
      Mute
    </Button>
  );
}

const dialogInTheMiddle = {
  position: "fixed",
  inset: "0",
  margin: "auto",
  width: "20rem",
  height: "fit-content",
} as const;

export function DeleteDialog(props: { guarded?: boolean }) {
  const behaviour = createBehaviour(dialog, () => ({}));
  const stopWhenGuarded = (event: MouseEvent) => {
    if (props.guarded) event.preventDefault();
  };
  return (
    <>
      <Button {...behaviour.slot("trigger", { own: () => ({ onClick: stopWhenGuarded }) })}>
        Delete
      </Button>
      <Show when={behaviour.present("content")}>
        <Portal>
          <Paper
            p="md"
            withBorder
            {...behaviour.slot("content", {
              own: () => ({ id: "delete-dialog", style: dialogInTheMiddle }),
            })}
          >
            <Stack>
              <Title order={3} {...behaviour.slot("title")}>
                Delete the file?
              </Title>
              <Button {...behaviour.slot("close")}>Keep it</Button>
            </Stack>
          </Paper>
        </Portal>
      </Show>
    </>
  );
}

function TabWithHint(props: ParentProps<{ value: string; hint: string }>) {
  const behaviour = createBehaviour(tooltip, () => ({ delay: 0 }));
  return (
    <>
      <Tabs.Tab value={props.value} {...behaviour.slot("trigger")}>
        {props.children}
      </Tabs.Tab>
      <Show when={behaviour.present("content")}>
        <Portal>
          <Paper
            p="xs"
            withBorder
            {...behaviour.slot("content", { own: () => ({ id: `${props.value}-hint` }) })}
          >
            <Text size="sm">{props.hint}</Text>
          </Paper>
        </Portal>
      </Show>
    </>
  );
}

export function TabsWithHints() {
  return (
    <Tabs defaultValue="inbox">
      <Tabs.List aria-label="Mail">
        <TabWithHint value="inbox" hint="New messages">
          Inbox
        </TabWithHint>
        <TabWithHint value="sent" hint="Messages you sent">
          Sent
        </TabWithHint>
      </Tabs.List>
      <Tabs.Panel value="inbox">Three new messages</Tabs.Panel>
      <Tabs.Panel value="sent">Nothing sent yet</Tabs.Panel>
    </Tabs>
  );
}

const starParts = { root: {}, icon: {} };

type StarProps = ElementProps<"button", typeof starParts, object>;

export function Star(props: StarProps) {
  const [pressed, setPressed] = createSignal(false);
  const behaviour = createBehaviour(toggle, () => ({ onPressedChange: setPressed }));
  const { root, part } = behaviour.bind(
    createParts("Star", starParts, props, { keep: ["children"] }),
    { root: { slot: "root" } },
  );
  return (
    <button {...root}>
      <span aria-hidden="true" {...part("icon")}>
        {pressed() ? "★" : "☆"}
      </span>
      {props.children}
    </button>
  );
}

export function CustomParts(props: { guarded?: boolean }) {
  return (
    <Stack align="flex-start">
      <Group>
        <DeleteDialog guarded={props.guarded} />
        <MuteButton />
        <Star p="xs" bg="surface-panel" c="bright" classes={{ icon: "custom-star-icon" }}>
          Star
        </Star>
      </Group>
      <TabsWithHints />
      <Text size="sm">
        {props.guarded ? "Guarded: the app stops Delete." : "Not guarded: Delete opens the dialog."}
      </Text>
    </Stack>
  );
}
