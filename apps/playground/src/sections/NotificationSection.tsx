import { Notification, Stack } from "@osechi/core";
import { createSignal, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Icon",
  "Light icon",
  "Bare icon",
  "Loading",
  "Red",
  "Title",
  "Border",
  "Small radius",
  "Close button",
  "Action",
  "Closed",
] as const;

function TeaIcon() {
  return (
    <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" aria-hidden="true">
      <path d="M3 5h8v1h1.5a2 2 0 0 1 0 5H11a4 4 0 0 1-8 0V5Zm8 2v3h1.5a1 1 0 0 0 0-3H11Z" />
    </svg>
  );
}

export function NotificationSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>(["Title", "Close button"]);
  const [undone, setUndone] = createSignal(false);
  const leave = (withUndo: boolean) => {
    setUndone(withUndo);
    flip("Closed");
  };
  const variant = () => {
    if (has("Light icon")) return "light";
    return has("Bare icon") ? "transparent" : undefined;
  };
  return (
    <section id="notification" aria-label="Notification">
      <h2>Notification</h2>
      <Stack p="md" mih="8rem" maw="28rem" justify="center">
        <Show
          when={!has("Closed")}
          fallback={undone() ? "Your order is back in the basket." : undefined}
        >
          <Notification
            ref={refOf("Notification")}
            data-testid="notification-live"
            color={has("Red") ? "red" : undefined}
            variant={variant()}
            icon={has("Icon") ? <TeaIcon /> : undefined}
            loading={has("Loading")}
            loaderProps={{ type: "oval" }}
            title={has("Title") ? "Your tea is on its way" : undefined}
            withBorder={has("Border")}
            radius={has("Small radius") ? "sm" : undefined}
            withCloseButton={has("Close button")}
            actionProps={{
              children: has("Action") ? "Undo the order" : undefined,
              onClick: () => leave(true),
            }}
            closeButtonProps={{ "aria-label": "Hide the message" }}
            onClose={() => leave(false)}
          >
            It arrives in Kyoto tomorrow morning.
          </Notification>
        </Show>
      </Stack>
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(NotificationSection, 516);
