import { SendButton, type SendButtonProps } from "@osechi/animated";
import { Button, Group, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  sendButtonSectionId,
  sendButtonSetups,
  sendButtonTexts,
} from "#/src/sections/send-button-setups.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const toggles = namesOf(sendButtonSetups);

export function SendButtonSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [messages, setMessages] = createSignal(0);
  const [lost, setLost] = createSignal(0);
  const [forms, setForms] = createSignal(0);
  const [status, setStatus] = createSignal<NonNullable<SendButtonProps["status"]>>("idle");
  let network = Promise.withResolvers<void>();
  const post = () => {
    setMessages((count) => count + 1);
    network = Promise.withResolvers<void>();
    return network.promise;
  };
  const words = {
    pendingLabel: sendButtonTexts.pending,
    doneLabel: sendButtonTexts.done,
    failedLabel: sendButtonTexts.failed,
  };

  return (
    <section id={sendButtonSectionId} aria-label="SendButton">
      <h2>SendButton</h2>
      <Group align="end">
        <TextInput label="Message" />
        <SendButton
          ref={refOf("SendButton")}
          {...words}
          onSend={post}
          onError={() => setLost((count) => count + 1)}
          {...propsOf(sendButtonSetups, has)}
        >
          {sendButtonTexts.label}
        </SendButton>
      </Group>
      <Group my="md">
        <Button variant="default" onClick={() => network.resolve()}>
          Message arrives
        </Button>
        <Button variant="default" onClick={() => network.reject(new Error("lost"))}>
          Message is lost
        </Button>
      </Group>
      <p>
        Messages sent: {messages()}. Messages lost: {lost()}.
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <h3>In a form, with a status that the app holds</h3>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setForms((count) => count + 1);
          setStatus("pending");
        }}
      >
        <Group align="end">
          <TextInput label="Mail address" />
          <SendButton {...words} type="submit" status={status()}>
            {sendButtonTexts.form}
          </SendButton>
        </Group>
      </form>
      <Group my="md">
        <Button variant="default" onClick={() => setStatus("done")}>
          Form is taken
        </Button>
        <Button variant="default" onClick={() => setStatus("failed")}>
          Form is refused
        </Button>
      </Group>
      <p>Forms sent: {forms()}.</p>
    </section>
  );
}

placeOnPage(SendButtonSection, 519);
