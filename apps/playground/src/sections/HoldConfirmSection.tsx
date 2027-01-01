import { HoldConfirm, type HoldConfirmProps } from "@osechi/animated";
import { Button, Group } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  heldStatuses,
  holdConfirmSectionId,
  holdConfirmSetups,
  holdConfirmTexts,
} from "#/src/sections/hold-confirm-setups.ts";
import { createToggles, namesOf, propsOf, ToggleButtons } from "#/src/toggles.tsx";

const toggles = namesOf(holdConfirmSetups);

export function HoldConfirmSection() {
  const { has, flip } = createToggles<(typeof toggles)[number]>([]);
  const [asked, setAsked] = createSignal(0);
  const [refused, setRefused] = createSignal(0);
  const [emptied, setEmptied] = createSignal(0);
  const [published, setPublished] = createSignal(0);
  const [status, setStatus] = createSignal<HoldConfirmProps["status"]>("idle");
  let answer = Promise.withResolvers<void>();
  const askTheServer = () => {
    setAsked((count) => count + 1);
    answer = Promise.withResolvers<void>();
    return answer.promise;
  };

  return (
    <section id={holdConfirmSectionId} aria-label="HoldConfirm">
      <h2>HoldConfirm</h2>
      <HoldConfirm
        ref={refOf("HoldConfirm")}
        color="red"
        leftSection={<span aria-hidden="true">🗑</span>}
        hint={holdConfirmTexts.hint}
        pendingLabel={holdConfirmTexts.pending}
        doneLabel={holdConfirmTexts.done}
        failedLabel={holdConfirmTexts.failed}
        onConfirm={askTheServer}
        onError={() => setRefused((count) => count + 1)}
        {...propsOf(holdConfirmSetups, has)}
      >
        {holdConfirmTexts.label}
      </HoldConfirm>
      <Group my="md">
        <Button variant="default" onClick={() => answer.resolve()}>
          Server agrees
        </Button>
        <Button variant="default" onClick={() => answer.reject(new Error("refused"))}>
          Server refuses
        </Button>
      </Group>
      <p>
        The server was asked {asked()} times and refused {refused()} times.
      </p>
      <ToggleButtons names={toggles} has={has} flip={flip} />
      <h3>Without words for each status</h3>
      <HoldConfirm
        variant="light"
        hint="Hold to empty"
        resetAfter={false}
        onConfirm={() => setEmptied((count) => count + 1)}
      >
        {holdConfirmTexts.quiet}
      </HoldConfirm>
      <p>The bin was emptied {emptied()} times.</p>
      <h3>A status that the app holds</h3>
      <HoldConfirm
        variant="outline"
        hint="Hold to publish"
        pendingLabel="Publishing"
        doneLabel="Published"
        failedLabel="Not published"
        status={status()}
        onConfirm={() => setPublished((count) => count + 1)}
      >
        {holdConfirmTexts.held}
      </HoldConfirm>
      <Group my="md">
        <For each={heldStatuses}>
          {(name) => (
            <Button
              variant="default"
              aria-pressed={status() === name ? "true" : "false"}
              onClick={() => setStatus(name)}
            >
              {name}
            </Button>
          )}
        </For>
      </Group>
      <p>The app was asked to publish {published()} times.</p>
    </section>
  );
}

placeOnPage(HoldConfirmSection, 517);
